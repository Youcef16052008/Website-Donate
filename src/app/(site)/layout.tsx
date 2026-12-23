import type { ReactNode } from "react";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { SkipLink } from "@/components/site/skip-link";
import { TabBar } from "@/components/site/tab-bar";
import { getMember } from "@/lib/auth";

export default async function SiteLayout({ children }: { children: ReactNode }) {
  const member = await getMember();

  return (
    <div className="flex min-h-dvh flex-col pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0">
      <SkipLink />
      <SiteHeader />
      <main id="main" className="grow">
        {children}
      </main>
      <SiteFooter />
      <TabBar isMember={Boolean(member)} />
    </div>
  );
}
