import { Check, ChevronDown, CircleAlert } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

/* Shared look for text inputs, selects and textareas. 16px text stops iOS zooming in on focus. */
const control =
  "w-full rounded-lg border border-[#cbd5e1] bg-surface-muted text-base text-ink transition-colors placeholder:text-[#64748b] hover:border-[#94a3b8] focus:border-ink focus:bg-surface focus:outline-2 focus:outline-offset-0 focus:outline-ink aria-invalid:border-brand-red aria-invalid:bg-brand-red-soft";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(control, "h-12 px-3.5", className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={cn(control, "min-h-28 px-3.5 py-3 leading-7", className)} {...props} />;
}

export function Select({ className, children, ...props }: ComponentProps<"select">) {
  return (
    <span className={cn("relative block", className)}>
      <select className={cn(control, "h-12 appearance-none truncate ps-3.5 pe-10")} {...props}>
        {children}
      </select>
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute inset-y-0 end-3 my-auto size-5 text-ink-soft"
      />
    </span>
  );
}

/** Connects a control to its hint and error for screen readers. */
export function describe(id: string, { hint, error }: { hint?: unknown; error?: unknown } = {}) {
  const ids = [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean).join(" ");
  return { id, "aria-describedby": ids || undefined, "aria-invalid": error ? (true as const) : undefined };
}

type FieldProps = {
  id: string;
  label: ReactNode;
  hint?: ReactNode;
  error?: string;
  /** The word for "optional" in the current language, when the field can be skipped. */
  optional?: string;
  className?: string;
  children: ReactNode;
};

export function Field({ id, label, hint, error, optional, className, children }: FieldProps) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block font-bold">
        {label}
        {optional && <span className="ms-2 text-sm font-medium text-ink-soft">({optional})</span>}
      </label>
      {children}
      <FieldNotes id={id} hint={hint} error={error} />
    </div>
  );
}

type FieldGroupProps = Omit<FieldProps, "id"> & { id: string };

/** Same as Field, for a set of checkboxes, radios or several inputs under one question. */
export function FieldGroup({ id, label, hint, error, optional, className, children }: FieldGroupProps) {
  return (
    <fieldset
      className={cn("min-w-0", className)}
      aria-describedby={describe(id, { hint, error })["aria-describedby"]}
    >
      <legend className="mb-1.5 font-bold">
        {label}
        {optional && <span className="ms-2 text-sm font-medium text-ink-soft">({optional})</span>}
      </legend>
      {hint && (
        <p id={`${id}-hint`} className="mb-3 text-sm text-ink-soft">
          {hint}
        </p>
      )}
      {children}
      <FieldNotes id={id} error={error} />
    </fieldset>
  );
}

function FieldNotes({ id, hint, error }: { id: string; hint?: ReactNode; error?: string }) {
  return (
    <>
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-1.5 text-sm text-ink-soft">
          {hint}
        </p>
      )}
      {error && <ErrorText id={`${id}-error`}>{error}</ErrorText>}
    </>
  );
}

export function ErrorText({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <p id={id} className="mt-1.5 flex items-start gap-1.5 text-sm font-semibold text-brand-red">
      <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
      <span>{children}</span>
    </p>
  );
}

type ChoiceProps = Omit<ComponentProps<"input">, "type"> & {
  type: "checkbox" | "radio";
  /** A pill for short words, or a box when choices are stacked or fill a grid. */
  shape?: "pill" | "box";
  children: ReactNode;
};

/** A pill that behaves like a checkbox or radio button. Chosen pills turn green with a tick. */
export function Chip({ type, shape = "pill", children, className, ...props }: ChoiceProps) {
  return (
    <label
      className={cn(
        "group/chip inline-flex min-h-11 cursor-pointer select-none items-center gap-1.5 border border-[#cbd5e1] bg-surface px-4 py-2 font-semibold transition-colors hover:border-ink-soft",
        "has-checked:border-brand-green has-checked:bg-brand-green-soft has-checked:text-brand-green-hover",
        "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink",
        shape === "pill" ? "rounded-full" : "rounded-lg",
        className,
      )}
    >
      <input type={type} className="sr-only" {...props} />
      <Check aria-hidden className="-ms-1 hidden size-4 group-has-checked/chip:block" strokeWidth={3} />
      {children}
    </label>
  );
}

/** An on/off switch with its label, for a single yes-or-no answer. */
export function Switch({ children, className, ...props }: Omit<ComponentProps<"input">, "type"> & { children: ReactNode }) {
  return (
    <label className={cn("flex min-h-11 cursor-pointer select-none items-center gap-3", className)}>
      <input type="checkbox" role="switch" className="peer sr-only" {...props} />
      <span
        aria-hidden
        className="relative h-7 w-12 shrink-0 rounded-full bg-[#94a3b8] transition-colors after:absolute after:start-1 after:top-1 after:size-5 after:rounded-full after:bg-white after:transition-[inset-inline-start] peer-checked:bg-brand-green peer-checked:after:start-6 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink"
      />
      <span className="font-semibold">{children}</span>
    </label>
  );
}
