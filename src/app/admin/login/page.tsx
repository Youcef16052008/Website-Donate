import { ArrowRight, BadgeCheck, QrCode, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SignInForm } from "@/components/admin/sign-in-form";
import { Logo } from "@/components/brand";
import { LanguageSwitch } from "@/components/site/language-switch";
import { AmbientMesh } from "@/components/ui/ambient";
import { getAdmin, needsSetup } from "@/lib/auth";
import { getAdminText, getSiteText } from "@/lib/locale";
import { homeFor } from "@/lib/permissions";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getAdminText();
  return { title: t.login.metaTitle, robots: { index: false, follow: false } };
}

export default async function LoginPage() {
  const [admin, text, site] = await Promise.all([getAdmin(), getAdminText(), getSiteText()]);
  if (admin) redirect(homeFor(admin.role));
  const setup = await needsSetup();
  const t = text.login;
  const points = [
    { icon: ShieldCheck, label: t.panelPoint1 },
    { icon: QrCode, label: t.panelPoint2 },
    { icon: BadgeCheck, label: t.panelPoint3 },
  ];

  return (
    <div className="flex min-h-dvh flex-col bg-surface lg:grid lg:grid-cols-[1.05fr_1fr]">
      {/* Obsidian panel: identity + what the team area does. Decorative on phones. */}
      <aside className="obsidian-surface relative isolate flex flex-col justify-between overflow-hidden px-6 py-8 sm:px-10 lg:px-14 lg:py-12">
        <AmbientMesh className="-z-10" />
        <div aria-hidden className="obsidian-grid pointer-events-none absolute inset-0 -z-10" />

        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Logo surface="dark" className="size-12" />
            <div className="leading-tight">
              <p className="text-base/6 font-extrabold">{site.brand.clubShort}</p>
              <p className="text-xs/5 text-white/70">{site.brand.affiliatedLine}</p>
            </div>
          </div>
          <Link
            href="/"
            className="hidden min-h-11 items-center gap-2 rounded-lg font-bold text-white/80 transition-colors hover:text-white lg:inline-flex"
          >
            <ArrowRight aria-hidden className="size-4.5 ltr:rotate-180" strokeWidth={2.5} />
            {t.backToSite}
          </Link>
        </div>

        <div className="mt-10 max-w-lg lg:mt-0">
          <p className="text-sm font-bold tracking-wide text-brand-red uppercase">{t.panelEyebrow}</p>
          <p className="mt-3 text-3xl/11 font-extrabold text-white sm:text-4xl/13">{t.panelTitle}</p>
          <p className="mt-4 text-white/75">{t.panelBody}</p>
          <ul className="mt-7 hidden space-y-3 sm:block">
            {points.map(({ icon: Icon, label }) => (
              <li key={label} className="flex items-center gap-3 text-white/90">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-white/10 text-brand-green-soft ring-1 ring-white/15">
                  <Icon aria-hidden className="size-5" strokeWidth={2.25} />
                </span>
                <span className="font-semibold">{label}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="mt-10 text-xs text-white/55 lg:mt-0">
          <bdi>{site.brand.clubShort}</bdi> · {site.panel.private}
        </p>
      </aside>

      <main className="relative flex grow flex-col px-4 py-6 sm:px-8 lg:justify-center lg:px-14 lg:py-12">
        <header className="mb-6 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-2 font-bold text-ink-soft hover:text-ink lg:hidden"
          >
            <ArrowRight aria-hidden className="size-4.5 ltr:rotate-180" strokeWidth={2.5} />
            {t.backToSite}
          </Link>
          <LanguageSwitch className="ms-auto" />
        </header>

        <div className="mx-auto w-full max-w-md lg:mx-0">
          <div className="rounded-2xl border border-line bg-surface p-6 shadow-elevated sm:p-8">
            <h1 className="text-2xl/8 font-extrabold sm:text-3xl/10">{setup ? t.setupTitle : t.title}</h1>
            <p className="mt-2 text-ink-soft">{setup ? t.setupBody : t.body}</p>
            <div className="mt-6">
              <SignInForm
                setup={setup}
                needsKey={Boolean(process.env.SETUP_KEY) || (setup && process.env.NODE_ENV === "production")}
              />
            </div>
          </div>
          <p className="mt-5 text-center text-sm text-ink-soft lg:text-start">{site.panel.team}</p>
        </div>
      </main>
    </div>
  );
}
