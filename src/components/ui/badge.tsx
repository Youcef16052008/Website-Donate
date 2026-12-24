import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export type Tone = "red" | "green" | "neutral" | "ink";

const tones: Record<Tone, string> = {
  red: "bg-brand-red-soft text-brand-red-hover",
  green: "bg-brand-green-soft text-brand-green-hover",
  neutral: "bg-[#f1f5f9] text-ink-soft",
  ink: "bg-obsidian text-white",
};

export function Badge({
  tone = "neutral",
  icon: Icon,
  className,
  children,
}: {
  tone?: Tone;
  icon?: LucideIcon;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[0.8125rem]/5 font-bold",
        tones[tone],
        className,
      )}
    >
      {Icon && <Icon aria-hidden className="size-3.5" strokeWidth={2.5} />}
      {children}
    </span>
  );
}
