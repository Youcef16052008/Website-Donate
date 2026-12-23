import { CircleX } from "lucide-react";
import { VerifyForm } from "@/components/site/verify-form";
import { getSiteText } from "@/lib/locale";

export default async function CertificateNotFound() {
  const t = (await getSiteText()).verify;
  return (
    <div className="mx-auto max-w-md px-4 py-10 sm:px-6 lg:py-16">
      <CircleX aria-hidden className="size-12 text-brand-red" strokeWidth={1.75} />
      <h1 className="mt-3 text-3xl font-extrabold">{t.notFoundTitle}</h1>
      <p className="mt-2 text-ink-soft">{t.notFoundBody}</p>
      <div className="mt-7">
        <VerifyForm />
      </div>
    </div>
  );
}
