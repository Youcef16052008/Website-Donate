import { Logo } from "@/components/brand";
import { ButtonLink } from "@/components/ui/button";
import { getSiteText } from "@/lib/locale";

export default async function NotFound() {
  const t = (await getSiteText()).errors;
  return (
    <main className="mx-auto grid min-h-[70dvh] max-w-md content-center justify-items-start px-4 py-16 sm:px-6">
      <Logo className="size-14" />
      <h1 className="mt-5 text-3xl font-extrabold">{t.notFoundTitle}</h1>
      <p className="mt-2 text-ink-soft">{t.notFoundBody}</p>
      <ButtonLink href="/" className="mt-7">
        {t.home}
      </ButtonLink>
    </main>
  );
}
