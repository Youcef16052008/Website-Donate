import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { formatPhone } from "@/lib/phone";

/** Phone numbers read left to right in every language. */
export function Phone({ value, className }: { value: string; className?: string }) {
  return (
    <span dir="ltr" className={cn("inline-block whitespace-nowrap tabular-nums", className)}>
      {formatPhone(value)}
    </span>
  );
}

/** Member codes, certificate codes, times and other left-to-right fragments. */
export function Ltr({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span dir="ltr" className={cn("inline-block tabular-nums", className)}>
      {children}
    </span>
  );
}

export function EmptyState({
  title,
  body,
  children,
}: {
  title: string;
  body?: string;
  children?: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-dashed border-[#cbd5e1] px-6 py-12 text-center">
      <p className="text-lg font-extrabold">{title}</p>
      {body && <p className="mx-auto mt-1 max-w-md text-ink-soft">{body}</p>}
      {children && <div className="mt-5 flex justify-center">{children}</div>}
    </div>
  );
}
