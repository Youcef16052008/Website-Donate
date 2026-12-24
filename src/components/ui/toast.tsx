"use client";

import { CircleAlert, CircleCheck } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

type Toast = { id: number; message: string; tone: "success" | "error" };
type Notify = { success: (message: string) => void; error: (message: string) => void };

const ToastContext = createContext<Notify | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);

  const show = useCallback((tone: Toast["tone"], message: string) => {
    setToast((previous) => ({ id: (previous?.id ?? 0) + 1, message, tone }));
  }, []);

  const notify = useMemo<Notify>(
    () => ({
      success: (message) => show("success", message),
      error: (message) => show("error", message),
    }),
    [show],
  );

  useEffect(() => {
    if (!toast) return;
    // Longer messages stay longer.
    const timer = setTimeout(() => setToast(null), 3000 + toast.message.length * 45);
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <ToastContext value={notify}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-4 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-50 flex justify-center md:bottom-6"
      >
        {toast && (
          <p
            key={toast.id}
            className="step-in flex max-w-md items-start gap-2.5 rounded-xl bg-obsidian px-4 py-3 font-semibold text-white shadow-card"
          >
            {toast.tone === "success" ? (
              <CircleCheck aria-hidden className="mt-1 size-5 shrink-0 text-[#4ade80]" />
            ) : (
              <CircleAlert aria-hidden className="mt-1 size-5 shrink-0 text-[#fda4af]" />
            )}
            <span>{toast.message}</span>
          </p>
        )}
      </div>
    </ToastContext>
  );
}

export function useToast(): Notify {
  const notify = useContext(ToastContext);
  if (!notify) throw new Error("useToast needs a ToastProvider above it");
  return notify;
}
