"use server";

import { and, eq, inArray } from "drizzle-orm";
import { refresh } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import {
  attendanceStatus,
  media,
  missionAssignments,
  missionPillar,
  missions,
  missionStatus,
  volunteers,
  type AttendanceStatus,
  type MissionStatus,
} from "@/db/schema";
import { applyAttendance, confirmPlace } from "@/lib/attendance";
import { guard } from "@/lib/auth";
import { formatTime, fromLocalInput } from "@/lib/dates";
import { fieldErrors } from "@/lib/join-schema";
import { getAdminText } from "@/lib/locale";
import { isUuid, normalizeMemberCode, STOCK_COVERS } from "@/lib/options";
import { toWesternDigits } from "@/lib/phone";
import { fail, type Result } from "@/lib/result";

/* ------------------------------ Mission details ----------------------------- */

const number = (min: number, max: number, message: string, pattern: RegExp) =>
  z
    .string()
    .transform((value) => toWesternDigits(value).trim().replace(",", "."))
    .refine((value) => pattern.test(value) && Number(value) >= min && Number(value) <= max, message)
    .transform(Number);

const missionSchema = z
  .object({
    titleAr: z.string().trim().min(1, "title").max(160, "title"),
    titleEn: z.string().trim().max(160, "title"),
    descriptionAr: z.string().trim().min(1, "description").max(4000, "description"),
    descriptionEn: z.string().trim().max(4000, "description"),
    pillar: z.enum(missionPillar.enumValues),
    location: z.string().trim().min(1, "location").max(200, "location"),
    startsAt: z.string().transform((value, context) => {
      const date = fromLocalInput(value);
      if (!date) context.addIssue({ code: "custom", message: "startsAt" });
      return date ?? z.NEVER;
    }),
    endsAt: z.string().transform((value) => (value ? fromLocalInput(value) : null)),
    spotsNeeded: number(1, 1000, "spots", /^\d+$/),
    hoursValue: number(0, 99, "hours", /^\d+(\.\d)?$/),
    status: z.enum(missionStatus.enumValues),
    coverImageUrl: z
      .string()
      .refine(
        (value) => (STOCK_COVERS as readonly string[]).includes(value) || /^\/api\/media\/[0-9a-f-]{36}$/.test(value),
        "image",
      )
      .or(z.literal("")),
  })
  .refine((data) => !data.endsAt || data.endsAt > data.startsAt, { path: ["endsAt"], message: "endsAt" });

export type MissionInput = z.input<typeof missionSchema>;

export async function saveMission(id: string | null, input: MissionInput): Promise<Result<{ id: string }>> {
  const { admin, error } = await guard("missions");
  if (!admin) return fail(error);
  const t = await getAdminText();
  if (id !== null && !isUuid(id)) return fail(t.common.missing);
  const parsed = missionSchema.safeParse(input);
  if (!parsed.success) {
    const keys = fieldErrors<string>(parsed.error);
    const messages = t.missions.form.errors as Record<string, string>;
    return fail(
      messages.form,
      Object.fromEntries(Object.entries(keys).map(([field, key]) => [field, messages[key ?? ""] ?? messages.form])),
    );
  }

  const { titleEn, descriptionEn, coverImageUrl, ...data } = parsed.data;
  const values = {
    ...data,
    titleEn: titleEn || data.titleAr,
    descriptionEn: descriptionEn || data.descriptionAr,
    coverImageUrl: coverImageUrl || null,
  };

  const [row] = id
    ? await db.update(missions).set(values).where(eq(missions.id, id)).returning({ id: missions.id })
    : await db
        .insert(missions)
        .values({ ...values, createdBy: admin.id })
        .returning({ id: missions.id });
  if (!row) return fail(t.common.missing);
  return { ok: true, id: row.id };
}

export async function setMissionStatus(id: string, status: MissionStatus): Promise<Result> {
  const { admin, error } = await guard("missions");
  if (!admin) return fail(error);
  const t = await getAdminText();
  if (!isUuid(id) || !missionStatus.enumValues.includes(status)) return fail(t.common.serverError);
  const [row] = await db.update(missions).set({ status }).where(eq(missions.id, id)).returning({ id: missions.id });
  if (!row) return fail(t.common.missing);
  refresh();
  return { ok: true };
}

export async function deleteMission(id: string): Promise<Result> {
  const { admin, error } = await guard("missions");
  if (!admin) return fail(error);
  const t = await getAdminText();
  if (!isUuid(id)) return fail(t.common.missing);

  const [attended] = await db
    .select({ id: missionAssignments.id })
    .from(missionAssignments)
    .where(and(eq(missionAssignments.missionId, id), eq(missionAssignments.attendance, "attended")))
    .limit(1);
  if (attended) return fail(t.missions.deleteBlocked);

  await db.delete(missions).where(eq(missions.id, id));
  return { ok: true };
}

