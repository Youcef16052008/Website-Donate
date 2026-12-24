import { getSiteText } from "@/lib/locale";

/** Lets keyboard users jump past the navigation. Visible only when focused. */
export async function SkipLink() {
  const t = await getSiteText();
  return (
    <a
      href="#main"
      className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-obsidian focus:px-4 focus:py-2.5 focus:font-bold focus:text-white"
    >
      {t.nav.skip}
    </a>
  );
}
