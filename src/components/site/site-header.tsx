import Link from "next/link";
import { Logo } from "@/components/brand";
import { ButtonLink } from "@/components/ui/button";
import { getMember } from "@/lib/auth";
import { getSiteText } from "@/lib/locale";
import { LanguageSwitch } from "./language-switch";
import { NavLink } from "./nav-link";

export async function SiteHeader() {
  const [t, member] = await Promise.all([getSiteText(), getMember()]);

  return (
    <header className="no-print sticky top-0 z-40 border-b border-line/70 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-18 max-w-6xl items-center gap-1 px-4 sm:px-6">
        <Link href="/" className="me-auto flex min-w-0 items-center gap-3 rounded-lg">
          <Logo className="size-11 sm:size-12" />
          <span className="min-w-0 leading-tight">
            <span className="block truncate text-base/6 font-extrabold">{t.brand.clubShort}</span>
            <span className="block truncate text-xs/5 font-medium text-ink-soft">
              <span className="lg:hidden">{t.brand.affiliatedLine}</span>
              <span className="hidden lg:inline">{t.brand.club}</span>
            </span>
          </span>
        </Link>

        <nav aria-label={t.nav.label} className="hidden items-center md:flex">
          <NavLink href="/missions">{t.nav.missions}</NavLink>
          <NavLink href="/verify">{t.nav.verify}</NavLink>
          {!member && <NavLink href="/member">{t.nav.card}</NavLink>}
        </nav>

        <LanguageSwitch />

        <span className="ms-1 hidden md:block">
          <ButtonLink href={member ? "/member" : "/join"} className="shadow-elevated">
            {member ? t.nav.card : t.nav.join}
          </ButtonLink>
        </span>
      </div>
    </header>
  );
}