/** File signatures, because a file's name and declared type can say anything. */
function imageType(bytes: Buffer): string | null {
  if (bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return "image/jpeg";
  if (bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (bytes.toString("latin1", 0, 4) === "RIFF" && bytes.toString("latin1", 8, 12) === "WEBP") return "image/webp";
  return null;
}

export async function uploadCover(form: FormData): Promise<Result<{ url: string }>> {
  const { admin, error } = await guard("missions");
  if (!admin) return fail(error);
  const messages = (await getAdminText()).missions.form.errors;
  const file = form.get("photo");
  if (!(file instanceof File) || file.size === 0) return fail(messages.image);
  if (file.size > 2.5 * 1024 * 1024) return fail(messages.imageSize);

  const data = Buffer.from(await file.arrayBuffer());
  const mimeType = imageType(data);
  if (!mimeType) return fail(messages.image);

  const [row] = await db
    .insert(media)
    .values({ mimeType, data, uploadedBy: admin.id })
    .returning({ id: media.id });
  return { ok: true, url: `/api/media/${row.id}` };
}

/* ----------------------------- People on a mission -------------------------- */

export async function addToMission(missionId: string, codeInput: string): Promise<Result<{ message: string }>> {
  const { admin, error } = await guard("volunteers");
  if (!admin) return fail(error);
  const t = (await getAdminText()).missions;
  const code = normalizeMemberCode(codeInput);
  if (!isUuid(missionId) || !code) return fail(t.noSuchMember);

  const [mission] = await db.select({ id: missions.id }).from(missions).where(eq(missions.id, missionId)).limit(1);
  if (!mission) return fail((await getAdminText()).common.missing);

  const [volunteer] = await db
    .select({ id: volunteers.id, name: volunteers.fullName })
    .from(volunteers)
    .where(eq(volunteers.memberCode, code))
    .limit(1);
  if (!volunteer) return fail(t.noSuchMember);

  const [existing] = await db
    .select({ attendance: missionAssignments.attendance })
    .from(missionAssignments)
    .where(and(eq(missionAssignments.missionId, missionId), eq(missionAssignments.volunteerId, volunteer.id)))
    .limit(1);
  if (existing?.attendance === "confirmed" || existing?.attendance === "attended") {
    return fail(t.alreadyOn(volunteer.name));
  }

  await db.transaction((tx) => confirmPlace(tx, missionId, volunteer.id));
  refresh();
  return { ok: true, message: t.added(volunteer.name) };
}

export async function setAttendance(assignmentId: string, attendance: AttendanceStatus): Promise<Result> {
  const { admin, error } = await guard("volunteers");
  if (!admin) return fail(error);
  const t = await getAdminText();
  if (!isUuid(assignmentId) || !attendanceStatus.enumValues.includes(attendance)) return fail(t.common.serverError);
  const changed = await db.transaction((tx) => applyAttendance(tx, assignmentId, attendance));
  if (!changed) return fail(t.common.missing);
  refresh();
  return { ok: true };
}

export async function removeFromMission(assignmentId: string): Promise<Result> {
  const { admin, error } = await guard("volunteers");
  if (!admin) return fail(error);
  if (!isUuid(assignmentId)) return fail((await getAdminText()).common.missing);
  await db.transaction(async (tx) => {
    // Going back to "applied" first returns any hours that were credited by mistake.
    await applyAttendance(tx, assignmentId, "applied");
    await tx.delete(missionAssignments).where(eq(missionAssignments.id, assignmentId));
  });
  refresh();
  return { ok: true };
}

/* ---------------------------------- Check-in -------------------------------- */

/** What the scanner shows: green for a welcome, neutral for a repeat, red for a problem. */
export type CheckInResult = { tone: "success" | "repeat" | "problem"; message: string };

export async function checkIn(missionId: string, codeInput: string): Promise<CheckInResult> {
  const { admin, error } = await guard("checkin");
  if (!admin) return { tone: "problem", message: error };
  const text = await getAdminText();
  const t = text.checkIn;
  const code = normalizeMemberCode(codeInput);
  if (!code) return { tone: "problem", message: t.badCode };

  const [mission] = isUuid(missionId)
    ? await db
        .select({ id: missions.id })
        .from(missions)
        .where(and(eq(missions.id, missionId), inArray(missions.status, ["open", "full"])))
        .limit(1)
    : [];
  if (!mission) return { tone: "problem", message: text.common.missing };

  const [volunteer] = await db
    .select({ id: volunteers.id, name: volunteers.fullName, status: volunteers.status })
    .from(volunteers)
    .where(eq(volunteers.memberCode, code))
    .limit(1);
  if (!volunteer) return { tone: "problem", message: t.notFound };
  if (volunteer.status === "pending") return { tone: "problem", message: t.notApproved(volunteer.name) };
  if (volunteer.status !== "active") return { tone: "problem", message: t.notActive(volunteer.name) };

  const result = await db.transaction(async (tx): Promise<CheckInResult> => {
    const added = await tx
      .insert(missionAssignments)
      .values({ missionId, volunteerId: volunteer.id, attendance: "confirmed" })
      .onConflictDoNothing()
      .returning({ id: missionAssignments.id });
    const [assignment] = await tx
      .select({
        id: missionAssignments.id,
        attendance: missionAssignments.attendance,
        at: missionAssignments.checkedInAt,
      })
      .from(missionAssignments)
      .where(and(eq(missionAssignments.missionId, missionId), eq(missionAssignments.volunteerId, volunteer.id)))
      .for("update");

    if (assignment.attendance === "attended") {
      return { tone: "repeat", message: t.already(volunteer.name, assignment.at ? formatTime(assignment.at) : "") };
    }
    await applyAttendance(tx, assignment.id, "attended");
    return { tone: "success", message: added.length ? t.successWalkIn(volunteer.name) : t.success(volunteer.name) };
  });
  refresh();
  return result;
}
