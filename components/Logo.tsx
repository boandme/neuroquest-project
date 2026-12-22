export function Logo({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" className={className}>
      <rect width="32" height="32" rx="8" fill="#3a3f9e" />
      <path d="M4 22c3 0 4-12 8-12s4 10 7 10 3-7 5-7 2 4 4 4" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="12" cy="10" r="2.2" fill="#ffb4a3" />
    </svg>
  );
}
