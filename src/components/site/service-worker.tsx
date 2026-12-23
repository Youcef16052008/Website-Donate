"use client";

import { useEffect } from "react";

/** Registers the service worker that makes the app installable and usable offline. */
export function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Private windows and some embedded previews refuse; the site works without it.
    });
  }, []);
  return null;
}
