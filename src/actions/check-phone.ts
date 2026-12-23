"use server";

import { eq } from "drizzle-orm";
import { db } from "@/db";
import { volunteers } from "@/db/schema";
import { normalizePhone } from "@/lib/phone";
import { withinLimit } from "@/lib/rate-limit";
import { clientIp } from "@/lib/request";

/**
 * Lets the form say "already registered" on the first step instead of after
 * the third. The limit stops anyone from testing long lists of numbers.
 */
export async function isPhoneRegistered(input: string): Promise<boolean> {
  const phone = normalizePhone(String(input));
  if (!phone || !(await withinLimit(`phone-check:${await clientIp()}`, 60, 600))) return false;
  const [match] = await db
    .select({ id: volunteers.id })
    .from(volunteers)
    .where(eq(volunteers.phone, phone))
    .limit(1);
  return Boolean(match);
}
