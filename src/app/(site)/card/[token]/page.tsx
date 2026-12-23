import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { MemberCard } from "@/components/member/member-card";
import { ButtonLink } from "@/components/ui/button";
import { db } from "@/db";
import { volunteers } from "@/db/schema";
import { isUuid } from "@/lib/options";
import { getLocale, getSiteText } from "@/lib/locale";
import { getMemberRecord } from "@/lib/queries/public";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getSiteText();
  return { title: t.member.metaTitle, robots: { index: false, follow: false } };
}

/**
 * Frictionless read-only card link (card_token, ported from
 * volunteer-club-system-blueprint (1).zip): the token IS the credential, so
 * this page shows only the public card fields — never phone, notes or team
 * data — and needs no member session. Admins share it over WhatsApp.
 */
export default async function CardByTokenPage({ params }: PageProps<"/card/[token]">) {
  const { token } = await params;
  if (!isUuid(token)) notFound();

  const [locale, text] = await Promise.all([getLocale(), getSiteText()]);
  const [volunteer] = await db
    .select({
      id: volunteers.id,
      fullName: volunteers.fullName,
      memberCode: volunteers.memberCode,
      status: volunteers.status,
      totalHours: volunteers.totalHours,
      createdAt: volunteers.createdAt,
    })
    .from(volunteers)
    .where(eq(volunteers.cardToken, token))
    .limit(1);
  // A blacklisted person's token must never render a valid-looking card.
  if (!volunteer || volunteer.status === "blacklisted") notFound();

  const record = await getMemberRecord(volunteer.id, locale);

  return (
    <div className="mx-auto max-w-md px-4 py-10 sm:px-6 lg:py-16">
      <h1 className="sr-only">{text.nav.card}</h1>
      <MemberCard
        id="card-link"
        name={volunteer.fullName}
        code={volunteer.memberCode}
        status={volunteer.status}
        hours={volunteer.totalHours}
        missions={record.attendedCount}
        since={volunteer.createdAt.getFullYear()}
        locale={locale}
        t={text}
      />
      <div className="mt-6 text-center">
        <ButtonLink href="/member" variant="outline">
          {text.nav.card}
        </ButtonLink>
      </div>
    </div>
  );
}
