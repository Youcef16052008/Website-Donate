import Link from "next/link";
import { Logo, ParentLogo } from "@/components/brand";
import { getSiteText } from "@/lib/locale";

const linkClass =
  "inline-flex min-h-11 items-center text-ink-soft underline-offset-4 transition-colors hover:text-ink hover:underline";

export async function SiteFooter() {
  const t = await getSiteText();
  const year = new Date().getFullYear();

  return (
    <footer className="no-print border-t border-line bg-surface">
      <div className="mx-auto grid max-w-6xl gap-x-10 gap-y-8 px-4 py-10 sm:px-6 md:grid-cols-[1.6fr_1fr_1fr]">
        <div>
          <div className="flex items-start gap-3">
            <Logo alt={t.brand.logoAlt} className="size-14" />
            <ParentLogo alt={t.brand.parentLogoAlt} className="size-14" />
            <div>
              <p className="text-lg font-extrabold">{t.brand.club}</p>
              <p className="mt-1 max-w-xs text-sm text-ink-soft">{t.brand.affiliatedLine}</p>
            </div>
          </div>
          <section aria-labelledby="institutional-affiliation" className="mt-5">
            <h2 id="institutional-affiliation" className="font-extrabold">
              {t.brand.tutelleLabel}
            </h2>
            <ul className="mt-2 space-y-1 text-sm text-ink-soft">
              {t.brand.tutelleLines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </section>
        </div>

        <nav aria-labelledby="footer-explore">
          <h2 id="footer-explore" className="font-extrabold">
            {t.footer.explore}
          </h2>
          <ul className="mt-1">
            <li>
              <Link href="/missions" className={linkClass}>
                {t.nav.missions}
              </Link>
            </li>
            <li>
              <Link href="/member" className={linkClass}>
                {t.nav.card}
              </Link>
            </li>
            <li>
              <Link href="/verify" className={linkClass}>
                {t.nav.verify}
              </Link>
            </li>
          </ul>
        </nav>

        <nav aria-labelledby="footer-team">
          <h2 id="footer-team" className="font-extrabold">
            {t.footer.team}
          </h2>
          <ul className="mt-1">
            <li>
              <Link href="/admin" prefetch={false} className={linkClass}>
                {t.footer.admin}
              </Link>
            </li>
          </ul>
        </nav>
      </div>

      <p className="mx-auto max-w-6xl border-t border-line px-4 py-5 text-sm text-ink-soft sm:px-6">
        © <span className="tabular-nums">{year}</span> <bdi>{t.brand.association}</bdi>. {t.footer.rights}
      </p>
    </footer>
  );
}
