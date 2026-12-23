"use client";

import { createContext, useContext, type ReactNode } from "react";
import { siteText } from "@/i18n/site";
import { defaultLocale, type Locale } from "@/lib/i18n";

const LocaleContext = createContext<Locale>(defaultLocale);

export function LocaleProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  return <LocaleContext value={locale}>{children}</LocaleContext>;
}

export function useLocale(): Locale {
  return useContext(LocaleContext);
}

export function useSiteText() {
  return siteText[useLocale()];
}
