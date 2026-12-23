import { Download, MessageCircle, Search } from "lucide-react";
import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { RevokeCertificate } from "@/components/admin/revoke-certificate";
import { buttonClass, ButtonLink } from "@/components/ui/button";
import { Input } from "@/components/ui/form";
import { EmptyState, Ltr } from "@/components/ui/text";
import { requireAdmin } from "@/lib/auth";
import { formatDateOnly } from "@/lib/dates";
import { fill } from "@/lib/i18n";
import { getAdminText, getLocale, getSiteText } from "@/lib/locale";
import { whatsappUrl } from "@/lib/phone";
import { listCertificates } from "@/lib/queries/admin";
import { baseUrl } from "@/lib/request";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getAdminText()).certificates.title };
}

export default async function CertificatesPage({ searchParams }: PageProps<"/admin/certificates">) {
  await requireAdmin("certificates");
  const { q: raw } = await searchParams;
  const q = typeof raw === "string" ? raw.trim().slice(0, 100) : "";
  const [locale, text, site, { rows, total }, url] = await Promise.all([
    getLocale(),
    getAdminText(),
    getSiteText(),
    listCertificates(q),
    baseUrl(),
  ]);
  const t = text.certificates;
  const comma = locale === "ar" ? "، " : ", ";

  return (
    <>
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-4">
        <h1 className="text-3xl font-extrabold">{t.title}</h1>
        <p className="font-semibold text-ink-soft">{t.count(total)}</p>
      </div>

      <Form action="/admin/certificates" className="relative">
        <Search aria-hidden className="pointer-events-none absolute inset-y-0 start-3.5 my-auto size-5 text-ink-soft" />
        <Input
          type="search"
          name="q"
          key={q}
          defaultValue={q}
          aria-label={t.searchLabel}
          placeholder={t.search}
          enterKeyHint="search"
          className="bg-surface! ps-11"
        />
      </Form>

      {rows.length === 0 ? (
        <div className="mt-5">
          {q ? (
            <EmptyState title={t.noMatch}>
              <ButtonLink href="/admin/certificates" variant="outline">
                {text.directory.clear}
              </ButtonLink>
            </EmptyState>
          ) : (
            <EmptyState title={t.emptyTitle} body={t.emptyBody} />
          )}
        </div>
      ) : (
        <ul className="mt-5 space-y-3">
          {rows.map((row) => (
            <li
              key={row.id}
              className="grid gap-3 rounded-xl border border-line bg-surface p-4 shadow-card lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center"
            >
              <div className="min-w-0">
                <h2 className="text-lg/7 font-extrabold">
                  <Link href={`/admin/volunteers/${row.volunteerId}`} className="underline-offset-4 hover:underline">
                    <bdi>{row.name}</bdi>
                  </Link>
                </h2>
                <p className="font-semibold">
                  <bdi>{row.title}</bdi>
                </p>
                <p className="text-sm text-ink-soft">
                  {site.missions.hours(row.hours)}
                  {comma}
                  {formatDateOnly(row.issuedAt, locale)}
                  {comma}
                  <Ltr>{row.code}</Ltr>
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <ButtonLink href={`/verify/${row.code}`} target="_blank" variant="outline">
                  {t.view}
                </ButtonLink>
                <a
                  href={`/verify/${row.code}/pdf`}
                  target="_blank"
                  rel="noreferrer"
                  className={buttonClass("outline")}
                >
                  <Download aria-hidden className="size-4.5" />
                  {t.pdf}
                </a>
                {row.hasWhatsapp && (
                  <a
                    href={whatsappUrl(
                      row.phone,
                      fill(text.messages.certificate, { name: row.name, title: row.title, url, code: row.code }),
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className={buttonClass("green-soft")}
                  >
                    <MessageCircle aria-hidden className="size-4.5" />
                    {t.send}
                  </a>
                )}
                <RevokeCertificate id={row.id} name={row.name} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
