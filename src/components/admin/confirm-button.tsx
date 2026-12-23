"use client";

import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import type { Result } from "@/lib/result";
import { useAction } from "./use-action";
import { useAdminText } from "./use-admin-text";

type Props<Data> = {
  children: ReactNode;
  /** The action's name, repeated on the confirmation button so it's clear what happens. */
  label: string;
  question: string;
  action: () => Promise<Result<Data>>;
  success?: string | ((data: Data) => string);
  onSuccess?: () => void;
  variant?: "danger" | "danger-ghost";
  className?: string;
};

/** A button for things that can't be undone. It asks first. */
export function ConfirmButton<Data>({
  children,
  label,
  question,
  action,
  success,
  onSuccess,
  variant = "danger",
  className,
}: Props<Data>) {
  const t = useAdminText().common;
  const [open, setOpen] = useState(false);
  const { pending, run } = useAction();

  return (
    <>
      <Button variant={variant} className={className} onClick={() => setOpen(true)}>
        {children}
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} title={label} closeLabel={t.close}>
        <p className="text-ink-soft">{question}</p>
        <div className="mt-6 grid gap-2 sm:grid-cols-2">
          <Button variant="outline" size="lg" onClick={() => setOpen(false)}>
            {t.cancel}
          </Button>
          <Button
            size="lg"
            pending={pending}
            onClick={() =>
              run(action, {
                success,
                onSuccess: () => {
                  setOpen(false);
                  onSuccess?.();
                },
              })
            }
          >
            {label}
          </Button>
        </div>
      </Dialog>
    </>
  );
}
