"use client";

import { CloudCheck, LogOut } from "lucide-react";
import { useEffect, useState, useTransition } from "react";
import { closeCard } from "@/actions/member";
import { useSiteText } from "@/components/locale-provider";
import { Button } from "@/components/ui/button";

/** Asks the service worker to do something and waits for its answer. */
async function tellServiceWorker(type: "keep-card" | "forget-card"): Promise<boolean> {
  if (!("serviceWorker" in navigator)) return false;
  // `ready` never settles when registration was refused, so check first.
  const registration = await navigator.serviceWorker.getRegistration();
  if (!registration) return false;
  const worker = (await navigator.serviceWorker.ready).active;
  if (!worker) return false;
  return new Promise((resolve) => {
    const channel = new MessageChannel();
    const timer = setTimeout(() => resolve(false), 10_000);
    channel.port1.onmessage = (event) => {
      clearTimeout(timer);
      resolve(Boolean(event.data?.ok));
    };
    worker.postMessage({ type }, [channel.port2]);
  });
}

/**
 * Keeps a copy of the card on the phone so it opens at a beach or forest with
 * no signal, and says so once the copy is really there.
 */
export function OfflineCard() {
  const t = useSiteText().member;
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let active = true;
    // The service worker may still be installing on the very first visit.
    const attempt = async (tries: number) => {
      const ok = navigator.onLine && (await tellServiceWorker("keep-card"));
      if (!active) return;
      if (ok) setSaved(true);
      else if (tries > 0) setTimeout(() => active && attempt(tries - 1), 2500);
    };
    attempt(3);
    return () => {
      active = false;
    };
  }, []);

  return (
    <p aria-live="polite" className="min-h-7 text-sm font-semibold text-ink-soft">
      {saved && (
        <span className="step-in inline-flex items-center gap-1.5">
          <CloudCheck aria-hidden className="size-5 text-brand-green" />
          {t.offlineReady}
        </span>
      )}
    </p>
  );
}

export function SignOutButton() {
  const t = useSiteText().member;
  const [pending, startTransition] = useTransition();

  return (
    <Button
      variant="ghost"
      pending={pending}
      onClick={() =>
        startTransition(async () => {
          try {
            await closeCard();
            await tellServiceWorker("forget-card");
          } catch {
            // Offline: stay signed in; the card is still useful.
          }
        })
      }
    >
      {!pending && <LogOut aria-hidden className="size-5 rtl:-scale-x-100" />}
      {t.logout}
    </Button>
  );
}
