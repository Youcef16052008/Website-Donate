/** Shown for the moment a team page takes to load, so taps on the navigation answer at once. */
export default function Loading() {
  return (
    <div aria-hidden className="animate-pulse">
      <div className="h-9 w-44 rounded-lg bg-line" />
      <div className="mt-6 h-12 rounded-lg bg-line" />
      <div className="mt-6 space-y-3">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="h-32 rounded-xl border border-line bg-surface" />
        ))}
      </div>
    </div>
  );
}
