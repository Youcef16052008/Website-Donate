"use client";

import { useRouter } from "next/navigation";
import { useEffect, useTransition } from "react";
import { useToast } from "@/components/ui/toast";
import type { Result } from "@/lib/result";
import { useAdminText } from "./use-admin-text";

type Options<Data> = {
  /** Message shown when it worked. */
  success?: string | ((data: Data) => string);
  onSuccess?: (data: Data) => void;
  /** Return true when the error is already shown next to a field. */
  onError?: (error: string, fields: Record<string, string>) => boolean | void;
};

/** Runs a server action, tracks that it's in progress and reports how it went. */
export function useAction() {
  const [pending, startTransition] = useTransition();
  const toast = useToast();
  const t = useAdminText();

  const run = <Data,>(action: () => Promise<Result<Data>>, options: Options<Data> = {}) =>
    startTransition(async () => {
      try {
        const result = await action();
        if (result.ok) {
          const message =
            typeof options.success === "function" ? options.success(result as Data) : options.success;
          if (message) toast.success(message);
          options.onSuccess?.(result as Data);
        } else if (!options.onError?.(result.error, result.fields ?? {})) {
          toast.error(result.error);
        }
      } catch {
        toast.error(navigator.onLine ? t.common.serverError : t.common.networkError);
      }
    });

  return { pending, run };
}

/**
 * Two leaders often call from the same list. Reloading it every half minute,
 * and whenever someone returns to the tab, shows each of them who the other
 * has already reached.
 */
export function useLiveRefresh(paused = false) {
  const router = useRouter();
  useEffect(() => {
    if (paused) return;
    const refresh = () => {
      if (document.visibilityState === "visible" && navigator.onLine) router.refresh();
    };
    const timer = setInterval(refresh, 30_000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [paused, router]);
}
