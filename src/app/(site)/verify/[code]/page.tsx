import { BadgeCheck, Download } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { KhatimPattern, Logo } from "@/components/brand";
import { buttonClass } from "@/components/ui/button";
import { Ltr } from "@/components/ui/text";
import { formatDateOnly } from "@/lib/dates";
import { getLocale, getSiteText } from "@/lib/locale";
import { normalizeCertificateCode } from "@/lib/options";
import { getCertificateByCode } from "@/lib/queries/public";
import { withinLimit } from "@/lib/rate-limit";
import { clientIp } from "@/lib/request";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getSiteText();
  // Certificates carry people's names, so search engines are asked to skip them.
  return { title: t.verify.metaTitle, robots: { index: false } };
}

export default async function CertificatePage({ params }: PageProps<"/verify/[code]">) {
  const [{ code: raw }, locale, text] = await Promise.all([params, getLocale(), getSiteText()]);
  const t = text.verify;
  const code = normalizeCertificateCode(raw);
  if (!code) notFound();
  if (code !== raw) redirect(`/verify/${code}`);

  // Codes are short, so guessing them one after another has to be slow.
  if (!(await withinLimit(`verify:${await clientIp()}`, 60, 60))) {
    return (
      <p role="alert" className="mx-auto max-w-md px-4 py-20 text-center text-lg font-bold">
        {t.rate}
      </p>
    );
  }

  const certificate = await getCertificateByCode(code);
  if (!certificate) notFound();

  const details: [string, React.ReactNode][] = [
    [t.forTitle, <bdi key="title">{certificate.title}</bdi>],
    [t.hours, text.missions.hours(certificate.hours)],
    [t.issued, formatDateOnly(certificate.issuedAt, locale)],
    [t.code, <Ltr key="code">{certificate.code}</Ltr>],
  ];

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6 lg:py-14">
      <div className="flex items-start gap-3 rounded-xl bg-brand-green-soft p-4 sm:p-5">
        <BadgeCheck aria-hidden className="mt-0.5 size-8 shrink-0 text-brand-green" />
        <div>
          <h1 className="text-xl font-extrabold text-brand-green-hover sm:text-2xl">{t.validTitle}</h1>
          <p className="mt-0.5">{t.validBody}</p>
        </div>
      </div>

      <article className="relative mt-5 overflow-hidden rounded-xl border border-line bg-surface shadow-card">
        <div className="relative overflow-hidden border-b border-line bg-surface-muted px-5 py-5 sm:px-8">
          <KhatimPattern id="certificate-pattern" className="text-[#dbe3ec]" />
          <div className="relative flex items-center gap-4">
            <Logo className="size-14" />
            <div className="leading-tight">
              <p className="text-lg font-extrabold">{text.brand.clubShort}</p>
              <p className="text-sm text-ink-soft">{text.brand.affiliatedLine}</p>
            </div>
          </div>
        </div>

        <div className="px-5 py-7 sm:px-8 sm:py-9">
          <p className="font-semibold text-ink-soft">{t.awardedTo}</p>
          <p className="text-3xl font-extrabold sm:text-4xl/14">
            <bdi>{certificate.name}</bdi>
          </p>
          <dl className="mt-7 grid gap-x-8 gap-y-5 sm:grid-cols-2">
            {details.map(([label, value]) => (
              <div key={label}>
                <dt className="text-sm font-semibold text-ink-soft">{label}</dt>
                <dd className="text-lg font-bold">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </article>

      <div className="mt-5 flex flex-wrap gap-3">
        <a
          href={`/verify/${certificate.code}/pdf`}
          target="_blank"
          rel="noreferrer"
          className={buttonClass("ink", "lg", "grow sm:grow-0")}
        >
          <Download aria-hidden className="size-5" />
          {t.download}
        </a>
        <Link href="/verify" className={buttonClass("outline", "lg", "grow sm:grow-0")}>
          {t.another}
        </Link>
      </div>
    </div>
  );
}
