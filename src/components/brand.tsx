import Image from "next/image";
import { cn } from "@/lib/cn";
import { khatimPath } from "@/lib/khatim";

/**
 * Official Volunteer Club emblem (public/brand/logo.png): a circular,
 * transparent-corner 640x640 PNG generated together with the PWA icons and the
 * PDF certificate logo by scripts/generate-icons.mjs.
 *
 * `surface="dark"` adds a light ring around the emblem so it separates from
 * Obsidian panels instead of reading as a bare white disc.
 */
export function Logo({
  alt = "",
  surface = "light",
  className,
}: {
  alt?: string;
  surface?: "light" | "dark";
  className?: string;
}) {
  return (
    <Image
      src="/brand/logo.png"
      alt={alt}
      width={640}
      height={640}
      unoptimized
      loading="eager"
      className={cn(
        "shrink-0 rounded-full bg-white object-cover",
        surface === "dark" ? "ring-2 ring-white/25 ring-offset-2 ring-offset-obsidian" : "ring-1 ring-line",
        className,
      )}
    />
  );
}

export function ParentLogo({ alt = "", className }: { alt?: string; className?: string }) {
  return (
    <Image
      src="/brand/khawarizmi-logo.png"
      alt={alt}
      width={640}
      height={640}
      unoptimized
      loading="eager"
      className={cn("shrink-0 rounded-lg bg-white object-contain ring-1 ring-line", className)}
    />
  );
}

/** Star-and-cross tiling, reserved for official items: the member card and certificates. */
export function KhatimPattern({ id, size = 44, className }: { id: string; size?: number; className?: string }) {
  return (
    <svg aria-hidden className={cn("pointer-events-none absolute inset-0 size-full", className)}>
      <defs>
        <pattern id={id} width={size} height={size} patternUnits="userSpaceOnUse">
          <path d={khatimPath(size)} fill="none" stroke="currentColor" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}
