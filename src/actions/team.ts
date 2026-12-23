"use server";

import { createHash, timingSafeEqual } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { refresh } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { adminRole, adminUsers, missions, volunteers } from "@/db/schema";
import { endAdminSession, getAdmin, guard, needsSetup, revokeAdminSessions, startAdminSession } from "@/lib/auth";
import { violatedConstraint } from "@/lib/db-errors";
import { fieldErrors } from "@/lib/join-schema";
import { getAdminText } from "@/lib/locale";
import { isUuid } from "@/lib/options";
import { hashPassword, MIN_PASSWORD_LENGTH, verifyAgainstDecoy, verifyPassword } from "@/lib/password";
import { homeFor } from "@/lib/permissions";
import { clearLimit, withinLimit } from "@/lib/rate-limit";
import { clientIp } from "@/lib/request";
import { fail, type Result } from "@/lib/result";

const email = z.string().trim().toLowerCase().pipe(z.email("email").max(200, "email"));
const password = z.string().min(MIN_PASSWORD_LENGTH, "password").max(200, "password");
const fullName = z.string().trim().min(2, "name").max(80, "name");

async function invalid(error: z.ZodError) {
  const messages = (await getAdminText()).login.errors as Record<string, string>;
  const keys = fieldErrors<string>(error);
  const fields = Object.fromEntries(Object.entries(keys).map(([field, key]) => [field, messages[key ?? ""] ?? ""]));
  return fail(Object.values(fields)[0], fields);
}

/* ------------------------------- Signing in -------------------------------- */

export async function signIn(form: FormData): Promise<Result<{ home: string }>> {
  const t = (await getAdminText()).login;
  const address = String(form.get("email") ?? "").trim().toLowerCase().slice(0, 200);
  const secret = String(form.get("password") ?? "").slice(0, 200);
  if (!address || !secret) return fail(t.mismatch);

  const limitKey = `team:${address}`;
  const allowed = await Promise.all([
    withinLimit(limitKey, 8, 900),
    withinLimit(`team-ip:${await clientIp()}`, 60, 900),
  ]);
  if (allowed.includes(false)) return fail(t.rate);

  const [user] = await db.select().from(adminUsers).where(eq(adminUsers.email, address)).limit(1);
  const valid = user?.passwordHash
    ? await verifyPassword(secret, user.passwordHash)
    : await verifyAgainstDecoy(secret);
  if (!user || !valid) return fail(t.mismatch);

  await clearLimit(limitKey);
  await startAdminSession(user.id);
  return { ok: true, home: homeFor(user.role) };
}

export async function signOut(): Promise<void> {
  await endAdminSession();
}

/** Constant-time compare, so the key can't be guessed character by character. */
function keyMatches(given: string, expected: string): boolean {
  const a = createHash("sha256").update(given).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}

/**
 * First launch only: creates the president while nobody can sign in yet.
 * SETUP_KEY is required (timing-safe compare). In production it's mandatory
 * (fail-closed) so a stranger can't claim a fresh deployment; in local dev
 * it's optional to keep first run easy.
 */
