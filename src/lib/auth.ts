import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, isNotNull, lt, ne } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "@/db";
import { adminUsers, sessions, volunteers } from "@/db/schema";
import { getAdminText } from "./locale";
import { can, homeFor, type Permission } from "./permissions";
import { cookieOptions } from "./request";

export const ADMIN_COOKIE = "ajas_team";
export const MEMBER_COOKIE = "ajas_member";

const DAY = 24 * 60 * 60;
const ADMIN_SESSION_SECONDS = 14 * DAY;
const MEMBER_SESSION_SECONDS = 365 * DAY;

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

async function startSession(
  cookieName: string,
  owner: { adminId: string } | { volunteerId: string },
  seconds: number,
) {
  const token = randomBytes(32).toString("base64url");
  await db.delete(sessions).where(lt(sessions.expiresAt, new Date()));
  await db.insert(sessions).values({
    ...owner,
    tokenHash: hashToken(token),
    expiresAt: new Date(Date.now() + seconds * 1000),
  });
  (await cookies()).set(cookieName, token, await cookieOptions(seconds));
}

async function endSession(cookieName: string) {
  const store = await cookies();
  const token = store.get(cookieName)?.value;
  if (token) await db.delete(sessions).where(eq(sessions.tokenHash, hashToken(token)));
  // Overwrite with the same attributes: a plain delete misses partitioned cookies.
  store.set(cookieName, "", await cookieOptions(0));
}

/* ---------------------------------- Team ---------------------------------- */

export type SignedInAdmin = Pick<typeof adminUsers.$inferSelect, "id" | "fullName" | "email" | "role">;

export const startAdminSession = (adminId: string) =>
  startSession(ADMIN_COOKIE, { adminId }, ADMIN_SESSION_SECONDS);
export const endAdminSession = () => endSession(ADMIN_COOKIE);

export const getAdmin = cache(async (): Promise<SignedInAdmin | null> => {
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (!token) return null;
  const [admin] = await db
    .select({
      id: adminUsers.id,
      fullName: adminUsers.fullName,
      email: adminUsers.email,
      role: adminUsers.role,
    })
    .from(sessions)
    .innerJoin(adminUsers, eq(adminUsers.id, sessions.adminId))
    .where(and(eq(sessions.tokenHash, hashToken(token)), gt(sessions.expiresAt, new Date())))
    .limit(1);
  return admin ?? null;
});

/** For pages: sends visitors without access somewhere they can be. */
export async function requireAdmin(permission: Permission): Promise<SignedInAdmin> {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  if (!can(admin.role, permission)) redirect(homeFor(admin.role));
  return admin;
}

/** For server actions: every action calls this first, because anyone can POST to one. */
export async function guard(
  permission: Permission,
): Promise<{ admin: SignedInAdmin; error?: never } | { admin?: never; error: string }> {
  const [admin, t] = await Promise.all([getAdmin(), getAdminText()]);
  if (!admin) return { error: t.common.signedOut };
  if (!can(admin.role, permission)) return { error: t.common.forbidden };
  return { admin };
}

/** Signs an admin out everywhere except, optionally, the session making the request. */
export async function revokeAdminSessions(adminId: string, keepCurrent = false) {
  const token = keepCurrent ? (await cookies()).get(ADMIN_COOKIE)?.value : undefined;
  await db
    .delete(sessions)
    .where(and(eq(sessions.adminId, adminId), token ? ne(sessions.tokenHash, hashToken(token)) : undefined));
}

/** True until someone can sign in, which opens the first-run setup form. */
export async function needsSetup(): Promise<boolean> {
  const [row] = await db
    .select({ id: adminUsers.id })
    .from(adminUsers)
    .where(isNotNull(adminUsers.passwordHash))
    .limit(1);
  return !row;
}

/* -------------------------------- Volunteers ------------------------------- */

export const startMemberSession = (volunteerId: string) =>
  startSession(MEMBER_COOKIE, { volunteerId }, MEMBER_SESSION_SECONDS);
export const endMemberSession = () => endSession(MEMBER_COOKIE);

export const getMember = cache(async () => {
  const token = (await cookies()).get(MEMBER_COOKIE)?.value;
  if (!token) return null;
  const [row] = await db
    .select({ member: volunteers })
    .from(sessions)
    .innerJoin(volunteers, eq(volunteers.id, sessions.volunteerId))
    .where(and(eq(sessions.tokenHash, hashToken(token)), gt(sessions.expiresAt, new Date())))
    .limit(1);
  if (!row) return null;
  // The team's private notes and the shareable card token never travel with
  // the member's own session data (the token alone opens /card/[token]).
  const { internalNotes: _notes, cardToken: _cardToken, ...member } = row.member;
  return member;
});
