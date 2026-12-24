import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function BackLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="-mt-2 mb-1 inline-flex min-h-11 items-center gap-2 font-bold text-ink-soft hover:text-ink"
    >
      <ArrowRight aria-hidden className="size-4.5 ltr:rotate-180" strokeWidth={2.5} />
      {children}
    </Link>
  );
}

export function Panel({
  title,
  action,
  className,
  children,
}: {
  title?: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={cn("rounded-xl border border-line bg-surface p-5 shadow-card", className)}>
      {(title || action) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          {title && <h2 className="text-lg font-extrabold">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

/** Row of links that filter a list, each with how many items it holds. */
export function FilterLinks({
  label,
  items,
}: {
  label: string;
  items: { href: string; label: string; count: number; active: boolean }[];
}) {
  return (
    <nav aria-label={label} className="scroll-row -mx-4 px-4 sm:mx-0 sm:px-0">
      <ul className="flex w-max gap-2 py-0.5">
        {items.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              scroll={false}
              aria-current={item.active ? "page" : undefined}
              className={cn(
                "inline-flex min-h-11 items-center gap-2 rounded-full border px-4 font-bold transition-colors",
                item.active
                  ? "border-obsidian bg-obsidian text-white"
                  : "border-[#cbd5e1] bg-surface text-ink hover:border-ink-soft",
              )}
            >
              {item.label}
              <span className={cn("text-sm tabular-nums", item.active ? "text-white/75" : "text-ink-soft")}>
                {item.count}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
