import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { DesktopNav, MobileTabs, SignOut } from "@/components/admin/admin-nav";
import { Logo } from "@/components/brand";
import { LanguageSwitch } from "@/components/site/language-switch";
import { SkipLink } from "@/components/site/skip-link";
import { ToastProvider } from "@/components/ui/toast";
import { getAdmin } from "@/lib/auth";
import { getAdminText } from "@/lib/locale";
import { homeFor } from "@/lib/permissions";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: ReactNode }) {
  // Each page checks its own permission; this only decides what the frame shows.
  const [admin, t] = await Promise.all([getAdmin(), getAdminText()]);
  if (!admin) redirect("/admin/login");

  return (
    <ToastProvider>
      <div className="min-h-dvh bg-surface-muted pb-[calc(4rem+env(safe-area-inset-bottom))] lg:pb-0">
        <SkipLink />
        <header className="sticky top-0 z-40 border-b border-line bg-surface">
          <div className="mx-auto flex h-16 max-w-7xl items-center gap-1 px-4 sm:px-6">
            <Link href={homeFor(admin.role)} className="me-auto flex min-w-0 items-center gap-3 rounded-lg lg:me-6">
              <Logo className="size-10" />
              <span className="min-w-0 leading-tight">
                <span className="block truncate text-base/6 font-extrabold">
                  <bdi>{admin.fullName}</bdi>
                </span>
                <span className="block text-xs/5 font-medium text-ink-soft">{t.roles[admin.role]}</span>
              </span>
            </Link>
            <DesktopNav role={admin.role} />
            <Link
              href="/"
              className="ms-auto hidden min-h-11 items-center rounded-lg px-3 font-bold text-ink-soft hover:bg-[#f1f5f9] hover:text-ink sm:inline-flex"
            >
              {t.nav.site}
            </Link>
            <LanguageSwitch />
            <SignOut />
          </div>
        </header>
        <main id="main" className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:py-8">
          {children}
        </main>
      </div>
      <MobileTabs role={admin.role} />
    </ToastProvider>
  );
}
