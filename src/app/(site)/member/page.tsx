import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { KhatimPattern, Logo } from "@/components/brand";
import { MemberCard } from "@/components/member/member-card";
import { OfflineCard, SignOutButton } from "@/components/member/offline-card";
import { OpenCardForm } from "@/components/member/open-card-form";
import { Badge, type Tone } from "@/components/ui/badge";
import { AmbientMesh } from "@/components/ui/ambient";
import { ButtonLink } from "@/components/ui/button";
import { Ltr } from "@/components/ui/text";
import type { AttendanceStatus } from "@/db/schema";
import { getMember } from "@/lib/auth";
import { formatDateOnly, formatDay } from "@/lib/dates";
import { getLocale, getSiteText } from "@/lib/locale";
import { getMemberRecord } from "@/lib/queries/public";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getSiteText();
  return { title: t.member.metaTitle, robots: { index: false } };
}

const attendanceTone: Record<AttendanceStatus, Tone> = {
  applied: "neutral",
  confirmed: "green",
  attended: "green",
  no_show: "neutral",
};

/** Only paths inside the missions section are accepted, so a link can't send members elsewhere. */
const SAFE_NEXT = /^\/missions\/[0-9a-f-]{36}$/;

export default async function MemberPage({ searchParams }: PageProps<"/member">) {
  const [{ next }, locale, text, member] = await Promise.all([
    searchParams,
    getLocale(),
    getSiteText(),
    getMember(),
  ]);
  const t = text.member;

  if (!member) {
    return (
      <div className="grid lg:min-h-[calc(100dvh-4.5rem)] lg:grid-cols-[1fr_1.05fr]">
        {/* Obsidian pass showcase: what the volunteer is unlocking. */}
        <aside className="obsidian-surface relative isolate overflow-hidden px-4 py-10 sm:px-8 lg:flex lg:flex-col lg:justify-center lg:px-14 lg:py-16">
          <AmbientMesh className="-z-10" />
          <div aria-hidden className="obsidian-grid pointer-events-none absolute inset-0 -z-10" />
          <KhatimPattern id="member-unlock-khatim" className="-z-10 text-white/5" />

          <div className="relative mx-auto grid w-full max-w-md gap-8">
            <div>
              <p className="inline-flex items-center gap-2 text-sm font-bold tracking-wide text-brand-red uppercase">
                <span aria-hidden className="size-1.5 rounded-full bg-brand-red" />
                {t.passEyebrow}
              </p>
              <h2 className="mt-3 text-3xl/11 font-extrabold text-white sm:text-4xl/13">{t.passTitle}</h2>
              <p className="mt-4 text-white/75">{t.passBody}</p>
            </div>

            <div className="mx-auto w-full max-w-88">
              <MemberCard
                id="unlock-preview"
                name={text.how.sampleName}
                code="AJAS-••••••"
                status="pending"
                hours={0}
                missions={0}
                since={new Date().getFullYear()}
                locale={locale}
                t={text}
              />
            </div>
          </div>
        </aside>

        <main className="flex items-center px-4 py-10 sm:px-8 lg:px-14 lg:py-16">
          <div className="mx-auto w-full max-w-md">
            <Logo className="size-12 lg:hidden" />
            <h1 className="mt-4 text-3xl font-extrabold sm:text-4xl lg:mt-0">{t.loginTitle}</h1>
            <p className="mt-2 text-ink-soft">{t.loginBody}</p>
            <div className="mt-7 rounded-2xl border border-line bg-surface p-6 shadow-elevated sm:p-8">
              <OpenCardForm />
              <p className="mt-5 text-sm text-ink-soft">{t.lostCode}</p>
            </div>
            <p className="mt-6 flex flex-wrap items-center gap-x-3 border-t border-line pt-4">
              {t.noCard}
              <Link href="/join" className="inline-flex min-h-11 items-center font-bold text-brand-red hover:underline">
                {t.joinLink}
              </Link>
            </p>
          </div>
        </main>
      </div>
    );
  }

  if (typeof next === "string" && SAFE_NEXT.test(next)) redirect(next);

  const record = await getMemberRecord(member.id, locale);

  return (
    <div className="mx-auto grid max-w-6xl gap-x-16 gap-y-10 px-4 py-8 sm:px-6 lg:grid-cols-[22rem_1fr] lg:py-14">
      <div className="mx-auto w-full max-w-88">
        <h1 className="sr-only">{text.nav.card}</h1>
        <MemberCard
          id="mine"
          name={member.fullName}
          code={member.memberCode}
          status={member.status}
          hours={member.totalHours}
          missions={record.attendedCount}
          since={member.createdAt.getFullYear()}
          locale={locale}
          t={text}
        />
        <div className="mt-3 text-center">
          {member.status === "active" && <OfflineCard />}
          <SignOutButton />
        </div>
      </div>

      <div className="space-y-12">
        <section aria-labelledby="my-missions">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="my-missions" className="text-2xl font-extrabold">
              {t.myMissions}
            </h2>
            <ButtonLink href="/missions" variant="outline">
              {t.findMission}
            </ButtonLink>
          </div>
          {record.missions.length ? (
            <ul className="mt-4 divide-y divide-line border-y border-line">
              {record.missions.map((mission) => (
                <li key={mission.missionId}>
                  <Link
                    href={`/missions/${mission.missionId}`}
                    className="flex min-h-16 flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3.5 hover:bg-surface-muted"
                  >
                    <span className="min-w-0">
                      <span className="block font-bold">{mission.title}</span>
                      <span className="block text-sm text-ink-soft">
                        {formatDay(mission.startsAt, locale, { year: true })}
                      </span>
                    </span>
                    <span className="flex items-center gap-3">
                      {mission.hours > 0 && (
                        <span className="text-sm font-bold">{text.missions.hours(mission.hours)}</span>
                      )}
                      <Badge tone={attendanceTone[mission.attendance]}>{t.attendance[mission.attendance]}</Badge>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 rounded-xl bg-surface-muted p-5 text-ink-soft">{t.noMissions}</p>
          )}
        </section>

        <section aria-labelledby="my-certificates">
          <h2 id="my-certificates" className="text-2xl font-extrabold">
            {t.myCertificates}
          </h2>
          {record.certificates.length ? (
            <ul className="mt-4 divide-y divide-line border-y border-line">
              {record.certificates.map((certificate) => (
                <li key={certificate.code} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3.5">
                  <div className="min-w-0">
                    <p className="font-bold">
                      <bdi>{certificate.title}</bdi>
                    </p>
                    <p className="text-sm text-ink-soft">
                      {text.missions.hours(certificate.hours)}
                      {locale === "ar" ? "، " : ", "}
                      {formatDateOnly(certificate.issuedAt, locale)}
                    </p>
                    <p className="text-sm text-ink-soft">
                      <Ltr>{certificate.code}</Ltr>
                    </p>
                  </div>
                  <ButtonLink href={`/verify/${certificate.code}`} variant="outline">
                    {t.view}
                  </ButtonLink>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 rounded-xl bg-surface-muted p-5 text-ink-soft">{t.noCertificates}</p>
          )}
        </section>
      </div>
    </div>
  );
}
