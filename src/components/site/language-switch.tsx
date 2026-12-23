"use client";

import { useTransition } from "react";
import { setLocale } from "@/actions/locale";
import { useLocale, useSiteText } from "@/components/locale-provider";
import { cn } from "@/lib/cn";

export function LanguageSwitch({ compact = false, className }: { compact?: boolean; className?: string }) {
  const locale = useLocale();
  const t = useSiteText().nav;
  const [pending, startTransition] = useTransition();
  const next = locale === "ar" ? "en" : "ar";

  return (
    <button
      type="button"
      lang={next}
      aria-label={t.switchLanguageLabel}
      aria-busy={pending || undefined}
      onClick={() =>
        startTransition(async () => {
          try {
            await setLocale(next);
          } catch {
            // Offline: the page simply stays in the current language.
          }
        })
      }
      className={cn(
        "inline-flex h-11 min-w-11 shrink-0 items-center justify-center rounded-lg px-3 font-bold text-ink-soft transition-colors hover:bg-[#f1f5f9] hover:text-ink",
        pending && "opacity-60",
        className,
      )}
    >
      {compact ? (
        t.switchLanguageShort
      ) : (
        <>
          <span className="sm:hidden">{t.switchLanguageShort}</span>
          <span className="hidden sm:inline">{t.switchLanguage}</span>
        </>
      )}
    </button>
  );
}
