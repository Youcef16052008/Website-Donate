import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SignInForm } from "@/components/admin/sign-in-form";
import { Logo } from "@/components/brand";
import { LanguageSwitch } from "@/components/site/language-switch";
import { getAdmin, needsSetup } from "@/lib/auth";
import { getAdminText } from "@/lib/locale";
import { homeFor } from "@/lib/permissions";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getAdminText();
  return { title: t.login.metaTitle, robots: { index: false, follow: false } };
}

export default async function LoginPage() {
  const [admin, text] = await Promise.all([getAdmin(), getAdminText()]);
  if (admin) redirect(homeFor(admin.role));
  const setup = await needsSetup();
  const t = text.login;

  return (
    <div className="flex min-h-dvh flex-col bg-surface-muted">
      <header className="mx-auto flex w-full max-w-md items-center justify-between px-4 pt-4">
        <Link href="/" className="inline-flex min-h-11 items-center gap-2 font-bold text-ink-soft hover:text-ink">
          <ArrowRight aria-hidden className="size-4.5 ltr:rotate-180" strokeWidth={2.5} />
          {t.backToSite}
        </Link>
        <LanguageSwitch />
      </header>
      <main className="mx-auto w-full max-w-md grow px-4 py-8 sm:py-14">
        <div className="rounded-xl border border-line bg-surface p-6 shadow-card sm:p-8">
          <Logo className="size-14" />
          <h1 className="mt-4 text-2xl font-extrabold">{setup ? t.setupTitle : t.title}</h1>
          <p className="mt-1 text-ink-soft">{setup ? t.setupBody : t.body}</p>
          <div className="mt-6">
            <SignInForm
              setup={setup}
              needsKey={Boolean(process.env.SETUP_KEY) || (setup && process.env.NODE_ENV === "production")}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
