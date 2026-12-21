/** Crisp custom O₂ mark (matches favicon.svg and app icons). */
export function O2Mark({ className = "size-10" }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect width="64" height="64" rx="14" fill="#13306a" />
      <rect x="2" y="2" width="60" height="60" rx="12" stroke="#2a4f96" strokeWidth="1.5" />
      <path
        d="M40 15.5c3.2-1.8 7-1.6 10.2.3"
        stroke="#e8820c"
        strokeWidth="2.4"
        strokeLinecap="round"
        opacity="0.95"
      />
      <path
        d="M43 20.5c2.8-1.4 6-1.2 8.5.4"
        stroke="#f8f4ec"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.5"
      />
      <circle cx="25.5" cy="31" r="14.5" stroke="#f8f4ec" strokeWidth="6.5" />
      <path
        d="M41.2 38.2c0-3.4 2.7-5.7 6.5-5.7 3.7 0 6.2 2.1 6.2 5.2 0 2.3-1.2 4.1-3.8 6.1l-4.2 3.2h8.4v4H39.8v-3.5l7.2-5.6c1.7-1.3 2.4-2.4 2.4-3.7 0-1.3-1-2.1-2.4-2.1-1.5 0-2.5.9-2.7 2.4h-3.1v-.3Z"
        fill="#e8820c"
      />
    </svg>
  );
}
