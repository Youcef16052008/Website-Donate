"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function useIsActive(href: string): boolean {
  const pathname = usePathname();
  return href === "/" || href === "/admin" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
}

/** Desktop navigation link. The current section carries the red underline. */
export function NavLink({ href, children }: { href: string; children: ReactNode }) {
  const active = useIsActive(href);
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "relative flex h-16 items-center px-3 font-bold transition-colors after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:transition-colors",
        active ? "text-ink after:bg-brand-red" : "text-ink-soft hover:text-ink",
      )}
    >
      {children}
    </Link>
  );
}
