import data from "@/data/algeria.json";
import type { Locale } from "./i18n";

/**
 * The 69 wilayas and 1,541 communes of Algeria after law 26-06 of 4 April 2026.
 * Source: github.com/syscli/algeria (MIT), compiled from the Journal officiel.
 *
 * The French name is what gets stored; the Arabic name is only for display.
 * This file is large, so client components should load it with import().
 */
type Wilaya = { code: string; fr: string; ar: string; communes: [fr: string, ar: string][] };

const wilayas = data as Wilaya[];
const byName = new Map(wilayas.map((w) => [w.fr, w]));

/** Names that have a real English form. */
const english: Record<string, string> = { Alger: "Algiers" };

const name = (locale: Locale, fr: string, ar: string) => (locale === "ar" ? ar : (english[fr] ?? fr));

export function wilayaOptions(locale: Locale): { value: string; label: string }[] {
  return wilayas.map((w) => ({ value: w.fr, label: `${w.code} ${name(locale, w.fr, w.ar)}` }));
}

export function communeOptions(wilaya: string, locale: Locale): { value: string; label: string }[] {
  const collator = new Intl.Collator(locale);
  return (byName.get(wilaya)?.communes ?? [])
    .map(([fr, ar]) => ({ value: fr, label: name(locale, fr, ar) }))
    .sort((a, b) => collator.compare(a.label, b.label));
}

export function isWilaya(value: string): boolean {
  return byName.has(value);
}

export function isCommune(wilaya: string, commune: string): boolean {
  return byName.get(wilaya)?.communes.some(([fr]) => fr === commune) ?? false;
}

export function wilayaLabel(value: string, locale: Locale): string {
  const wilaya = byName.get(value);
  return wilaya ? name(locale, wilaya.fr, wilaya.ar) : value;
}

export function communeLabel(wilaya: string, commune: string, locale: Locale): string {
  const match = byName.get(wilaya)?.communes.find(([fr]) => fr === commune);
  return match ? name(locale, match[0], match[1]) : commune;
}

/** "بئر الجير، وهران", or just the city when the commune and wilaya share a name. */
export function placeLabel(wilaya: string, commune: string, locale: Locale): string {
  const communeName = communeLabel(wilaya, commune, locale);
  const wilayaName = wilayaLabel(wilaya, locale);
  if (communeName === wilayaName) return communeName;
  return `${communeName}${locale === "ar" ? "، " : ", "}${wilayaName}`;
}
