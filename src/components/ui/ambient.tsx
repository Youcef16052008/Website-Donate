import { cn } from "@/lib/cn";

/**
 * Slow, continuous ambient mesh for Obsidian panels (auth, sign-up wizard).
 * Two blurred orbs — crimson and emerald — drift behind the content. Pure CSS,
 * paused by `prefers-reduced-motion` and hidden when printing (see globals.css).
 */
export function AmbientMesh({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("ambient-mesh", className)}>
      <span className="ambient-orb ambient-orb-red -start-24 -top-24 size-80 sm:size-96" />
      <span className="ambient-orb ambient-orb-green -end-28 -bottom-28 size-96 sm:size-[28rem]" />
    </div>
  );
}
