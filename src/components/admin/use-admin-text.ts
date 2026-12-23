"use client";

import { useLocale } from "@/components/locale-provider";
import { adminText } from "@/i18n/admin";

/** Kept apart from the public text so visitors never download the team's screens. */
export function useAdminText() {
  return adminText[useLocale()];
}
