import type { Metadata } from "next";
import Link from "next/link";
import { FeaturedMission, MissionCard } from "@/components/site/mission-card";
import { isPillar, PILLARS } from "@/components/site/pillar-badge";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/text";
import { cn } from "@/lib/cn";
import { getLocale, getSiteText } from "@/lib/locale";
import { getCompletedMissions, getFullMissions, getOpenMissions, type PublicMission } from "@/lib/queries/public";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getSiteText();
  return { title: t.missions.title, description: t.missions.body };
}

export default async function MissionsPage({ searchParams }: PageProps<"/missions">) {
  const [{ pillar: requested }, locale, t] = await Promise.all([searchParams, getLocale(), getSiteText()]);
  const pillar = isPillar(requested) ? requested : undefined;
  const [open, full, completed] = await Promise.all([
    getOpenMissions(locale, { pillar }),
    getFullMissions(locale, pillar),
    getCompletedMissions(locale, pillar),
  ]);
  const [next, ...others] = open;

  const filters = [
    { href: "/missions", label: t.missions.allPillars, active: !pillar },
    ...PILLARS.map((key) => ({
      href: `/missions?pillar=${key}`,
      label: t.pillars[key].name,
      active: pillar === key,
    })),
  ];

  const grid = (missions: PublicMission[], heading: "h2" | "h3" = "h3") => (
    <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {missions.map((mission) => (
        <MissionCard key={mission.id} mission={mission} locale={locale} t={t} heading={heading} />
      ))}
    </div>
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:py-14">
      <h1 className="text-4xl font-extrabold sm:text-5xl">{t.missions.title}</h1>
      <p className="mt-3 max-w-2xl text-lg text-ink-soft">{t.missions.body}</p>

      <nav aria-label={t.missions.filterLabel} className="scroll-row -mx-4 mt-7 px-4 sm:mx-0 sm:px-0">
        <ul className="flex w-max gap-2 py-1">
          {filters.map((filter) => (
            <li key={filter.href}>
              <Link
                href={filter.href}
                scroll={false}
                aria-current={filter.active ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-11 items-center rounded-full border px-4 font-bold transition-colors",
                  filter.active
                    ? "border-obsidian bg-obsidian text-white"
                    : "border-[#cbd5e1] bg-surface text-ink hover:border-ink-soft",
                )}
              >
                {filter.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mt-6">
        {next ? (
          <>
            <FeaturedMission mission={next} locale={locale} t={t} heading="h2" />
            {others.length > 0 && grid(others, "h2")}
          </>
        ) : pillar ? (
          <EmptyState title={t.missions.emptyFilter}>
            <ButtonLink href="/missions" variant="outline">
              {t.missions.showAll}
            </ButtonLink>
          </EmptyState>
        ) : (
          <EmptyState title={t.missions.emptyTitle} body={t.missions.emptyBody}>
            <ButtonLink href="/join">{t.nav.join}</ButtonLink>
          </EmptyState>
        )}
      </div>

      {full.length > 0 && (
        <section aria-labelledby="full-title" className="mt-14">
          <h2 id="full-title" className="text-2xl font-extrabold">
            {t.missions.fullTitle}
          </h2>
          {grid(full)}
        </section>
      )}

      {completed.length > 0 && (
        <section aria-labelledby="completed-title" className="mt-14">
          <h2 id="completed-title" className="text-2xl font-extrabold">
            {t.missions.completedTitle}
          </h2>
          {grid(completed)}
        </section>
      )}
    </div>
  );
}
