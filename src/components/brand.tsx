import Image from "next/image";
import { cn } from "@/lib/cn";
import { khatimPath } from "@/lib/khatim";

/**
 * Placeholder mark: the letter خ of الخوارزمي inside a khatim, the eight-pointed
 * star of Algerian zellige. Swap public/brand/logo.svg for the official logo and
 * run scripts/generate-icons.mjs; it updates everywhere.
 */
export function Logo({ alt = "", className }: { alt?: string; className?: string }) {
  return (
    <Image
      src="/brand/logo.svg"
      alt={alt}
      width={64}
      height={64}
      unoptimized
      loading="eager"
      className={cn("shrink-0", className)}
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
