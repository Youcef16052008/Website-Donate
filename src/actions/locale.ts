"use server";

import { cookies } from "next/headers";
import { isLocale, LOCALE_COOKIE } from "@/lib/i18n";
import { cookieOptions } from "@/lib/request";

export async function setLocale(next: string) {
  if (!isLocale(next)) return;
  (await cookies()).set(LOCALE_COOKIE, next, await cookieOptions(365 * 24 * 60 * 60));
}
