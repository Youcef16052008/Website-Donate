"use server";

import { and, eq, inArray } from "drizzle-orm";
import { refresh } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import {
  callLogs,
  callOutcome,
  contactChannel,
  missionAssignments,
  volunteers,
  volunteerStatus,
  type VolunteerStatus,
} from "@/db/schema";
import { confirmPlace } from "@/lib/attendance";
import { guard } from "@/lib/auth";
import { violatedConstraint } from "@/lib/db-errors";
import { isCommune, isWilaya } from "@/lib/geo";
import { fieldErrors, joinSchema } from "@/lib/join-schema";
import { getAdminText } from "@/lib/locale";
import { AVAILABILITY, isUuid } from "@/lib/options";
import { fail, type Result } from "@/lib/result";

export async function setVolunteerStatus(id: string, status: VolunteerStatus): Promise<Result> {
  const { admin, error } = await guard("volunteers");
  if (!admin) return fail(error);
  const t = await getAdminText();
  if (!isUuid(id) || !volunteerStatus.enumValues.includes(status)) return fail(t.common.serverError);

  const [row] = await db
    .update(volunteers)
    .set({ status })
    .where(eq(volunteers.id, id))
    .returning({ id: volunteers.id });
  if (!row) return fail(t.common.missing);
  refresh();
  return { ok: true };
}

const callSchema = z.object({
  volunteerId: z.uuid(),
  missionId: z.uuid().nullable(),
  channel: z.enum(contactChannel.enumValues),
  outcome: z.enum(callOutcome.enumValues),
  note: z.string().trim().max(500),
});

/**
 * Records a call, WhatsApp message or SMS. When it was about a mission, the
 * mission's list follows the answer: a yes confirms the place, a no frees it.
 */
export async function logCall(input: z.input<typeof callSchema>): Promise<Result> {
  const { admin, error } = await guard("volunteers");
  if (!admin) return fail(error);
  const t = await getAdminText();
  const parsed = callSchema.safeParse(input);
  if (!parsed.success) return fail(t.logCall.pickOutcome);
  const { volunteerId, missionId, channel, outcome, note } = parsed.data;

  try {
    await db.transaction(async (tx) => {
      await tx
        .insert(callLogs)
        .values({ volunteerId, missionId, channel, outcome, note: note || null, adminId: admin.id });

      if (missionId && outcome === "confirmed") await confirmPlace(tx, missionId, volunteerId);
      if (missionId && outcome === "declined") {
        await tx
          .delete(missionAssignments)
          .where(
            and(
              eq(missionAssignments.missionId, missionId),
              eq(missionAssignments.volunteerId, volunteerId),
              inArray(missionAssignments.attendance, ["applied", "confirmed"]),
            ),
          );
      }
    });
  } catch (problem) {
    console.error("Saving a call failed", problem);
    return fail(t.common.serverError);
  }
  refresh();
  return { ok: true };
}

export async function saveNotes(id: string, notes: string): Promise<Result> {
  const { admin, error } = await guard("volunteers");
  if (!admin) return fail(error);
  if (!isUuid(id)) return fail((await getAdminText()).common.missing);
  await db
    .update(volunteers)
    .set({ internalNotes: String(notes).trim().slice(0, 5000) || null })
    .where(eq(volunteers.id, id));
  refresh();
  return { ok: true };
}

const editSchema = z.object({
  ...joinSchema.shape,
  // The team may save a record that is missing these, unlike the public form.
  gender: z.union([joinSchema.shape.gender, z.literal("").transform(() => null)], "gender"),
  birthDate: z.union([joinSchema.shape.birthDate, z.literal("").transform(() => null)], "birthDate"),
  availability: z.array(z.enum(AVAILABILITY)),
  email: z.union([z.literal("").transform(() => null), z.email("email").max(200, "email")], "email"),
});
export type VolunteerEdit = z.input<typeof editSchema>;

/** Returns message keys from the public form's errors, so the same wording is used. */
export async function updateVolunteer(id: string, input: VolunteerEdit): Promise<Result> {
  const { admin, error } = await guard("volunteers");
  if (!admin) return fail(error);
  const t = await getAdminText();
  if (!isUuid(id)) return fail(t.common.missing);

  const parsed = editSchema.safeParse(input);
  if (!parsed.success) return fail(t.profile.invalid, fieldErrors<string>(parsed.error) as Record<string, string>);
  const { academicOrJob, bloodGroup, ...data } = parsed.data;
  if (!isWilaya(data.wilaya)) return fail(t.profile.invalid, { wilaya: "wilaya" });
  if (!isCommune(data.wilaya, data.commune)) return fail(t.profile.invalid, { commune: "commune" });

  try {
    await db
      .update(volunteers)
      .set({
        ...data,
        academicOrJob: academicOrJob || null,
        bloodGroup: bloodGroup || null,
      })
      .where(eq(volunteers.id, id));
  } catch (problem) {
    if (violatedConstraint(problem)?.includes("phone")) return fail(t.profile.phoneTaken, { phone: "taken" });
    console.error("Updating a volunteer failed", problem);
    return fail(t.common.serverError);
  }
  refresh();
  return { ok: true };
}

export async function deleteVolunteer(id: string): Promise<Result> {
  // Deleting erases history and certificates, so it stays with the president.
  const { admin, error } = await guard("team");
  if (!admin) return fail(error);
  if (!isUuid(id)) return fail((await getAdminText()).common.missing);
  await db.delete(volunteers).where(eq(volunteers.id, id));
  return { ok: true };
}