export async function createPresident(form: FormData): Promise<Result<{ home: string }>> {
  const t = (await getAdminText()).login;
  if (!(await needsSetup())) return fail(t.errors.setupClosed);
  const setupKey = process.env.SETUP_KEY;
  if (!setupKey) {
    if (process.env.NODE_ENV === "production") {
      return fail(t.errors.setupKeyMissing, { setupKey: t.errors.setupKeyMissing });
    }
  } else if (!keyMatches(String(form.get("setupKey") ?? ""), setupKey)) {
    return fail(t.errors.setupKey, { setupKey: t.errors.setupKey });
  }
  const parsed = z.object({ fullName, email, password }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return invalid(parsed.error);

  const passwordHash = await hashPassword(parsed.data.password);
  const values = { fullName: parsed.data.fullName, role: "president" as const, passwordHash, isSample: false };
  const [user] = await db
    .insert(adminUsers)
    .values({ ...values, email: parsed.data.email })
    .onConflictDoUpdate({ target: adminUsers.email, set: values })
    .returning({ id: adminUsers.id });
  await startAdminSession(user.id);
  return { ok: true, home: homeFor("president") };
}

/* ------------------------------ Own account -------------------------------- */

export async function changeMyName(form: FormData): Promise<Result> {
  const [admin, text] = await Promise.all([getAdmin(), getAdminText()]);
  if (!admin) return fail(text.common.signedOut);
  const parsed = fullName.safeParse(form.get("fullName"));
  if (!parsed.success) return fail(text.login.errors.name, { fullName: text.login.errors.name });
  await db.update(adminUsers).set({ fullName: parsed.data }).where(eq(adminUsers.id, admin.id));
  refresh();
  return { ok: true };
}

export async function changePassword(form: FormData): Promise<Result> {
  const [admin, text] = await Promise.all([getAdmin(), getAdminText()]);
  if (!admin) return fail(text.common.signedOut);

  const next = password.safeParse(form.get("next"));
  if (!next.success) return fail(text.login.errors.password, { next: text.login.errors.password });
  if (!(await withinLimit(`password:${admin.id}`, 8, 900))) return fail(text.login.rate);

  const [user] = await db.select().from(adminUsers).where(eq(adminUsers.id, admin.id)).limit(1);
  const current = String(form.get("current") ?? "").slice(0, 200);
  if (!user?.passwordHash || !(await verifyPassword(current, user.passwordHash))) {
    return fail(text.team.wrongCurrent, { current: text.team.wrongCurrent });
  }

  await db
    .update(adminUsers)
    .set({ passwordHash: await hashPassword(next.data) })
    .where(eq(adminUsers.id, admin.id));
  await revokeAdminSessions(admin.id, true);
  return { ok: true };
}

/* ----------------------------- Managing the team --------------------------- */

export async function addTeamMember(form: FormData): Promise<Result<{ message: string }>> {
  const { admin, error } = await guard("team");
  if (!admin) return fail(error);
  const t = (await getAdminText()).team;
  const parsed = z
    .object({ fullName, email, password, role: z.enum(adminRole.enumValues) })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return invalid(parsed.error);

  const { password: secret, ...data } = parsed.data;
  try {
    await db.insert(adminUsers).values({ ...data, passwordHash: await hashPassword(secret) });
  } catch (problem) {
    if (violatedConstraint(problem)) return fail(t.emailTaken, { email: t.emailTaken });
    throw problem;
  }
  refresh();
  return { ok: true, message: t.added(data.fullName) };
}

export async function setMemberPassword(id: string, value: string): Promise<Result> {
  const { admin, error } = await guard("team");
  if (!admin) return fail(error);
  const text = await getAdminText();
  const parsed = password.safeParse(value);
  if (!parsed.success) return fail(text.login.errors.password);
  // Your own password is changed from your account, which asks for the current one.
  if (!isUuid(id) || id === admin.id) return fail(text.common.serverError);

  await db
    .update(adminUsers)
    .set({ passwordHash: await hashPassword(parsed.data) })
    .where(eq(adminUsers.id, id));
  await revokeAdminSessions(id);
  refresh();
  return { ok: true };
}

export async function removeTeamMember(id: string): Promise<Result> {
  const { admin, error } = await guard("team");
  if (!admin) return fail(error);
  if (!isUuid(id) || id === admin.id) return fail((await getAdminText()).common.serverError);
  await db.delete(adminUsers).where(eq(adminUsers.id, id));
  refresh();
  return { ok: true };
}

/** Removes everything added by the sample seed. Real records are never flagged, so they stay. */
export async function clearSampleData(): Promise<Result> {
  const { admin, error } = await guard("team");
  if (!admin) return fail(error);
  await db.transaction(async (tx) => {
    // Calls, assignments, certificates and sessions go with the rows they belong to.
    await tx.delete(volunteers).where(eq(volunteers.isSample, true));
    await tx.delete(missions).where(eq(missions.isSample, true));
    await tx.delete(adminUsers).where(sql`${adminUsers.isSample} and ${adminUsers.id} <> ${admin.id}`);
  });
  refresh();
  return { ok: true };
}
