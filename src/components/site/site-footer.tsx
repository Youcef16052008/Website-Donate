import Link from "next/link";
import { Logo } from "@/components/brand";
import { getSiteText } from "@/lib/locale";

const linkClass =
  "inline-flex min-h-11 items-center text-ink-soft underline-offset-4 transition-colors hover:text-ink hover:underline";

export async function SiteFooter() {
  const t = await getSiteText();
  const year = new Date().getFullYear();

  return (
    <footer className="no-print border-t border-line bg-surface">
      <div className="mx-auto grid max-w-6xl gap-x-10 gap-y-8 px-4 py-10 sm:px-6 md:grid-cols-[1.6fr_1fr_1fr]">
        <div className="flex items-start gap-4">
          <Logo className="size-14" />
          <div>
            <p className="text-lg font-extrabold">{t.brand.association}</p>
            <p className="mt-1 max-w-xs text-ink-soft">{t.brand.club}</p>
          </div>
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
        © <span className="tabular-nums">{year}</span> <bdi>A.J.A.S El-Khawarizmi</bdi>. {t.footer.rights}
      </p>
    </footer>
  );
}
