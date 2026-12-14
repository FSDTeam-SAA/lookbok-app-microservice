/** Small inline loading spinner; inherits the text colour. */
export function Spinner({ className = "size-4", label }: { className?: string; label?: string }) {
  return (
    <span
      role={label ? "status" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={`spinner inline-block shrink-0 ${className}`}
    />
  );
}
