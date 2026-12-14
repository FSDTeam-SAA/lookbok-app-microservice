/** Placeholder rows shown while a list loads. */
export function SkeletonRows({ rows = 4, thumb = true, className = "" }: { rows?: number; thumb?: boolean; className?: string }) {
  return (
    <ul className={`space-y-2 ${className}`} aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <li key={i} className="adm-panel flex items-center gap-3 p-2.5" style={{ opacity: 1 - i * 0.15 }}>
          {thumb && <div className="skeleton size-14 shrink-0 rounded-lg" />}
          <div className="flex-1 space-y-2">
            <div className="skeleton h-4 w-3/5 rounded" />
            <div className="skeleton h-3 w-2/5 rounded" />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function SkeletonBlock({ className = "h-40" }: { className?: string }) {
  return <div className={`skeleton rounded-xl ${className}`} aria-hidden="true" />;
}
