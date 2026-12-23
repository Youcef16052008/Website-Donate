"use client";

import { useSiteText } from "@/components/locale-provider";
import { Button, ButtonLink } from "@/components/ui/button";

export default function ErrorPage({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  const t = useSiteText().errors;
  return (
    <main className="mx-auto grid min-h-[70dvh] max-w-md content-center px-4 py-16 sm:px-6">
      <h1 className="text-3xl font-extrabold">{t.crashTitle}</h1>
      <p className="mt-2 text-ink-soft">{t.crashBody}</p>
      <div className="mt-7 flex flex-wrap gap-3">
        <Button onClick={() => retry()}>{t.retry}</Button>
        <ButtonLink href="/" variant="outline">
          {t.home}
        </ButtonLink>
      </div>
    </main>
  );
}
