import "server-only";
import { and, arrayContains, asc, count, desc, eq, gte, inArray, isNull, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import {
  adminUsers,
  callLogs,
  certificates,
  missionAssignments,
  missions,
  volunteers,
  volunteerStatus,
  type AttendanceStatus,
  type CallOutcome,
  type ContactChannel,
  type MissionStatus,
  type VolunteerStatus,
} from "@/db/schema";
import { startOfToday } from "@/lib/dates";
import { AVAILABILITY, BLOOD_GROUPS, isUuid, SKILLS, type Availability, type BloodGroup, type Skill } from "@/lib/options";
import { phoneSearchDigits } from "@/lib/phone";
import { contains, matchesWords } from "@/lib/search";
import { confirmedCount, notOver } from "./public";

/* -------------------------------------------------------------------------- */
/* Volunteer directory                                                        */
/* -------------------------------------------------------------------------- */

export const CONTACT_FILTERS = ["never", "callback", "today"] as const;
export type ContactFilter = (typeof CONTACT_FILTERS)[number];

export type DirectoryFilters = {
  q: string;
  status?: VolunteerStatus;
  skill?: Skill;
  availability?: Availability;
  commune?: string;
  blood?: BloodGroup;
  contact?: ContactFilter;
  /** The mission calls are being made for. */
  mission?: string;
  page: number;
};

const PAGE_SIZE = 20;

const oneOf = <T extends string>(options: readonly T[], value: unknown): T | undefined =>
  options.includes(value as T) ? (value as T) : undefined;

export function parseFilters(params: Record<string, string | string[] | undefined>): DirectoryFilters {
  const text = (key: string) => (typeof params[key] === "string" ? params[key].trim().slice(0, 100) : "");
  return {
    q: text("q"),
    status: oneOf(volunteerStatus.enumValues, params.status),
    skill: oneOf(SKILLS, params.skill),
    availability: oneOf(AVAILABILITY, params.availability),
    commune: text("commune") || undefined,
    blood: oneOf(BLOOD_GROUPS, params.blood),
    contact: oneOf(CONTACT_FILTERS, params.contact),
    mission: isUuid(params.mission) ? params.mission : undefined,
    page: Math.max(1, Math.min(9999, Number.parseInt(text("page"), 10) || 1)),
  };
}

export type LastCall = {
  at: Date;
  outcome: CallOutcome;
  channel: ContactChannel;
  note: string | null;
  by: string | null;
  missionId: string | null;
};

const callColumns = {
  at: callLogs.calledAt,
  outcome: callLogs.outcome,
  channel: callLogs.channel,
  note: callLogs.note,
  by: sql<string | null>`${adminUsers.fullName}`.as("by_name"),
  missionId: callLogs.missionId,
};

function searchCondition(q: string): SQL | undefined {
  if (!q) return undefined;
  const digits = phoneSearchDigits(q);
  return or(
    matchesWords(volunteers.fullName, q),
    contains(volunteers.memberCode, q.replace(/\s+/g, "")),
    digits ? contains(volunteers.phone, digits) : undefined,
  );
}

export async function listVolunteers(filters: DirectoryFilters) {
  // While calling for one mission, only calls about that mission count: someone
  // reached yesterday for another reason still has to be asked about this one.
  const latest = db
    .select(callColumns)
    .from(callLogs)
    .leftJoin(adminUsers, eq(adminUsers.id, callLogs.adminId))
    .where(
      and(
        eq(callLogs.volunteerId, volunteers.id),
        filters.mission ? eq(callLogs.missionId, filters.mission) : undefined,
      ),
    )
    .orderBy(desc(callLogs.calledAt))
    .limit(1)
    .as("latest_call");

  const contact: Record<ContactFilter, SQL | undefined> = {
    never: isNull(latest.at),
    callback: inArray(latest.outcome, ["no_answer", "busy_call_later"]),
    today: gte(latest.at, startOfToday()),
  };

  const rows = await db
    .select({
      id: volunteers.id,
      memberCode: volunteers.memberCode,
      cardToken: volunteers.cardToken,
      fullName: volunteers.fullName,
      phone: volunteers.phone,
      hasWhatsapp: volunteers.hasWhatsapp,
      wilaya: volunteers.wilaya,
      commune: volunteers.commune,
      job: volunteers.academicOrJob,
      skills: volunteers.skills,
      availability: volunteers.availability,
      bloodGroup: volunteers.bloodGroup,
      status: volunteers.status,
      totalHours: volunteers.totalHours,
      assignment: missionAssignments.attendance,
      call: {
        at: latest.at,
        outcome: latest.outcome,
        channel: latest.channel,
        note: latest.note,
        by: latest.by,
        missionId: latest.missionId,
      },
      total: sql<number>`(count(*) over ())::int`,
    })
    .from(volunteers)
    .leftJoinLateral(latest, sql`true`)
    .leftJoin(
      missionAssignments,
      filters.mission
        ? and(
            eq(missionAssignments.volunteerId, volunteers.id),
            eq(missionAssignments.missionId, filters.mission),
          )
        : sql`false`,
    )
    .where(
      and(
        searchCondition(filters.q),
        filters.status
          ? eq(volunteers.status, filters.status)
          : // Nobody calls inactive or blocked people about a mission unless they ask to see them.
            filters.mission
            ? inArray(volunteers.status, ["pending", "active"])
            : undefined,
        filters.skill ? arrayContains(volunteers.skills, [filters.skill]) : undefined,
        filters.availability ? arrayContains(volunteers.availability, [filters.availability]) : undefined,
        filters.commune ? eq(volunteers.commune, filters.commune) : undefined,
        filters.blood ? eq(volunteers.bloodGroup, filters.blood) : undefined,
        filters.contact ? contact[filters.contact] : undefined,
      ),
    )
    .orderBy(
      ...(filters.mission ? [sql`${latest.at} asc nulls first`] : []),
      desc(volunteers.createdAt),
      asc(volunteers.id),
    )
    .limit(PAGE_SIZE)
    .offset((filters.page - 1) * PAGE_SIZE);

  // Even in mission mode, show an earlier call about something else if there was one.
  const missing = filters.mission ? rows.filter((row) => !row.call?.at).map((row) => row.id) : [];
  const earlier = missing.length
    ? await db
        .selectDistinctOn([callLogs.volunteerId], { volunteerId: callLogs.volunteerId, ...callColumns })
        .from(callLogs)
        .leftJoin(adminUsers, eq(adminUsers.id, callLogs.adminId))
        .where(inArray(callLogs.volunteerId, missing))
        .orderBy(callLogs.volunteerId, desc(callLogs.calledAt))
    : [];
  const earlierById = new Map(earlier.map(({ volunteerId, ...call }) => [volunteerId, call]));

  return {
    rows: rows.map(({ call, total: _total, ...row }) => ({
      ...row,
      call: (call?.at ? (call as LastCall) : (earlierById.get(row.id) ?? null)) as LastCall | null,
    })),
    total: rows[0]?.total ?? 0,
    pages: Math.max(1, Math.ceil((rows[0]?.total ?? 0) / PAGE_SIZE)),
  };
}

/**
 * Same filters as the directory, without pagination, for the CSV export
 * (ported from unified-civic-operations-system.zip, moved server-side).
 * Never selects internalNotes. Capped so one click can't dump a huge table.
 */
export async function listVolunteersForExport(filters: DirectoryFilters) {
  const latest = db
    .select(callColumns)
    .from(callLogs)
    .leftJoin(adminUsers, eq(adminUsers.id, callLogs.adminId))
    .where(
      and(
        eq(callLogs.volunteerId, volunteers.id),
        filters.mission ? eq(callLogs.missionId, filters.mission) : undefined,
      ),
    )
    .orderBy(desc(callLogs.calledAt))
    .limit(1)
    .as("latest_call_export");

  const contact: Record<ContactFilter, SQL | undefined> = {
    never: isNull(latest.at),
    callback: inArray(latest.outcome, ["no_answer", "busy_call_later"]),
    today: gte(latest.at, startOfToday()),
  };

  return db
    .select({
      memberCode: volunteers.memberCode,
      fullName: volunteers.fullName,
      phone: volunteers.phone,
      status: volunteers.status,
      wilaya: volunteers.wilaya,
      commune: volunteers.commune,
      job: volunteers.academicOrJob,
      skills: volunteers.skills,
      availability: volunteers.availability,
      bloodGroup: volunteers.bloodGroup,
      totalHours: volunteers.totalHours,
      lastContactAt: latest.at,
      lastOutcome: latest.outcome,
    })
    .from(volunteers)
    .leftJoinLateral(latest, sql`true`)
    .where(
      and(
        searchCondition(filters.q),
        filters.status
          ? eq(volunteers.status, filters.status)
          : filters.mission
            ? inArray(volunteers.status, ["pending", "active"])
            : undefined,
        filters.skill ? arrayContains(volunteers.skills, [filters.skill]) : undefined,
        filters.availability ? arrayContains(volunteers.availability, [filters.availability]) : undefined,
        filters.commune ? eq(volunteers.commune, filters.commune) : undefined,
        filters.blood ? eq(volunteers.bloodGroup, filters.blood) : undefined,
        filters.contact ? contact[filters.contact] : undefined,
      ),
    )
    .orderBy(asc(volunteers.fullName))
    .limit(5000);
}

/** Totals for the filter chips, and the communes volunteers actually live in. */
export async function getDirectoryFacets() {
  const [statuses, communes] = await Promise.all([
    db.select({ status: volunteers.status, total: count() }).from(volunteers).groupBy(volunteers.status),
    db
      .selectDistinctOn([volunteers.commune], { commune: volunteers.commune, wilaya: volunteers.wilaya })
      .from(volunteers)
      .orderBy(volunteers.commune),
  ]);
  const byStatus = Object.fromEntries(statuses.map((row) => [row.status, row.total])) as Partial<
    Record<VolunteerStatus, number>
  >;
  return {
    byStatus,
    total: statuses.reduce((sum, row) => sum + row.total, 0),
    communes,
  };
}

/** Missions volunteers can still be called for, soonest first. */
export function getCallableMissions() {
  return db
    .select({
      id: missions.id,
      titleAr: missions.titleAr,
      titleEn: missions.titleEn,
      startsAt: missions.startsAt,
      location: missions.location,
      spotsNeeded: missions.spotsNeeded,
      confirmed: confirmedCount,
    })
    .from(missions)
    .where(and(inArray(missions.status, ["open", "full"]), notOver))
    .orderBy(asc(missions.startsAt));
}

export async function getVolunteerProfile(id: string) {
  const [volunteer] = await db.select().from(volunteers).where(eq(volunteers.id, id)).limit(1);
  if (!volunteer) return null;

  const [calls, assignments, issued] = await Promise.all([
    db
      .select({
        id: callLogs.id,
        ...callColumns,
        missionAr: missions.titleAr,
        missionEn: missions.titleEn,
      })
      .from(callLogs)
      .leftJoin(adminUsers, eq(adminUsers.id, callLogs.adminId))
      .leftJoin(missions, eq(missions.id, callLogs.missionId))
      .where(eq(callLogs.volunteerId, id))
      .orderBy(desc(callLogs.calledAt))
      .limit(100),
    db
      .select({
        id: missionAssignments.id,
        missionId: missions.id,
        titleAr: missions.titleAr,
        titleEn: missions.titleEn,
        startsAt: missions.startsAt,
        attendance: missionAssignments.attendance,
        hours: missionAssignments.hoursAwarded,
      })
      .from(missionAssignments)
      .innerJoin(missions, eq(missions.id, missionAssignments.missionId))
      .where(eq(missionAssignments.volunteerId, id))
      .orderBy(desc(missions.startsAt)),
    db
      .select()
      .from(certificates)
      .where(eq(certificates.volunteerId, id))
      .orderBy(desc(certificates.issuedAt)),
  ]);
  return { volunteer, calls, assignments, certificates: issued };
}

/* -------------------------------------------------------------------------- */
/* Missions                                                                   */
/* -------------------------------------------------------------------------- */

const waitingCount = sql<number>`(
  select count(*)::int from mission_assignments a
  where a.mission_id = missions.id and a.attendance = 'applied'
)`;

export function listMissions(status?: MissionStatus) {
  return db
    .select({ mission: missions, confirmed: confirmedCount, waiting: waitingCount })
    .from(missions)
    .where(status ? eq(missions.status, status) : undefined)
    .orderBy(
      // Work in progress first (soonest on top), then the past (most recent on top).
      sql`case when ${missions.status} in ('open', 'full', 'draft') then 0 else 1 end`,
      sql`case when ${missions.status} in ('open', 'full', 'draft') then ${missions.startsAt} end asc`,
      desc(missions.startsAt),
    )
    .limit(200);
}

export async function countMissionsByStatus() {
  const rows = await db.select({ status: missions.status, total: count() }).from(missions).groupBy(missions.status);
  return Object.fromEntries(rows.map((row) => [row.status, row.total])) as Partial<Record<MissionStatus, number>>;
}

export async function getMission(id: string) {
  const [row] = await db
    .select({ mission: missions, confirmed: confirmedCount, waiting: waitingCount })
    .from(missions)
    .where(eq(missions.id, id))
    .limit(1);
  return row ?? null;
}

const attendanceOrder: AttendanceStatus[] = ["applied", "confirmed", "attended", "no_show"];

export async function getRoster(missionId: string) {
  const rows = await db
    .select({
      id: missionAssignments.id,
      attendance: missionAssignments.attendance,
      hours: missionAssignments.hoursAwarded,
      checkedInAt: missionAssignments.checkedInAt,
      volunteerId: volunteers.id,
      name: volunteers.fullName,
      phone: volunteers.phone,
      memberCode: volunteers.memberCode,
      hasCertificate: sql<boolean>`exists (
        select 1 from certificates c
        where c.volunteer_id = "volunteers"."id" and c.mission_id = "mission_assignments"."mission_id"
      )`,
    })
    .from(missionAssignments)
    .innerJoin(volunteers, eq(volunteers.id, missionAssignments.volunteerId))
    .where(eq(missionAssignments.missionId, missionId))
    .orderBy(asc(volunteers.fullName));
  return rows.sort((a, b) => attendanceOrder.indexOf(a.attendance) - attendanceOrder.indexOf(b.attendance));
}

/* -------------------------------------------------------------------------- */
/* Check-in                                                                   */
/* -------------------------------------------------------------------------- */

/** Missions someone could be arriving at now: open or full, until a day after they end. */
export function getCheckInMissions() {
  return db
    .select({
      id: missions.id,
      titleAr: missions.titleAr,
      titleEn: missions.titleEn,
      startsAt: missions.startsAt,
      confirmed: confirmedCount,
    })
    .from(missions)
    .where(
      and(
        inArray(missions.status, ["open", "full"]),
        sql`coalesce(${missions.endsAt}, ${missions.startsAt}) > now() - interval '1 day'`,
      ),
    )
    .orderBy(asc(missions.startsAt));
}

export async function getArrivals(missionId: string) {
  return db
    .select({
      id: missionAssignments.id,
      name: volunteers.fullName,
      memberCode: volunteers.memberCode,
      at: missionAssignments.checkedInAt,
    })
    .from(missionAssignments)
    .innerJoin(volunteers, eq(volunteers.id, missionAssignments.volunteerId))
    .where(and(eq(missionAssignments.missionId, missionId), eq(missionAssignments.attendance, "attended")))
    .orderBy(desc(missionAssignments.checkedInAt));
}

/* -------------------------------------------------------------------------- */
/* Certificates and team                                                      */
/* -------------------------------------------------------------------------- */

export async function listCertificates(q: string) {
  const rows = await db
    .select({
      id: certificates.id,
      code: certificates.verificationCode,
      title: certificates.title,
      hours: certificates.hoursCertified,
      issuedAt: certificates.issuedAt,
      volunteerId: volunteers.id,
      name: volunteers.fullName,
      phone: volunteers.phone,
      hasWhatsapp: volunteers.hasWhatsapp,
      total: sql<number>`(count(*) over ())::int`,
    })
    .from(certificates)
    .innerJoin(volunteers, eq(volunteers.id, certificates.volunteerId))
    .where(
      q
        ? or(
            matchesWords(volunteers.fullName, q),
            matchesWords(certificates.title, q),
            contains(certificates.verificationCode, q),
          )
        : undefined,
    )
    .orderBy(desc(certificates.issuedAt), asc(volunteers.fullName))
    .limit(100);
  return { rows, total: rows[0]?.total ?? 0 };
}

export function listTeam() {
  return db
    .select({
      id: adminUsers.id,
      fullName: adminUsers.fullName,
      email: adminUsers.email,
      role: adminUsers.role,
      canSignIn: sql<boolean>`${adminUsers.passwordHash} is not null`,
    })
    .from(adminUsers)
    .orderBy(asc(adminUsers.role), asc(adminUsers.fullName));
}

export async function hasSampleData(): Promise<boolean> {
  const { rows } = await db.execute<{ found: boolean }>(sql`
    select exists (select 1 from volunteers where is_sample)
        or exists (select 1 from missions where is_sample)
        or exists (select 1 from admin_users where is_sample) as found
  `);
  return rows[0].found;
}
