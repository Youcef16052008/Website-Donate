import { CalendarDays, MapPin, Pencil, Plus } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { MissionStatusSelect } from "@/components/admin/mission-status-select";
import { FilterLinks } from "@/components/admin/page-parts";
import { MISSION_STATUSES } from "@/components/admin/styles";
import { PillarBadge } from "@/components/site/pillar-badge";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/text";
import { requireAdmin } from "@/lib/auth";
import { formatDay, formatTime } from "@/lib/dates";
import { formatNumber } from "@/lib/i18n";
import { getAdminText, getLocale, getSiteText } from "@/lib/locale";
import { FALLBACK_COVER } from "@/lib/options";
import { can } from "@/lib/permissions";
import { countMissionsByStatus, listMissions } from "@/lib/queries/admin";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getAdminText()).missions.title };
}

export default async function MissionsPage({ searchParams }: PageProps<"/admin/missions">) {
  const admin = await requireAdmin("missions");
  const { status: requested } = await searchParams;
  const status = MISSION_STATUSES.find((value) => value === requested);
  const [locale, text, site, rows, counts] = await Promise.all([
    getLocale(),
    getAdminText(),
    getSiteText(),
    listMissions(status),
    countMissionsByStatus(),
  ]);
  const t = text.missions;

  const filters = [
    {
      href: "/admin/missions",
      label: text.common.all,
      count: Object.values(counts).reduce((sum, value) => sum + value, 0),
      active: !status,
    },
    ...MISSION_STATUSES.filter((value) => counts[value] || value === status).map((value) => ({
      href: `/admin/missions?status=${value}`,
      label: t.statuses[value],
      count: counts[value] ?? 0,
      active: value === status,
    })),
  ];

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold">{t.title}</h1>
        <ButtonLink href="/admin/missions/new">
          <Plus aria-hidden className="size-5" strokeWidth={2.5} />
          {t.new}
        </ButtonLink>
      </div>

      <FilterLinks label={t.filterLabel} items={filters} />

      {rows.length === 0 ? (
        <div className="mt-5">
          <EmptyState title={t.emptyTitle} body={t.emptyBody} />
        </div>
      ) : (
        <ul className="mt-5 space-y-3">
          {rows.map(({ mission, confirmed, waiting }) => {
            const title = locale === "ar" ? mission.titleAr : mission.titleEn;
            return (
              <li key={mission.id} className="rounded-xl border border-line bg-surface p-4 shadow-card">
                <div className="grid grid-cols-[5rem_minmax(0,1fr)] gap-x-4 gap-y-4 lg:grid-cols-[7rem_minmax(0,1fr)_21rem] lg:items-center">
                  <div className="relative aspect-square overflow-hidden rounded-lg bg-surface-muted lg:aspect-4/3">
                    <Image
                      src={mission.coverImageUrl ?? FALLBACK_COVER[mission.pillar]}
                      alt=""
                      fill
                      sizes="112px"
                      className="object-cover"
                    />
                  </div>

                  <div className="min-w-0">
                    <PillarBadge pillar={mission.pillar} label={site.pillars[mission.pillar].name} />
                    <h2 className="mt-1.5 text-lg/7 font-extrabold">
                      <Link href={`/admin/missions/${mission.id}`} className="underline-offset-4 hover:underline">
                        {title}
                      </Link>
                    </h2>
                    <p className="mt-0.5 flex flex-wrap gap-x-4 text-ink-soft">
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarDays aria-hidden className="size-4 shrink-0" />
                        {formatDay(mission.startsAt, locale)}
                        {locale === "ar" ? "، " : ", "}
                        <span className="tabular-nums">{formatTime(mission.startsAt)}</span>
                      </span>
                      <span className="inline-flex min-w-0 items-center gap-1.5">
                        <MapPin aria-hidden className="size-4 shrink-0" />
                        <bdi>{mission.location}</bdi>
                      </span>
                    </p>
                    <p className="mt-0.5 font-bold">
                      {t.confirmed(formatNumber(confirmed, locale), formatNumber(mission.spotsNeeded, locale))}
                      {waiting > 0 && can(admin.role, "volunteers") && (
                        <span className="text-brand-red">
                          {locale === "ar" ? "، " : ", "}
                          {t.waiting(waiting)}
                        </span>
                      )}
                    </p>
                  </div>

                  <div className="col-span-2 flex gap-2 lg:col-span-1">
                    <span className="min-w-0 grow">
                      <MissionStatusSelect id={mission.id} status={mission.status} title={title} />
                    </span>
                    <ButtonLink href={`/admin/missions/${mission.id}`} variant="outline" className="h-12">
                      {t.roster}
                    </ButtonLink>
                    <ButtonLink
                      href={`/admin/missions/${mission.id}/edit`}
                      variant="outline"
                      size="icon-lg"
                      aria-label={`${text.common.edit}: ${title}`}
                    >
                      <Pencil aria-hidden className="size-4.5" />
                    </ButtonLink>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
