import "server-only";
import { and, asc, desc, eq, inArray, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import {
  certificates,
  missionAssignments,
  missions,
  publicImpactStats,
  volunteers,
  type AttendanceStatus,
  type Mission,
  type MissionPillar,
} from "@/db/schema";
import { startOfToday } from "@/lib/dates";
import type { Locale } from "@/lib/i18n";
import { FALLBACK_COVER } from "@/lib/options";

export type PublicMission = Pick<
  Mission,
  "id" | "pillar" | "location" | "startsAt" | "endsAt" | "spotsNeeded" | "hoursValue" | "status"
> & {
  title: string;
  description: string;
  cover: string;
  confirmed: number;
  spotsLeft: number;
};

/** People whose place is certain. Requests still waiting for a call don't use up a place. */
export const confirmedCount = sql<number>`(
  select count(*)::int from mission_assignments a
  where a.mission_id = missions.id and a.attendance in ('confirmed', 'attended')
)`;

/** An open mission nobody closed yet disappears from the site once its time has passed. */
export const notOver = sql`coalesce(${missions.endsAt}, ${missions.startsAt} + interval '6 hours') > now()`;

function toPublicMission(row: Mission, confirmed: number, locale: Locale): PublicMission {
  return {
    id: row.id,
    pillar: row.pillar,
    location: row.location,
    startsAt: row.startsAt,
    endsAt: row.endsAt,
    spotsNeeded: row.spotsNeeded,
    hoursValue: row.hoursValue,
    status: row.status,
    title: locale === "ar" ? row.titleAr : row.titleEn,
    description: locale === "ar" ? row.descriptionAr : row.descriptionEn,
    cover: row.coverImageUrl ?? FALLBACK_COVER[row.pillar],
    confirmed,
    spotsLeft: Math.max(0, row.spotsNeeded - confirmed),
  };
}

async function listMissions(where: SQL | undefined, order: SQL, limit: number, locale: Locale) {
  const rows = await db
    .select({ mission: missions, confirmed: confirmedCount })
    .from(missions)
    .where(where)
    .orderBy(order)
    .limit(limit);
  return rows.map((row) => toPublicMission(row.mission, row.confirmed, locale));
}

export async function getImpactStats() {
  const [stats] = await db.select().from(publicImpactStats);
  return stats;
}

export function getOpenMissions(locale: Locale, options: { pillar?: MissionPillar; limit?: number } = {}) {
  return listMissions(
    and(
      eq(missions.status, "open"),
      notOver,
      options.pillar ? eq(missions.pillar, options.pillar) : undefined,
    ),
    asc(missions.startsAt),
    options.limit ?? 60,
    locale,
  );
}

export function getFullMissions(locale: Locale, pillar?: MissionPillar) {
  return listMissions(
    and(eq(missions.status, "full"), notOver, pillar ? eq(missions.pillar, pillar) : undefined),
    asc(missions.startsAt),
    12,
    locale,
  );
}

export function getCompletedMissions(locale: Locale, pillar?: MissionPillar) {
  return listMissions(
    and(eq(missions.status, "completed"), pillar ? eq(missions.pillar, pillar) : undefined),
    desc(missions.startsAt),
    12,
    locale,
  );
}

/** Drafts and cancelled missions stay private. */
export async function getPublicMission(id: string, locale: Locale): Promise<PublicMission | null> {
  const [mission] = await listMissions(
    and(eq(missions.id, id), inArray(missions.status, ["open", "full", "completed"])),
    asc(missions.startsAt),
    1,
    locale,
  );
  return mission ?? null;
}

export async function getMyAssignment(missionId: string, volunteerId: string): Promise<AttendanceStatus | null> {
  const [row] = await db
    .select({ attendance: missionAssignments.attendance })
    .from(missionAssignments)
    .where(and(eq(missionAssignments.missionId, missionId), eq(missionAssignments.volunteerId, volunteerId)))
    .limit(1);
  return row?.attendance ?? null;
}

export async function getMemberRecord(volunteerId: string, locale: Locale) {
  const [assignments, issued] = await Promise.all([
    db
      .select({
        missionId: missions.id,
        titleAr: missions.titleAr,
        titleEn: missions.titleEn,
        startsAt: missions.startsAt,
        status: missions.status,
        attendance: missionAssignments.attendance,
        hours: missionAssignments.hoursAwarded,
      })
      .from(missionAssignments)
      .innerJoin(missions, eq(missions.id, missionAssignments.missionId))
      .where(
        and(
          eq(missionAssignments.volunteerId, volunteerId),
          inArray(missions.status, ["open", "full", "completed"]),
        ),
      )
      .orderBy(desc(missions.startsAt)),
    db
      .select({
        code: certificates.verificationCode,
        title: certificates.title,
        hours: certificates.hoursCertified,
        issuedAt: certificates.issuedAt,
      })
      .from(certificates)
      .where(eq(certificates.volunteerId, volunteerId))
      .orderBy(desc(certificates.issuedAt)),
  ]);

  // The next mission comes first, then the past from newest to oldest.
  const today = startOfToday();
  const upcoming = assignments.filter((row) => row.startsAt >= today).reverse();
  const past = assignments.filter((row) => row.startsAt < today);

  return {
    missions: [...upcoming, ...past].map(({ titleAr, titleEn, ...row }) => ({
      ...row,
      title: locale === "ar" ? titleAr : titleEn,
    })),
    certificates: issued,
    attendedCount: assignments.filter((row) => row.attendance === "attended").length,
  };
}

export async function getCertificateByCode(code: string) {
  const [row] = await db
    .select({
      code: certificates.verificationCode,
      title: certificates.title,
      hours: certificates.hoursCertified,
      issuedAt: certificates.issuedAt,
      name: volunteers.fullName,
      gender: volunteers.gender,
    })
    .from(certificates)
    .innerJoin(volunteers, eq(volunteers.id, certificates.volunteerId))
    .where(eq(certificates.verificationCode, code))
    .limit(1);
  return row ?? null;
}

export type PublicCertificate = NonNullable<Awaited<ReturnType<typeof getCertificateByCode>>>;
