"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";

type DialogProps = {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  closeLabel: string;
  children: ReactNode;
};

/** Built on the native dialog element, which handles focus, Escape and screen readers. */
export function Dialog({ open, onClose, title, description, closeLabel, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-labelledby={`${id}-title`}
      aria-describedby={description ? `${id}-body` : undefined}
      onClose={onClose}
      onClick={(event) => {
        // The panel covers the dialog, so a click on the dialog itself is outside it.
        if (event.target === ref.current) onClose();
      }}
    >
      {open && (
        <div className="flex max-h-[92dvh] flex-col rounded-t-xl bg-surface sm:rounded-xl">
          <header className="flex items-start gap-3 border-b border-line py-3 ps-5 pe-3">
            <div className="min-w-0 grow py-1.5">
              <h2 id={`${id}-title`} className="text-lg font-extrabold">
                {title}
              </h2>
              {description && (
                <p id={`${id}-body`} className="mt-1 text-sm text-ink-soft">
                  {description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={closeLabel}
              className="grid size-11 shrink-0 place-items-center rounded-lg text-ink-soft transition-colors hover:bg-[#f1f5f9] hover:text-ink"
            >
              <X aria-hidden className="size-5" />
            </button>
          </header>
          <div className="overflow-y-auto overscroll-contain px-5 pt-5">
            <div className="pb-[max(1.25rem,env(safe-area-inset-bottom))]">{children}</div>
          </div>
        </div>
      )}
    </dialog>
  );
}
