import { plural, type Locale } from "./i18n";

/**
 * Every date in the app is shown in Algerian time (UTC+1, no daylight saving).
 * Formatting is done by hand instead of Intl so the server and every phone
 * produce exactly the same text, with the month names used in Algeria.
 */
const OFFSET_MS = 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

const months: Record<Locale, string[]> = {
  ar: [
    "جانفي",
    "فيفري",
    "مارس",
    "أفريل",
    "ماي",
    "جوان",
    "جويلية",
    "أوت",
    "سبتمبر",
    "أكتوبر",
    "نوفمبر",
    "ديسمبر",
  ],
  en: [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ],
};

const weekdays: Record<Locale, string[]> = {
  ar: ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"],
  en: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
};

function localParts(date: Date) {
  const shifted = new Date(date.getTime() + OFFSET_MS);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth(),
    day: shifted.getUTCDate(),
    weekday: shifted.getUTCDay(),
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
  };
}

const pad = (n: number) => String(n).padStart(2, "0");

/** "الجمعة 26 ديسمبر" / "Friday 26 December" */
export function formatDay(
  date: Date,
  locale: Locale,
  options: { weekday?: boolean; year?: boolean } = {},
): string {
  const { weekday = true, year = false } = options;
  const p = localParts(date);
  const text = `${p.day} ${months[locale][p.month]}${year ? ` ${p.year}` : ""}`;
  return weekday ? `${weekdays[locale][p.weekday]} ${text}` : text;
}

/** "09:00", 24-hour as used in Algeria. */
export function formatTime(date: Date): string {
  const p = localParts(date);
  return `${pad(p.hour)}:${pad(p.minute)}`;
}

/** "من 09:00 إلى 13:00" / "09:00 – 13:00", or just the start when the end is unknown. */
export function formatTimeRange(start: Date, end: Date | null, locale: Locale): string {
  if (!end) return formatTime(start);
  return locale === "ar"
    ? `من ${formatTime(start)} إلى ${formatTime(end)}`
    : `${formatTime(start)} – ${formatTime(end)}`;
}

/** Formats a database `date` column ("2026-12-23"). */
export function formatDateOnly(value: string, locale: Locale): string {
  const [year, month, day] = value.split("-").map(Number);
  return `${day} ${months[locale][month - 1]} ${year}`;
}

/** Whole calendar days from `now` to `date`, in Algerian time. Negative means past. */
export function daysUntil(date: Date, now: Date = new Date()): number {
  const day = (d: Date) => Math.floor((d.getTime() + OFFSET_MS) / DAY_MS);
  return day(date) - day(now);
}

/** Midnight today in Algeria, as an absolute instant. */
export function startOfToday(now: Date = new Date()): Date {
  return new Date(Math.floor((now.getTime() + OFFSET_MS) / DAY_MS) * DAY_MS - OFFSET_MS);
}

/** "غدًا", "بعد 3 أيام" / "tomorrow", "in 3 days" */
export function formatCountdown(date: Date, locale: Locale, now: Date = new Date()): string {
  const days = daysUntil(date, now);
  if (days <= 0) return locale === "ar" ? "اليوم" : "today";
  if (days === 1) return locale === "ar" ? "غدًا" : "tomorrow";
  return locale === "ar"
    ? plural("ar", days, { two: "بعد يومين", few: "بعد # أيام", many: "بعد # يومًا", other: "بعد # يوم" })
    : `in ${days} days`;
}

/** "منذ ساعتين" / "2 hours ago"; falls back to the date after a week. */
export function formatAgo(date: Date, locale: Locale, now: Date = new Date()): string {
  const minutes = Math.floor((now.getTime() - date.getTime()) / 60_000);
  if (minutes < 1) return locale === "ar" ? "الآن" : "just now";
  if (minutes < 60) {
    return locale === "ar"
      ? plural("ar", minutes, {
          one: "منذ دقيقة",
          two: "منذ دقيقتين",
          few: "منذ # دقائق",
          other: "منذ # دقيقة",
        })
      : plural("en", minutes, { one: "1 minute ago", other: "# minutes ago" });
  }

  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return locale === "ar"
      ? plural("ar", hours, {
          one: "منذ ساعة",
          two: "منذ ساعتين",
          few: "منذ # ساعات",
          other: "منذ # ساعة",
        })
      : plural("en", hours, { one: "1 hour ago", other: "# hours ago" });
  }

  const days = -daysUntil(date, now);
  if (days <= 1) return locale === "ar" ? "أمس" : "yesterday";
  if (days <= 7) {
    return locale === "ar"
      ? plural("ar", days, { two: "منذ يومين", few: "منذ # أيام", other: "منذ # يومًا" })
      : `${days} days ago`;
  }
  return formatDay(date, locale, { weekday: false, year: true });
}

/** Age in full years on `now`, from a "YYYY-MM-DD" birth date. */
export function ageFrom(birthDate: string, now: Date = new Date()): number {
  const [year, month, day] = birthDate.split("-").map(Number);
  const today = localParts(now);
  const hadBirthday = today.month + 1 > month || (today.month + 1 === month && today.day >= day);
  return today.year - year - (hadBirthday ? 0 : 1);
}

/** Value for <input type="datetime-local">, in Algerian time. */
export function toLocalInput(date: Date): string {
  const p = localParts(date);
  return `${p.year}-${pad(p.month + 1)}-${pad(p.day)}T${pad(p.hour)}:${pad(p.minute)}`;
}

/** Reads <input type="datetime-local"> as Algerian time. Returns null if unreadable. */
export function fromLocalInput(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const date = new Date(`${value}:00+01:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function monthNames(locale: Locale): string[] {
  return months[locale];
}
