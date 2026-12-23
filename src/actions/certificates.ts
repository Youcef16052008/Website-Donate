"use server";

import { and, eq, notExists, sql } from "drizzle-orm";
import { refresh } from "next/cache";
import { db } from "@/db";
import { certificates, missionAssignments, missions } from "@/db/schema";
import { guard } from "@/lib/auth";
import { violatedConstraint } from "@/lib/db-errors";
import { getAdminText } from "@/lib/locale";
import { isUuid } from "@/lib/options";
import { toWesternDigits } from "@/lib/phone";
import { fail, type Result } from "@/lib/result";

/** Codes are random and short, so a clash is possible; the database refuses it and we draw again. */
async function insertCertificate(values: typeof certificates.$inferInsert) {
  for (let attempt = 1; ; attempt++) {
    try {
      await db
        .insert(certificates)
        .values(values)
        .onConflictDoNothing({ target: [certificates.volunteerId, certificates.missionId] });
      return;
    } catch (error) {
      if (violatedConstraint(error)?.includes("verification_code") && attempt < 5) continue;
      throw error;
    }
  }
}

export async function issueCertificate(
  volunteerId: string,
  input: { title: string; hours: string },
): Promise<Result> {
  const { admin, error } = await guard("certificates");
  if (!admin) return fail(error);
  const t = await getAdminText();
  if (!isUuid(volunteerId)) return fail(t.common.missing);

  const title = String(input.title).trim().slice(0, 200);
  const hours = Number(toWesternDigits(String(input.hours)).trim().replace(",", "."));
  const fields: Record<string, string> = {};
  if (!title) fields.title = t.certificates.errors.title;
  if (!Number.isFinite(hours) || hours < 0.5 || hours > 9999) fields.hours = t.certificates.errors.hours;
  if (Object.keys(fields).length) return fail(t.profile.invalid, fields);

  await insertCertificate({
    volunteerId,
    title,
    hoursCertified: Math.round(hours * 10) / 10,
    issuedBy: admin.id,
  });
  refresh();
  return { ok: true };
}

/** One certificate for everyone who attended a mission and doesn't have theirs yet. */
export async function issueForMission(missionId: string): Promise<Result<{ issued: number }>> {
  const { admin, error } = await guard("certificates");
  if (!admin) return fail(error);
  if (!isUuid(missionId)) return fail((await getAdminText()).common.missing);

  const due = await db
    .select({
      volunteerId: missionAssignments.volunteerId,
      title: missions.titleAr,
      hours: missionAssignments.hoursAwarded,
    })
    .from(missionAssignments)
    .innerJoin(missions, eq(missions.id, missionAssignments.missionId))
    .where(
      and(
        eq(missionAssignments.missionId, missionId),
        eq(missionAssignments.attendance, "attended"),
        notExists(
          db
            .select({ one: sql`1` })
            .from(certificates)
            .where(
              and(
                eq(certificates.missionId, missionAssignments.missionId),
                eq(certificates.volunteerId, missionAssignments.volunteerId),
              ),
            ),
        ),
      ),
    );

  for (const { volunteerId, title, hours } of due) {
    await insertCertificate({ volunteerId, missionId, title, hoursCertified: hours, issuedBy: admin.id });
  }
  refresh();
  return { ok: true, issued: due.length };
}

export async function revokeCertificate(id: string): Promise<Result> {
  const { admin, error } = await guard("certificates");
  if (!admin) return fail(error);
  if (!isUuid(id)) return fail((await getAdminText()).common.missing);
  await db.delete(certificates).where(eq(certificates.id, id));
  refresh();
  return { ok: true };
}
