import "server-only";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { rateLimits } from "@/db/schema";

/**
 * Counts one attempt and returns false once `limit` is passed within the window.
 * Stored in PostgreSQL so it holds across serverless instances.
 */
export async function withinLimit(key: string, limit: number, windowSeconds: number): Promise<boolean> {
  const resetAt = sql`now() + make_interval(secs => ${windowSeconds})`;
  const [row] = await db
    .insert(rateLimits)
    .values({ key, hits: 1, resetAt })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        hits: sql`case when ${rateLimits.resetAt} < now() then 1 else ${rateLimits.hits} + 1 end`,
        resetAt: sql`case when ${rateLimits.resetAt} < now() then ${resetAt} else ${rateLimits.resetAt} end`,
      },
    })
    .returning({ hits: rateLimits.hits });
  return row.hits <= limit;
}

/** Forgets previous attempts, used after a successful sign-in. */
export async function clearLimit(key: string): Promise<void> {
  await db.delete(rateLimits).where(sql`${rateLimits.key} = ${key} or ${rateLimits.resetAt} < now()`);
}
