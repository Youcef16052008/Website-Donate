export const locales = ["ar", "en"] as const;
export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "ar";
export const LOCALE_COOKIE = "ajas_lang";
/** Request header the proxy sets when a link carries ?lang=ar or ?lang=en. */
export const LOCALE_HEADER = "x-ajas-lang";

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (locales as readonly string[]).includes(value);
}

export function dirOf(locale: Locale): "rtl" | "ltr" {
  return locale === "ar" ? "rtl" : "ltr";
}

/** Western digits in both languages (the Algerian convention), grouped by thousands. */
export function formatNumber(value: number, locale: Locale): string {
  const rounded = Math.round(value * 10) / 10;
  const [whole, fraction] = String(rounded).split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, locale === "ar" ? "\u00a0" : ",");
  return fraction ? `${grouped}.${fraction}` : grouped;
}

const pluralRules: Record<Locale, Intl.PluralRules> = {
  ar: new Intl.PluralRules("ar"),
  en: new Intl.PluralRules("en"),
};

export type PluralForms = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };

/** Arabic has six plural forms, so counts always go through here. "#" marks the number. */
export function plural(locale: Locale, count: number, forms: PluralForms): string {
  const form = forms[pluralRules[locale].select(count)] ?? forms.other;
  return form.replace("#", formatNumber(count, locale));
}

/** Replaces {name} placeholders. */
export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match,
  );
}
