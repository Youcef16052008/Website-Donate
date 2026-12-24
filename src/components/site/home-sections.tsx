import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import { KhatimPattern } from "@/components/brand";
import { MemberCard } from "@/components/member/member-card";
import { CountUp, Reveal } from "@/components/motion-primitives";
import { AmbientMesh } from "@/components/ui/ambient";
import { ButtonLink } from "@/components/ui/button";
import type { MissionPillar } from "@/db/schema";
import type { SiteText } from "@/i18n/site";
import type { Locale } from "@/lib/i18n";
import type { getImpactStats } from "@/lib/queries/public";
import { PILLARS } from "./pillar-badge";

/**
 * Three columns of different heights: the club's three pillars, holding up the same ground line.
 * Real 2:3 club photography in public/images/pillars/ with tiny inline blur placeholders
 * so slow 4G visitors see a smooth blur-up instead of an empty box.
 */
const columns: Record<MissionPillar, { image: string; height: string; focus: string; blurDataURL: string }> = {
  volunteering: {
    image: "/images/pillars/volunteering.jpg",
    height: "84%",
    focus: "42% 50%",
    blurDataURL:
      "data:image/jpeg;base64,/9j/2wBDABQODxIPDRQSEBIXFRQYHjIhHhwcHj0sLiQySUBMS0dARkVQWnNiUFVtVkVGZIhlbXd7gYKBTmCNl4x9lnN+gXz/2wBDARUXFx4aHjshITt8U0ZTfHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHz/wAARCAASAAwDASIAAhEBAxEB/8QAGAAAAwEBAAAAAAAAAAAAAAAAAAQFAgP/xAAiEAABBAEDBQEAAAAAAAAAAAABAAIDBDEREiETIjJRYXH/xAAXAQADAQAAAAAAAAAAAAAAAAAAAQID/8QAFhEBAQEAAAAAAAAAAAAAAAAAAQAR/9oADAMBAAIRAxEAPwDUF97K747TNN2ADlTLAj6pOu34U1NNDJI1x7izlSrjXy2HPGD6WZi1pl1i8XfoTcQG08DKEIJt/9k=",
  },
  citizenship: {
    image: "/images/pillars/citizenship.jpg",
    height: "100%",
    focus: "50% 45%",
    blurDataURL:
      "data:image/jpeg;base64,/9j/2wBDABQODxIPDRQSEBIXFRQYHjIhHhwcHj0sLiQySUBMS0dARkVQWnNiUFVtVkVGZIhlbXd7gYKBTmCNl4x9lnN+gXz/2wBDARUXFx4aHjshITt8U0ZTfHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHz/wAARCAASAAwDASIAAhEBAxEB/8QAFwABAQEBAAAAAAAAAAAAAAAAAAMEBf/EAB8QAAIBBAIDAAAAAAAAAAAAAAECAAMEETETQSEicf/EABYBAQEBAAAAAAAAAAAAAAAAAAIAA//EABURAQEAAAAAAAAAAAAAAAAAAAEA/9oADAMBAAIRAxEAPwCdsihTTrk4I6l0pWKKAXYH5OU906uGwT4xNFvUPH7Y33MkmEqgcehIHcRIk3//2Q==",
  },
  civil_society: {
    image: "/images/pillars/civil-society.jpg",
    height: "91%",
    focus: "74% 50%",
    blurDataURL:
      "data:image/jpeg;base64,/9j/2wBDABQODxIPDRQSEBIXFRQYHjIhHhwcHj0sLiQySUBMS0dARkVQWnNiUFVtVkVGZIhlbXd7gYKBTmCNl4x9lnN+gXz/2wBDARUXFx4aHjshITt8U0ZTfHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHz/wAARCAASAAwDASIAAhEBAxEB/8QAGAAAAgMAAAAAAAAAAAAAAAAAAAUCAwT/xAAhEAACAgICAQUAAAAAAAAAAAABAgADBCEREgUxMkFRcf/EABUBAQEAAAAAAAAAAAAAAAAAAAID/8QAFxEBAQEBAAAAAAAAAAAAAAAAAAERIf/aAAwDAQACEQMRAD8An5Na7XLggsW9w+YiNjcnkbjKqqqzrbdYB9BWlGTkYddzL3J/BJdUmMb6xUI1qL29YQjgV//Z",
  },
};

