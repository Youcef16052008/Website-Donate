import { ArrowLeft, CalendarDays, MapPin } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { SiteText } from "@/i18n/site";
import { cn } from "@/lib/cn";
import { daysUntil, formatCountdown, formatDay, formatTime } from "@/lib/dates";
import { formatNumber, type Locale } from "@/lib/i18n";
import type { PublicMission } from "@/lib/queries/public";
import { PillarBadge } from "./pillar-badge";

type Props = {
  mission: PublicMission;
  locale: Locale;
  t: SiteText;
  /** Heading level, so cards sit correctly under the title above them. */
  heading?: "h2" | "h3";
};

/** Starts within three days and still needs people. */
export function isUrgent(mission: PublicMission): boolean {
  return mission.status === "open" && mission.spotsLeft > 0 && daysUntil(mission.startsAt) <= 3;
}

function UrgentTag({ children }: { children: string }) {
  return (
    <span className="absolute start-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-brand-red px-3 py-0.5 text-sm/6 font-bold text-white shadow-elevated">
      <span aria-hidden className="size-1.5 animate-pulse rounded-full bg-white" />
      {children}
    </span>
  );
}

export function SpotsMeter({ mission, locale, t }: Props) {
  const share = Math.min(100, (mission.confirmed / mission.spotsNeeded) * 100);
  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <span className="font-extrabold">{t.missions.spotsLeft(mission.spotsLeft)}</span>
        <span className="text-sm text-ink-soft">
          {t.missions.spotsFilled(
            formatNumber(mission.confirmed, locale),
            formatNumber(mission.spotsNeeded, locale),
          )}
        </span>
      </div>
      <div aria-hidden className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line">
        <div
          className="h-full rounded-full bg-linear-to-r from-brand-green to-[#22c55e] transition-[width] duration-500"
          style={{ width: `${share}%` }}
        />
      </div>
    </div>
  );
}

function Facts({ mission, locale }: Pick<Props, "mission" | "locale">) {
  return (
    <ul className="space-y-1 text-ink-soft">
      <li className="flex items-start gap-2">
        <CalendarDays aria-hidden className="mt-1 size-4.5 shrink-0" />
        <span>
          {formatDay(mission.startsAt, locale)}
          {locale === "ar" ? "، " : ", "}
          <span dir="ltr" className="tabular-nums">
            {formatTime(mission.startsAt)}
          </span>
        </span>
      </li>
      <li className="flex items-start gap-2">
        <MapPin aria-hidden className="mt-1 size-4.5 shrink-0" />
        <bdi className="line-clamp-1">{mission.location}</bdi>
      </li>
    </ul>
  );
}

const cardClass =
  "group relative overflow-hidden rounded-2xl border border-line bg-surface shadow-card transition-all duration-300 hover:-translate-y-1 hover:border-[#cbd5e1] hover:shadow-elevated has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink";

/** The next mission, given twice the room because it needs people soonest. */
export function FeaturedMission({ mission, locale, t, heading: Heading = "h3" }: Props) {
  return (
    <article className={cn(cardClass, "grid md:grid-cols-[1.15fr_1fr]")}>
      <div className="relative aspect-16/10 md:aspect-auto md:min-h-88">
        <Image
          src={mission.cover}
          alt=""
          fill
          sizes="(min-width: 1152px) 600px, (min-width: 768px) 54vw, 100vw"
          className="object-cover"
        />
        {isUrgent(mission) && <UrgentTag>{t.missions.urgent}</UrgentTag>}
      </div>

      <div className="flex flex-col gap-4 p-5 sm:p-7">
        <div className="flex flex-wrap items-center gap-2">
          <PillarBadge pillar={mission.pillar} label={t.pillars[mission.pillar].name} />
          <span className="text-sm font-semibold text-ink-soft">
            {t.missions.next}
            {locale === "ar" ? "، " : ", "}
            {formatCountdown(mission.startsAt, locale)}
          </span>
        </div>
        <div>
          <Heading className="text-2xl font-extrabold sm:text-3xl">
            <Link href={`/missions/${mission.id}`} className="outline-none after:absolute after:inset-0">
              {mission.title}
            </Link>
          </Heading>
          <p className="mt-2 line-clamp-2 text-ink-soft">{mission.description}</p>
        </div>
        <Facts mission={mission} locale={locale} />
        <div className="mt-auto space-y-4">
          <SpotsMeter mission={mission} locale={locale} t={t} />
          <span className="flex min-h-12 items-center justify-center rounded-lg bg-brand-red px-5 font-bold text-white transition-colors group-hover:bg-brand-red-hover">
            {t.missions.view}
          </span>
        </div>
      </div>
    </article>
  );
}

export function MissionCard({ mission, locale, t, heading: Heading = "h3" }: Props) {
  const open = mission.status === "open";
  return (
    <article className={cn(cardClass, "flex flex-col")}>
      <div className="relative aspect-16/10">
        <Image
          src={mission.cover}
          alt=""
          fill
          sizes="(min-width: 1152px) 356px, (min-width: 640px) 47vw, 100vw"
          className={cn("object-cover", mission.status === "completed" && "saturate-50")}
        />
        {isUrgent(mission) && <UrgentTag>{t.missions.urgent}</UrgentTag>}
      </div>

      <div className="flex grow flex-col gap-3 p-5">
        <div>
          <PillarBadge pillar={mission.pillar} label={t.pillars[mission.pillar].name} />
          <Heading className="mt-2.5 line-clamp-2 text-lg font-extrabold">
            <Link href={`/missions/${mission.id}`} className="outline-none after:absolute after:inset-0">
              {mission.title}
            </Link>
          </Heading>
        </div>
        <Facts mission={mission} locale={locale} />
        {open && (
          <div className="mt-auto pt-1">
            <SpotsMeter mission={mission} locale={locale} t={t} />
            <span className="mt-3 inline-flex items-center gap-1.5 font-bold text-brand-red group-hover:text-brand-red-hover">
              {t.missions.view}
              <ArrowLeft aria-hidden className="size-4 ltr:rotate-180" strokeWidth={2.5} />
            </span>
          </div>
        )}
        {mission.status === "completed" && (
          <p className="mt-auto pt-1 font-bold text-brand-green">
            {t.missions.hours(mission.hoursValue * mission.confirmed)}
          </p>
        )}
      </div>
    </article>
  );
}
