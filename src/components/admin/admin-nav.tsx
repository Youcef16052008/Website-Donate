"use client";

import { Award, LogOut, QrCode, Target, UserCog, Users, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { signOut } from "@/actions/team";
import { NavLink, useIsActive } from "@/components/site/nav-link";
import type { AdminRole } from "@/db/schema";
import { cn } from "@/lib/cn";
import { can, type Permission } from "@/lib/permissions";
import { useAdminText } from "./use-admin-text";

type Section = "volunteers" | "missions" | "checkIn" | "certificates" | "team";

const sections: { key: Section; href: string; icon: LucideIcon; permission: Permission | null }[] = [
  { key: "volunteers", href: "/admin", icon: Users, permission: "volunteers" },
  { key: "missions", href: "/admin/missions", icon: Target, permission: "missions" },
  { key: "checkIn", href: "/admin/check-in", icon: QrCode, permission: "checkin" },
  { key: "certificates", href: "/admin/certificates", icon: Award, permission: "certificates" },
  // Everyone needs this page to change their own password.
  { key: "team", href: "/admin/team", icon: UserCog, permission: null },
];

const visible = (role: AdminRole) => sections.filter(({ permission }) => !permission || can(role, permission));

export function DesktopNav({ role }: { role: AdminRole }) {
  const t = useAdminText().nav;
  return (
    <nav aria-label={t.label} className="hidden lg:flex">
      {visible(role).map(({ key, href }) => (
        <NavLink key={key} href={href}>
          {t[key]}
        </NavLink>
      ))}
    </nav>
  );
}

function Tab({ href, icon: Icon, label }: { href: string; icon: LucideIcon; label: string }) {
  const onProfile = useIsActive("/admin/volunteers");
  const active = useIsActive(href) || (href === "/admin" && onProfile);
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "relative flex min-h-16 min-w-0 grow basis-0 flex-col items-center justify-center gap-1 text-xs font-bold before:absolute before:inset-x-3 before:top-0 before:h-0.5",
        active ? "text-ink before:bg-brand-red" : "text-ink-soft",
      )}
    >
      <Icon aria-hidden className="size-5.5" strokeWidth={active ? 2.4 : 2} />
      {label}
    </Link>
  );
}

export function MobileTabs({ role }: { role: AdminRole }) {
  const t = useAdminText().nav;
  return (
    <nav
      aria-label={t.label}
      className="fixed inset-x-0 bottom-0 z-40 flex border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      {visible(role).map(({ key, href, icon }) => (
        <Tab key={key} href={href} icon={icon} label={t[key]} />
      ))}
    </nav>
  );
}

export function SignOut() {
  const t = useAdminText().nav;
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      aria-label={t.logout}
      title={t.logout}
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          try {
            await signOut();
            router.replace("/admin/login");
          } catch {
            // Offline: stay signed in rather than show a broken page.
          }
        })
      }
      className="grid size-11 shrink-0 place-items-center rounded-lg text-ink-soft transition-colors hover:bg-[#f1f5f9] hover:text-ink disabled:opacity-55"
    >
      <LogOut aria-hidden className="size-5 rtl:-scale-x-100" />
    </button>
  );
}
