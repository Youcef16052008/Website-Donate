import type { Metadata } from "next";
import { CheckInStation } from "@/components/admin/check-in-station";
import { Panel } from "@/components/admin/page-parts";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState, Ltr } from "@/components/ui/text";
import { requireAdmin } from "@/lib/auth";
import { formatDay, formatTime } from "@/lib/dates";
import { formatNumber } from "@/lib/i18n";
import { getAdminText, getLocale } from "@/lib/locale";
import { getArrivals, getCheckInMissions } from "@/lib/queries/admin";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getAdminText()).checkIn.title };
}

export default async function CheckInPage({ searchParams }: PageProps<"/admin/check-in">) {
  await requireAdmin("checkin");
  const [{ mission: requested }, locale, text, missions] = await Promise.all([
    searchParams,
    getLocale(),
    getAdminText(),
    getCheckInMissions(),
  ]);
  const t = text.checkIn;

  // The list is sorted by date, so without a choice the next mission is ready to go.
  const mission = missions.find(({ id }) => id === requested) ?? missions[0];
  if (!mission) {
    return (
      <>
        <h1 className="mb-5 text-3xl font-extrabold">{t.title}</h1>
        <EmptyState title={t.noMissions}>
          <ButtonLink href="/admin/missions/new">{text.missions.new}</ButtonLink>
        </EmptyState>
      </>
    );
  }

  const arrivals = await getArrivals(mission.id);

  return (
    <>
      <h1 className="mb-5 text-3xl font-extrabold">{t.title}</h1>
      <div className="grid gap-6 lg:grid-cols-[1fr_24rem] lg:items-start">
        <CheckInStation
          key={mission.id}
          missionId={mission.id}
          missions={missions.map((item) => ({
            id: item.id,
            label: `${locale === "ar" ? item.titleAr : item.titleEn} (${formatDay(item.startsAt, locale, { weekday: false })})`,
          }))}
        />
        <Panel
          title={t.recent}
          action={
            <span className="font-bold text-ink-soft">
              {t.present(formatNumber(arrivals.length, locale), formatNumber(mission.confirmed, locale))}
            </span>
          }
        >
          {arrivals.length ? (
            <ol className="-my-3 divide-y divide-line">
              {arrivals.map((person) => (
                <li key={person.id} className="flex items-center justify-between gap-3 py-3">
                  <span className="font-bold">
                    <bdi>{person.name}</bdi>
                  </span>
                  <Ltr className="text-ink-soft">{person.at ? formatTime(person.at) : ""}</Ltr>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-ink-soft">{t.recentEmpty}</p>
          )}
        </Panel>
      </div>
    </>
  );
}
