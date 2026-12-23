import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { LocaleProvider } from "@/components/locale-provider";
import { ServiceWorker } from "@/components/site/service-worker";
import { dirOf } from "@/lib/i18n";
import { getLocale, getSiteText } from "@/lib/locale";
import { baseUrl } from "@/lib/request";
import { fontVariables } from "./fonts";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const [t, locale, base] = await Promise.all([getSiteText(), getLocale(), baseUrl()]);
  const title = `${t.brand.club} | ${t.brand.association}`;

  return {
    metadataBase: new URL(base),
    title: { default: title, template: `%s | ${t.brand.association}` },
    description: t.brand.description,
    applicationName: t.brand.association,
    manifest: "/manifest.json",
    openGraph: {
      type: "website",
      siteName: t.brand.association,
      title,
      description: t.brand.description,
      locale: locale === "ar" ? "ar_DZ" : "en",
      images: [{ url: "/og.jpg", width: 1200, height: 630, alt: t.hero.title }],
    },
    twitter: { card: "summary_large_image" },
    appleWebApp: { capable: true, title: t.brand.association, statusBarStyle: "default" },
    formatDetection: { telephone: false },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#ffffff",
};

/** Browsers offer installation very early, so the offer is caught here and used later by InstallApp. */
const catchInstallOffer = `addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.__ajasInstall=e;dispatchEvent(new Event("ajas-install"))})`;

export default async function RootLayout({ children }: { children: ReactNode }) {
  const locale = await getLocale();

  return (
    <html lang={locale} dir={dirOf(locale)} className={fontVariables}>
      <body>
        <script dangerouslySetInnerHTML={{ __html: catchInstallOffer }} />
        <LocaleProvider locale={locale}>{children}</LocaleProvider>
        <ServiceWorker />
      </body>
    </html>
  );
}
