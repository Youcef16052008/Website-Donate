"use server";

import { and, eq, inArray } from "drizzle-orm";
import { refresh } from "next/cache";
import { db } from "@/db";
import { missionAssignments, missions, volunteers } from "@/db/schema";
import { endMemberSession, getMember, startMemberSession } from "@/lib/auth";
import { violatedConstraint } from "@/lib/db-errors";
import { isCommune, isWilaya } from "@/lib/geo";
import { fieldErrors, joinSchema, type FieldErrors, type JoinField, type JoinInput } from "@/lib/join-schema";
import { getLocale, getSiteText } from "@/lib/locale";
import { isUuid, normalizeMemberCode } from "@/lib/options";
import { normalizePhone } from "@/lib/phone";
import { getMyAssignment, getPublicMission, notOver } from "@/lib/queries/public";
import { clearLimit, withinLimit } from "@/lib/rate-limit";
import { clientIp } from "@/lib/request";

export type JoinResult =
  | { status: "ok"; memberCode: string; addedToMission: boolean }
  | { status: "duplicate" }
  | { status: "invalid"; errors: FieldErrors<JoinField> }
  | { status: "error"; message: string };

/**
 * Registers a volunteer. `trap` is a hidden field people never see, so
 * anything filled in there came from a bot.
 */
export async function registerVolunteer(
  input: JoinInput,
  missionId: string | null,
  trap: string,
): Promise<JoinResult> {
  const t = await getSiteText();
  const parsed = joinSchema.safeParse(input);
  if (!parsed.success) return { status: "invalid", errors: fieldErrors<JoinField>(parsed.error) };
  if (trap) return { status: "error", message: t.join.errors.server };

  const { academicOrJob, bloodGroup, ...data } = parsed.data;
  if (!isWilaya(data.wilaya)) return { status: "invalid", errors: { wilaya: "wilaya" } };
  if (!isCommune(data.wilaya, data.commune)) return { status: "invalid", errors: { commune: "commune" } };

  // Generous on purpose: many phones share one address on Algerian mobile networks.
  if (!(await withinLimit(`join:${await clientIp()}`, 40, 600))) {
    return { status: "error", message: t.join.errors.rate };
  }

  try {
    const volunteer = await insertVolunteer({
      ...data,
      academicOrJob: academicOrJob || null,
      bloodGroup: bloodGroup || null,
    });
    if (!volunteer) return { status: "duplicate" };

    const addedToMission = isUuid(missionId) ? await requestPlace(missionId, volunteer.id) : false;
    await startMemberSession(volunteer.id);
    return { status: "ok", memberCode: volunteer.memberCode, addedToMission };
  } catch (error) {
    console.error("Volunteer registration failed", error);
    return { status: "error", message: t.join.errors.server };
  }
}

/** Returns null when the phone number is taken. Retries if a random member code collides. */
async function insertVolunteer(values: typeof volunteers.$inferInsert) {
  for (let attempt = 1; ; attempt++) {
    try {
      const [row] = await db
        .insert(volunteers)
        .values(values)
        .returning({ id: volunteers.id, memberCode: volunteers.memberCode });
      return row;
    } catch (error) {
      const constraint = violatedConstraint(error);
      if (constraint?.includes("phone")) return null;
      if (constraint?.includes("member_code") && attempt < 5) continue;
      throw error;
    }
  }
}

async function requestPlace(missionId: string, volunteerId: string): Promise<boolean> {
  const [mission] = await db
    .select({ id: missions.id })
    .from(missions)
    .where(and(eq(missions.id, missionId), eq(missions.status, "open"), notOver))
    .limit(1);
  if (!mission) return false;
  await db.insert(missionAssignments).values({ missionId, volunteerId }).onConflictDoNothing();
  return true;
}

export type LoginState = { error?: string; field?: "phone" | "code"; ok?: boolean };

export async function openCard(_previous: LoginState, form: FormData): Promise<LoginState> {
  const { errors } = (await getSiteText()).member;
  const phone = normalizePhone(String(form.get("phone") ?? ""));
  const code = normalizeMemberCode(String(form.get("code") ?? ""));
  if (!phone) return { error: errors.phone, field: "phone" };
  if (!code) return { error: errors.code, field: "code" };

  const limitKey = `card:${phone}`;
  const allowed = await Promise.all([
    withinLimit(limitKey, 8, 900),
    withinLimit(`card-ip:${await clientIp()}`, 60, 900),
  ]);
  if (allowed.includes(false)) return { error: errors.rate };

  const [volunteer] = await db
    .select({ id: volunteers.id, status: volunteers.status })
    .from(volunteers)
    .where(and(eq(volunteers.phone, phone), eq(volunteers.memberCode, code)))
    .limit(1);
  if (!volunteer || volunteer.status === "blacklisted") return { error: errors.mismatch };

  await clearLimit(limitKey);
  await startMemberSession(volunteer.id);
  return { ok: true };
}

export async function closeCard() {
  await endMemberSession();
}

export type ApplyState = { error?: string };

export async function applyToMission(missionId: string): Promise<ApplyState> {
  const [t, member, locale] = await Promise.all([getSiteText(), getMember(), getLocale()]);
  if (!isUuid(missionId) || !member) return { error: t.join.errors.server };
  if (member.status === "blacklisted" || member.status === "inactive") return { error: t.apply.blocked };

  const mission = await getPublicMission(missionId, locale);
  if (!mission || !(await requestPlace(missionId, member.id))) {
    refresh();
    return { error: t.apply.closed };
  }
  refresh();
  return {};
}

export async function withdrawFromMission(missionId: string): Promise<ApplyState> {
  const member = await getMember();
  if (!isUuid(missionId) || !member) return {};
  if ((await getMyAssignment(missionId, member.id)) === null) return {};
  await db
    .delete(missionAssignments)
    .where(
      and(
        eq(missionAssignments.missionId, missionId),
        eq(missionAssignments.volunteerId, member.id),
        inArray(missionAssignments.attendance, ["applied", "confirmed"]),
      ),
    );
  refresh();
  return {};
}
