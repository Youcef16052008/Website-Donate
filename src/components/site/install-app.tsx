"use client";

import { Smartphone } from "lucide-react";
import { useSyncExternalStore } from "react";
import { useSiteText } from "@/components/locale-provider";
import { Button } from "@/components/ui/button";

type InstallEvent = Event & { prompt: () => Promise<void> };
type InstallWindow = Window & { __ajasInstall?: InstallEvent | null };

/** Fired by the small script in the layout, which catches the browser's offer before React loads. */
const EVENT = "ajas-install";

function subscribe(onChange: () => void) {
  const installed = () => {
    (window as InstallWindow).__ajasInstall = null;
    onChange();
  };
  const standalone = window.matchMedia("(display-mode: standalone)");
  window.addEventListener(EVENT, onChange);
  window.addEventListener("appinstalled", installed);
  standalone.addEventListener("change", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("appinstalled", installed);
    standalone.removeEventListener("change", onChange);
  };
}

type Mode = "installed" | "ready" | "ios" | "manual";

function readMode(): Mode {
  const nav = navigator as Navigator & { standalone?: boolean };
  if (window.matchMedia("(display-mode: standalone)").matches || nav.standalone) return "installed";
  if ((window as InstallWindow).__ajasInstall) return "ready";
  const touchMac = nav.userAgent.includes("Macintosh") && nav.maxTouchPoints > 1;
  return /iPhone|iPad|iPod/.test(nav.userAgent) || touchMac ? "ios" : "manual";
}

export function InstallApp() {
  const t = useSiteText().install;
  const mode = useSyncExternalStore<Mode>(subscribe, readMode, () => "manual");
  if (mode === "installed") return null;

  const install = async () => {
    const target = window as InstallWindow;
    await target.__ajasInstall?.prompt();
    // The browser allows each offer to be used once.
    target.__ajasInstall = null;
    window.dispatchEvent(new Event(EVENT));
  };

  return (
    <section aria-labelledby="install-title" className="no-print border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-col gap-5 px-4 py-10 sm:px-6 md:flex-row md:items-center">
        <Smartphone aria-hidden className="hidden size-10 shrink-0 text-ink-soft md:block" strokeWidth={1.5} />
        <div className="grow">
          <h2 id="install-title" className="text-xl font-extrabold">
            {t.title}
          </h2>
          <p className="mt-1 text-ink-soft">{t.body}</p>
        </div>
        {mode === "ready" ? (
          <Button variant="ink" size="lg" onClick={install}>
            {t.button}
          </Button>
        ) : (
          <p className="max-w-sm rounded-lg bg-surface-muted px-4 py-3 font-semibold">
            {mode === "ios" ? t.iosHint : t.otherHint}
          </p>
        )}
      </div>
    </section>
  );
}
