import { LoaderCircle } from "lucide-react";
import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "green" | "green-soft" | "ink" | "outline" | "ghost" | "danger" | "danger-ghost";
type Size = "tight" | "md" | "lg" | "icon" | "icon-lg";

const base =
  "inline-flex shrink-0 select-none items-center justify-center gap-2 rounded-lg text-center font-bold transition-colors duration-150 disabled:opacity-55";

const variants: Record<Variant, string> = {
  primary: "bg-brand-red text-white hover:bg-brand-red-hover",
  green: "bg-brand-green text-white hover:bg-brand-green-hover",
  "green-soft": "bg-brand-green-soft text-brand-green-hover hover:bg-[#d6f7e6]",
  ink: "bg-obsidian text-white hover:bg-obsidian-soft",
  outline: "border border-[#cbd5e1] bg-surface text-ink hover:border-ink-soft hover:bg-surface-muted",
  ghost: "text-ink-soft hover:bg-[#f1f5f9] hover:text-ink",
  danger: "border border-[#f3c6ce] bg-surface text-brand-red hover:bg-brand-red-soft",
  "danger-ghost": "text-brand-red hover:bg-brand-red-soft",
};

const sizes: Record<Size, string> = {
  /** For three buttons side by side on a phone. */
  tight: "min-h-11 px-2 py-2 text-[0.9375rem]/6",
  md: "min-h-11 px-4 py-2 text-[0.9375rem]/6",
  lg: "min-h-13 px-6 py-3 text-base/6",
  icon: "size-11",
  "icon-lg": "size-12",
};

export function buttonClass(variant: Variant = "primary", size: Size = "md", className?: string): string {
  return cn(base, variants[variant], sizes[size], className);
}

type ButtonProps = ComponentProps<"button"> & {
  variant?: Variant;
  size?: Size;
  /** Shows a spinner and blocks repeat taps while something is being saved. */
  pending?: boolean;
};

export function Button({ variant, size, pending, className, children, disabled, type, ...props }: ButtonProps) {
  return (
    <button
      type={type ?? "button"}
      className={buttonClass(variant, size, className)}
      disabled={disabled || pending}
      aria-busy={pending || undefined}
      {...props}
    >
      {pending && <LoaderCircle aria-hidden className="size-5 animate-spin" />}
      {children}
    </button>
  );
}

type ButtonLinkProps = ComponentProps<typeof Link> & { variant?: Variant; size?: Size };

export function ButtonLink({ variant, size, className, ...props }: ButtonLinkProps) {
  return <Link className={buttonClass(variant, size, className)} {...props} />;
}
