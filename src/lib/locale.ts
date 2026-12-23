import "server-only";
import { cookies, headers } from "next/headers";
import { cache } from "react";
import { adminText } from "@/i18n/admin";
import { siteText } from "@/i18n/site";
import { defaultLocale, isLocale, LOCALE_COOKIE, LOCALE_HEADER, type Locale } from "./i18n";

export const getLocale = cache(async (): Promise<Locale> => {
  const fromLink = (await headers()).get(LOCALE_HEADER);
  if (isLocale(fromLink)) return fromLink;
  const saved = (await cookies()).get(LOCALE_COOKIE)?.value;
  return isLocale(saved) ? saved : defaultLocale;
});

export async function getSiteText() {
  return siteText[await getLocale()];
}

export async function getAdminText() {
  return adminText[await getLocale()];
}
