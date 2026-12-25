/** A strip of half-hour diary boxes: ON, ON, OFF, ON. */
export function Logo({ className = "h-6 w-10" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 40 24" className={className}>
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x={1 + i * 10} y="5" width="8" height="14" fill={i === 2 ? "#a33a1f" : "#1a4f9c"} />
      ))}
      <path d="M20 0l-3 4h6z" fill="#121a2b" />
    </svg>
  );
}
