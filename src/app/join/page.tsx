import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/brand";
import { JoinWizard } from "@/components/join/join-wizard";
import { LanguageSwitch } from "@/components/site/language-switch";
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
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-line">
        <div className="mx-auto flex h-16 max-w-xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-3 rounded-lg">
            <Logo className="size-10" />
            <span className="font-extrabold">{t.brand.association}</span>
          </Link>
          <LanguageSwitch />
        </div>
      </header>
      <main className="flex grow flex-col">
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
