import "server-only";
import { and, eq, inArray, sql } from "drizzle-orm";
import type { db } from "@/db";
import { missionAssignments, missions, volunteers, type AttendanceStatus } from "@/db/schema";

export type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

/**
 * Changes someone's attendance and keeps their total hours in step: hours are
 * credited when they attend and taken back if that is corrected later.
 */
export async function applyAttendance(tx: Transaction, assignmentId: string, next: AttendanceStatus) {
  const [current] = await tx
    .select({
      missionId: missionAssignments.missionId,
      volunteerId: missionAssignments.volunteerId,
      awarded: missionAssignments.hoursAwarded,
      missionHours: missions.hoursValue,
    })
    .from(missionAssignments)
    .innerJoin(missions, eq(missions.id, missionAssignments.missionId))
    .where(eq(missionAssignments.id, assignmentId))
    .for("update", { of: missionAssignments });
  if (!current) return null;

  const attended = next === "attended";
  const awarded = attended ? current.missionHours : 0;
  await tx
    .update(missionAssignments)
    .set({
      attendance: next,
      hoursAwarded: awarded,
      checkedInAt: attended ? sql`coalesce(${missionAssignments.checkedInAt}, now())` : null,
    })
    .where(eq(missionAssignments.id, assignmentId));

  const change = awarded - current.awarded;
  if (change !== 0) {
    await tx
      .update(volunteers)
      .set({ totalHours: sql`greatest(0, ${volunteers.totalHours} + ${change}::numeric)` })
      .where(eq(volunteers.id, current.volunteerId));
  }
  return current;
}

/** Puts someone on a mission's list as confirmed. Leaves people who already attended alone. */
export async function confirmPlace(tx: Transaction, missionId: string, volunteerId: string) {
  await tx
    .insert(missionAssignments)
    .values({ missionId, volunteerId, attendance: "confirmed" })
    .onConflictDoUpdate({
      target: [missionAssignments.missionId, missionAssignments.volunteerId],
      set: { attendance: "confirmed" },
      setWhere: inArray(missionAssignments.attendance, ["applied", "no_show"]),
    });
  await closeWhenFull(tx, missionId);
}

/** An open mission becomes "full" by itself once every place is confirmed. */
async function closeWhenFull(tx: Transaction, missionId: string) {
  await tx
    .update(missions)
    .set({ status: "full" })
    .where(
      and(
        eq(missions.id, missionId),
        eq(missions.status, "open"),
        sql`${missions.spotsNeeded} <= (
          select count(*) from mission_assignments a
          where a.mission_id = ${missionId} and a.attendance in ('confirmed', 'attended')
        )`,
      ),
    );
}
