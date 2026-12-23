import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { VerifyForm } from "@/components/site/verify-form";
import { getSiteText } from "@/lib/locale";
import { normalizeCertificateCode } from "@/lib/options";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getSiteText();
  return { title: t.verify.metaTitle, description: t.verify.body };
}

export default async function VerifyPage({ searchParams }: PageProps<"/verify">) {
  const [{ code: raw }, text] = await Promise.all([searchParams, getSiteText()]);
  const t = text.verify;
  const typed = typeof raw === "string" ? raw.trim().slice(0, 40) : "";
  const code = typed ? normalizeCertificateCode(typed) : null;
  if (code) redirect(`/verify/${code}`);

  return (
    <div className="mx-auto max-w-md px-4 py-10 sm:px-6 lg:py-16">
      <h1 className="text-3xl font-extrabold sm:text-4xl">{t.title}</h1>
      <p className="mt-2 text-ink-soft">{t.body}</p>
      <div className="mt-7">
        <VerifyForm defaultValue={typed} error={typed ? t.invalidFormat : undefined} />
      </div>
    </div>
  );
}
