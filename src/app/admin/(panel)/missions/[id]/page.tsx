import { CalendarDays, ExternalLink, MapPin, Pencil, PhoneCall, QrCode } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MissionStatusSelect } from "@/components/admin/mission-status-select";
import { BackLink, Panel } from "@/components/admin/page-parts";
import { AddByCode, CopyLink, DeleteMission, IssueAll, Roster } from "@/components/admin/roster";
import { PillarBadge } from "@/components/site/pillar-badge";
import { ButtonLink } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth";
import { formatDay, formatTime, formatTimeRange } from "@/lib/dates";
import { formatNumber } from "@/lib/i18n";
import { getAdminText, getLocale, getSiteText } from "@/lib/locale";
import { isUuid } from "@/lib/options";
import { can } from "@/lib/permissions";
import { getMission, getRoster } from "@/lib/queries/admin";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getAdminText()).missions.title };
}

export default async function MissionPage({ params }: PageProps<"/admin/missions/[id]">) {
  const admin = await requireAdmin("missions");
  const { id } = await params;
  // The media team manages the mission but never receives phone numbers.
  const seesPeople = can(admin.role, "volunteers");
  const [row, roster, text, site, locale] = await Promise.all([
    isUuid(id) ? getMission(id) : null,
    seesPeople && isUuid(id) ? getRoster(id) : [],
    getAdminText(),
    getSiteText(),
    getLocale(),
  ]);
  if (!row) notFound();

  const { mission, confirmed, waiting } = row;
  const t = text.missions;
  const comma = locale === "ar" ? "، " : ", ";
  const title = locale === "ar" ? mission.titleAr : mission.titleEn;
  const running = mission.status === "open" || mission.status === "full";
  const listed = running || mission.status === "completed";
  const due = roster.filter((person) => person.attendance === "attended" && !person.hasCertificate).length;
  const share = Math.min(100, (confirmed / mission.spotsNeeded) * 100);

  return (
    <>
      <BackLink href="/admin/missions">{t.back}</BackLink>
      <header>
        <PillarBadge pillar={mission.pillar} label={site.pillars[mission.pillar].name} />
        <h1 className="mt-2 text-3xl font-extrabold">{title}</h1>
        <p className="mt-1 flex flex-wrap gap-x-5 text-ink-soft">
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays aria-hidden className="size-4.5 shrink-0" />
            {formatDay(mission.startsAt, locale, { year: true })}
            {comma}
            <span className="tabular-nums">{formatTimeRange(mission.startsAt, mission.endsAt, locale)}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <MapPin aria-hidden className="size-4.5 shrink-0" />
            <bdi>{mission.location}</bdi>
          </span>
        </p>
      </header>

      <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_20rem] lg:items-start">
        <aside className="space-y-4 lg:order-last">
          <Panel>
            <p className="text-xl font-extrabold">
              {t.confirmed(formatNumber(confirmed, locale), formatNumber(mission.spotsNeeded, locale))}
            </p>
            <div aria-hidden className="mt-2 h-2 overflow-hidden rounded-full bg-line">
              <div className="h-full rounded-full bg-brand-green" style={{ width: `${share}%` }} />
            </div>
            {waiting > 0 && seesPeople && <p className="mt-2 font-bold text-brand-red">{t.waiting(waiting)}</p>}
            <div className="mt-4 grid gap-2">
              {running && seesPeople && (
                <>
                  <ButtonLink href={`/admin?mission=${mission.id}`} variant="green">
                    <PhoneCall aria-hidden className="size-5" />
                    {t.callVolunteers}
                  </ButtonLink>
                  <ButtonLink href={`/admin/check-in?mission=${mission.id}`} variant="ink">
                    <QrCode aria-hidden className="size-5" />
                    {t.openCheckIn}
                  </ButtonLink>
                </>
              )}
              <ButtonLink href={`/admin/missions/${mission.id}/edit`} variant="outline">
                <Pencil aria-hidden className="size-4.5" />
                {t.editTitle}
              </ButtonLink>
            </div>
          </Panel>

          {due > 0 && !running && can(admin.role, "certificates") && <IssueAll missionId={mission.id} due={due} />}

          <Panel className="space-y-2">
            <MissionStatusSelect id={mission.id} status={mission.status} title={title} />
            {listed && (
              <>
                <CopyLink path={`/missions/${mission.id}`} />
                <ButtonLink
                  href={`/missions/${mission.id}`}
                  target="_blank"
                  variant="ghost"
                  className="w-full"
                >
                  <ExternalLink aria-hidden className="size-4.5" />
                  {t.viewPublic}
                </ButtonLink>
              </>
            )}
            <DeleteMission id={mission.id} />
          </Panel>
        </aside>

        {seesPeople && (
          <div className="space-y-5">
            <Panel title={t.rosterTitle}>
              <Roster
                rows={roster.map((person) => ({
                  id: person.id,
                  volunteerId: person.volunteerId,
                  name: person.name,
                  phone: person.phone,
                  code: person.memberCode,
                  attendance: person.attendance,
                  arrival:
                    person.attendance === "attended"
                      ? [site.missions.hours(person.hours), person.checkedInAt && formatTime(person.checkedInAt)]
                          .filter(Boolean)
                          .join(comma)
                      : null,
                  hasCertificate: person.hasCertificate,
                }))}
              />
            </Panel>
            <Panel>
              <AddByCode missionId={mission.id} />
            </Panel>
          </div>
        )}
      </div>
    </>
  );
}
