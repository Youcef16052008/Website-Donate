import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Hero, HowItWorks, ImpactStrip } from "@/components/site/home-sections";
import { InstallApp } from "@/components/site/install-app";
import { FeaturedMission, MissionCard } from "@/components/site/mission-card";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/text";
import { getLocale, getSiteText } from "@/lib/locale";
import { getImpactStats, getOpenMissions } from "@/lib/queries/public";

export const metadata: Metadata = {
  alternates: { languages: { ar: "/?lang=ar", en: "/?lang=en" } },
};

export default async function HomePage() {
  const [locale, t] = await Promise.all([getLocale(), getSiteText()]);
  const [stats, missions] = await Promise.all([getImpactStats(), getOpenMissions(locale, { limit: 4 })]);
  const [next, ...others] = missions;

  return (
    <>
      <Hero t={t} />
      <ImpactStrip stats={stats} locale={locale} t={t} />

      <section aria-labelledby="missions-title" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:py-20">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <div className="max-w-2xl">
            <h2 id="missions-title" className="text-3xl font-extrabold sm:text-4xl">
              {t.missions.title}
            </h2>
            <p className="mt-2 text-lg text-ink-soft">{t.missions.body}</p>
          </div>
          <Link
            href="/missions"
            className="inline-flex min-h-11 items-center gap-2 font-bold underline-offset-4 hover:underline"
          >
            {t.missions.all}
            <ArrowLeft aria-hidden className="size-4.5 ltr:rotate-180" strokeWidth={2.5} />
          </Link>
        </div>

        <div className="mt-8">
          {next ? (
            <>
              <FeaturedMission mission={next} locale={locale} t={t} />
              {others.length > 0 && (
                <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {others.map((mission) => (
                    <MissionCard key={mission.id} mission={mission} locale={locale} t={t} />
                  ))}
                </div>
              )}
            </>
          ) : (
            <EmptyState title={t.missions.emptyTitle} body={t.missions.emptyBody}>
              <ButtonLink href="/join">{t.nav.join}</ButtonLink>
            </EmptyState>
          )}
        </div>
      </section>

      <HowItWorks locale={locale} t={t} />
      <InstallApp />
    </>
  );
}
