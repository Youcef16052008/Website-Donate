import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/brand";
import { LanguageSwitch } from "@/components/site/language-switch";
import { JoinWizard } from "@/components/join/join-wizard";
import { getMember } from "@/lib/auth";
import { formatDay, formatTime } from "@/lib/dates";
import { getLocale, getSiteText } from "@/lib/locale";
import { isUuid } from "@/lib/options";
import { getPublicMission } from "@/lib/queries/public";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getSiteText();
  return { title: t.join.metaTitle, description: t.hero.body };
}

/** The sign-up has its own quiet layout: no menus, nothing between the volunteer and the form. */
export default async function JoinPage({ searchParams }: PageProps<"/join">) {
  const [{ mission: missionId }, locale, t, member] = await Promise.all([
    searchParams,
    getLocale(),
    getSiteText(),
    getMember(),
  ]);
  const mission = isUuid(missionId) ? await getPublicMission(missionId, locale) : null;

  return (
    <div className="min-h-dvh bg-surface-muted">
      <header className="no-print border-b border-line/70 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-18 max-w-6xl items-center gap-3 px-4 sm:px-6">
          <Link href="/" className="me-auto flex min-w-0 items-center gap-3 rounded-lg">
            <Logo className="size-11 sm:size-12" />
            <span className="min-w-0 leading-tight">
              <span className="block truncate text-base/6 font-extrabold">{t.brand.clubShort}</span>
              <span className="block truncate text-xs/5 font-medium text-ink-soft">{t.brand.affiliatedLine}</span>
            </span>
          </Link>
          <LanguageSwitch />
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:py-16">
        <JoinWizard
          isMember={Boolean(member)}
          mission={
            mission?.status === "open"
              ? {
                  id: mission.id,
                  title: mission.title,
                  when: `${formatDay(mission.startsAt, locale)}${locale === "ar" ? "، " : ", "}${formatTime(mission.startsAt)}`,
                }
              : null
          }
        />
      </main>
    </div>
  );
}
