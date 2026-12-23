import { ArrowRight, CalendarDays, Clock, ExternalLink, Hourglass, MapPin } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ApplyPanel } from "@/components/site/apply-panel";
import { SpotsMeter } from "@/components/site/mission-card";
import { PillarBadge } from "@/components/site/pillar-badge";
import { Badge } from "@/components/ui/badge";
import { getMember } from "@/lib/auth";
import { formatCountdown, formatDay, formatTimeRange } from "@/lib/dates";
import { getLocale, getSiteText } from "@/lib/locale";
import { isUuid } from "@/lib/options";
import { getMyAssignment, getPublicMission } from "@/lib/queries/public";

async function load(params: PageProps<"/missions/[id]">["params"]) {
  const [{ id }, locale] = await Promise.all([params, getLocale()]);
  const mission = isUuid(id) ? await getPublicMission(id, locale) : null;
  if (!mission) notFound();
  return { mission, locale };
}

export async function generateMetadata({ params }: PageProps<"/missions/[id]">): Promise<Metadata> {
  const { mission, locale } = await load(params);
  const description = `${formatDay(mission.startsAt, locale)}, ${mission.location}. ${mission.description}`.slice(0, 200);
  return {
    title: mission.title,
    description,
    openGraph: { title: mission.title, description, images: [mission.cover] },
  };
}

export default async function MissionPage({ params }: PageProps<"/missions/[id]">) {
  const [{ mission, locale }, t, member] = await Promise.all([load(params), getSiteText(), getMember()]);
  const attendance = member ? await getMyAssignment(mission.id, member.id) : null;
  const endsAt = mission.endsAt ?? new Date(mission.startsAt.getTime() + 6 * 60 * 60 * 1000);
  const over = endsAt < new Date();
  const upcoming = mission.status !== "completed" && !over;

  return (
    <article className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:py-10">
      <Link
        href="/missions"
        className="inline-flex min-h-11 items-center gap-2 font-bold text-ink-soft hover:text-ink"
      >
        <ArrowRight aria-hidden className="size-4.5 ltr:rotate-180" strokeWidth={2.5} />
        {t.missions.back}
      </Link>

      <div className="relative mt-3 aspect-16/10 overflow-hidden rounded-xl bg-surface-muted sm:aspect-21/9">
        <Image
          src={mission.cover}
          alt=""
          fill
          preload
          sizes="(min-width: 1152px) 1104px, 100vw"
          className="object-cover"
        />
      </div>

      <div className="mt-6 grid gap-x-12 gap-y-8 lg:mt-10 lg:grid-cols-[1fr_22rem]">
        <header>
          <div className="flex flex-wrap items-center gap-2">
            <PillarBadge pillar={mission.pillar} label={t.pillars[mission.pillar].name} />
            {!upcoming && <Badge>{t.missions.status.completed}</Badge>}
            {upcoming && (
              <span className="text-sm font-semibold text-ink-soft">{formatCountdown(mission.startsAt, locale)}</span>
            )}
          </div>
          <h1 className="mt-3 text-3xl font-extrabold sm:text-5xl">{mission.title}</h1>

          <dl className="mt-6 grid gap-x-8 gap-y-5 sm:grid-cols-2">
            <Fact icon={<CalendarDays />} label={t.missions.date}>
              {formatDay(mission.startsAt, locale, { year: true })}
            </Fact>
            <Fact icon={<Clock />} label={t.missions.time}>
              <span className="tabular-nums">{formatTimeRange(mission.startsAt, mission.endsAt, locale)}</span>
            </Fact>
            <Fact icon={<MapPin />} label={t.missions.place}>
              <bdi>{mission.location}</bdi>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mission.location)}`}
                target="_blank"
                rel="noreferrer"
                className="flex min-h-11 w-fit items-center gap-1.5 text-[0.9375rem] font-bold text-brand-green-hover underline-offset-4 hover:underline"
              >
                {t.missions.directions}
                <ExternalLink aria-hidden className="size-4" />
              </a>
            </Fact>
            <Fact icon={<Hourglass />} label={t.missions.credit}>
              {t.missions.hours(mission.hoursValue)}
            </Fact>
          </dl>
        </header>

        <aside className="space-y-4 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <ApplyPanel
            missionId={mission.id}
            status={mission.status}
            over={over}
            isMember={Boolean(member)}
            attendance={attendance}
          />
          {upcoming && (
            <div className="px-1">
              <SpotsMeter mission={mission} locale={locale} t={t} />
            </div>
          )}
        </aside>

        <section aria-labelledby="about-title">
          <h2 id="about-title" className="text-xl font-extrabold">
            {t.missions.about}
          </h2>
          <p dir="auto" className="mt-2 max-w-2xl whitespace-pre-line text-lg/9 text-ink-soft">
            {mission.description}
          </p>
        </section>
      </div>
    </article>
  );
}

function Fact({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="relative ps-8">
      <dt className="text-sm font-semibold text-ink-soft">
        <span aria-hidden className="absolute start-0 top-1 [&>svg]:size-5">
          {icon}
        </span>
        {label}
      </dt>
      <dd className="text-lg font-bold">{children}</dd>
    </div>
  );
}
