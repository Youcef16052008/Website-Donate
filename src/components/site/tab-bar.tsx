"use client";

import { BadgeCheck, House, IdCard, Target, UserPlus, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSiteText } from "@/components/locale-provider";
import { cn } from "@/lib/cn";
import { useIsActive } from "./nav-link";

function Tab({ href, icon: Icon, label }: { href: string; icon: LucideIcon; label: string }) {
  const active = useIsActive(href);
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "relative flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-bold before:absolute before:inset-x-4 before:top-0 before:h-0.5",
        active ? "text-ink before:bg-brand-red" : "text-ink-soft",
      )}
    >
      <Icon aria-hidden className="size-5.5" strokeWidth={active ? 2.4 : 2} />
      {label}
    </Link>
  );
}

/** App-style navigation within thumb reach on phones. Desktop uses the header instead. */
export function TabBar({ isMember }: { isMember: boolean }) {
  const t = useSiteText().nav;
  const pathname = usePathname();
  // The sign-up form has its own buttons at the bottom and nothing to distract from it.
  if (pathname === "/join") return null;

  return (
    <nav
      aria-label={t.label}
      className={cn(
        "no-print fixed inset-x-0 bottom-0 z-40 grid border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden",
        isMember ? "grid-cols-4" : "grid-cols-5",
      )}
    >
      <Tab href="/" icon={House} label={t.home} />
      <Tab href="/missions" icon={Target} label={t.missions} />
      {!isMember && (
        <Link
          href="/join"
          className="m-1.5 flex flex-col items-center justify-center gap-1 rounded-lg bg-brand-red text-xs font-bold text-white transition-colors active:bg-brand-red-hover"
        >
          <UserPlus aria-hidden className="size-5.5" />
          {t.join}
        </Link>
      )}
      <Tab href="/member" icon={IdCard} label={t.card} />
      <Tab href="/verify" icon={BadgeCheck} label={t.verifyShort} />
    </nav>
  );
}