export function Hero({ t }: { t: SiteText }) {
  return (
    <section className="obsidian-surface relative isolate overflow-hidden">
      <AmbientMesh className="-z-10" />
      <div aria-hidden className="obsidian-grid pointer-events-none absolute inset-0 -z-10" />
      <KhatimPattern id="hero-khatim" className="-z-10 text-white/5" />

      <div className="mx-auto grid max-w-6xl gap-x-14 gap-y-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[1.05fr_1fr] lg:items-center lg:py-20">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-bold tracking-wide text-white/80 uppercase">
            <span aria-hidden className="size-1.5 rounded-full bg-brand-red" />
            {t.panel.eyebrow}
          </p>
          <h1 className="mt-5 text-[2.75rem]/[1.15] font-extrabold text-white sm:text-6xl/[1.12] lg:text-[4.25rem]/[1.08]">
            {t.hero.title}
          </h1>
          <p className="mt-5 max-w-xl text-lg text-white/75">{t.hero.body}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink
              href="/join"
              size="lg"
              className="grow shadow-elevated sm:grow-0 sm:px-9"
            >
              {t.hero.join}
            </ButtonLink>
            <ButtonLink
              href="/missions"
              variant="outline"
              size="lg"
              className="grow border-white/25 bg-transparent text-white hover:border-white/60 hover:bg-white/10 sm:grow-0"
            >
              {t.hero.missions}
            </ButtonLink>
          </div>
        </div>

        <Reveal>
          <ul className="grid h-60 grid-cols-3 items-end gap-2 sm:h-96 sm:gap-3 lg:h-[30rem]">
            {PILLARS.map((pillar, order) => {
              const { image, height, focus, blurDataURL } = columns[pillar];
              return (
                <li key={pillar} className="pillar" style={{ height, "--order": order } as CSSProperties}>
                  <Link
                    href={`/missions?pillar=${pillar}`}
                    className="group relative block h-full overflow-hidden rounded-xl bg-obsidian-soft ring-1 ring-white/15 focus-visible:-outline-offset-4 focus-visible:outline-white"
                  >
                    <Image
                      src={image}
                      alt={t.pillars[pillar].alt}
                      fill
                      preload
                      placeholder="blur"
                      blurDataURL={blurDataURL}
                      sizes="(min-width: 1024px) 320px, (min-width: 640px) 260px, 170px"
                      className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      style={{ objectPosition: focus }}
                    />
                    <span
                      aria-hidden
                      className="absolute inset-x-0 bottom-0 h-3/5 bg-linear-to-t from-obsidian via-obsidian/70 to-transparent"
                    />
                    <span className="absolute inset-x-0 bottom-0 p-3 text-white sm:p-4">
                      <span className="block text-[0.9375rem]/6 font-extrabold sm:text-xl/8">
                        {t.pillars[pillar].name}
                      </span>
                      <span className="mt-1 hidden text-sm/6 text-white/90 sm:block">{t.pillars[pillar].body}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <div aria-hidden className="mt-3 h-1 rounded-full bg-linear-to-r from-brand-red via-white/40 to-brand-green sm:mt-4" />

          {/* Phones: the columns are too narrow for a sentence, so it moves below them. */}
          <dl className="mt-5 space-y-2 sm:hidden">
            {PILLARS.map((pillar) => (
              <div key={pillar}>
                <dt className="inline font-extrabold text-white">{t.pillars[pillar].name}: </dt>
                <dd className="inline text-white/70">{t.pillars[pillar].body}</dd>
              </div>
            ))}
          </dl>
        </Reveal>
      </div>
    </section>
  );
}

export function ImpactStrip({
  stats,
  locale,
  t,
}: {
  stats: Awaited<ReturnType<typeof getImpactStats>>;
  locale: Locale;
  t: SiteText;
}) {
  const figures: [string, number][] = [
    [t.impact.volunteers, stats.activeVolunteers],
    [t.impact.missions, stats.completedMissions],
    [t.impact.hours, stats.totalHoursVolunteered],
    [t.impact.certificates, stats.certificatesIssued],
  ];
  // On launch day four zeros would say the opposite of what this strip is for.
  if (figures.every(([, value]) => value === 0)) return null;

  return (
    <section aria-labelledby="impact-title" className="relative z-10 -mt-12">
      <h2 id="impact-title" className="sr-only">
        {t.impact.title}
      </h2>
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line shadow-elevated md:grid-cols-4">
          {figures.map(([label, value]) => (
            <div key={label} className="flex flex-col-reverse gap-1 bg-surface px-5 py-6 sm:px-7 sm:py-8">
              <dt className="font-semibold text-ink-soft">{label}</dt>
              <dd className="text-4xl/12 font-extrabold tabular-nums text-brand-green sm:text-5xl/14">
                <CountUp value={value} locale={locale} />
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

export function HowItWorks({ locale, t }: { locale: Locale; t: SiteText }) {
  return (
    <section aria-labelledby="how-title" className="border-t border-line bg-surface-muted">
      <div className="mx-auto grid max-w-6xl gap-x-16 gap-y-12 px-4 py-14 sm:px-6 lg:grid-cols-[1fr_auto] lg:items-center lg:py-20">
        <div>
          <h2 id="how-title" className="text-3xl font-extrabold sm:text-4xl">
            {t.how.title}
          </h2>
          <ol className="mt-8 max-w-xl space-y-7">
            {t.how.steps.map((step, i) => (
              <li key={step.title} className="flex gap-5">
                <span
                  aria-hidden
                  className="w-7 shrink-0 text-center text-3xl/8 font-extrabold tabular-nums text-brand-green"
                >
                  {i + 1}
                </span>
                <div>
                  <h3 className="text-lg font-extrabold">{step.title}</h3>
                  <p className="mt-1 text-ink-soft">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
          <ButtonLink href="/join" size="lg" className="mt-9 w-full sm:w-auto sm:px-9">
            {t.hero.join}
          </ButtonLink>
        </div>

        <Reveal className="lg:justify-self-end">
          <MemberCard
            id="sample"
            className="mx-auto"
            name={t.how.sampleName}
            code="AJAS-7F3A21"
            status="active"
            hours={24}
            missions={6}
            since={new Date().getFullYear()}
            locale={locale}
            t={t}
          />
        </Reveal>
      </div>
    </section>
  );
}
