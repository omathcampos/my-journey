/** My Journey mark: a winding path from the starting point to a highlighted goal. */
export function Logo({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="My Journey">
      <defs>
        <linearGradient id="mj-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2563eb" />
          <stop offset="1" stopColor="#7c9dff" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#mj-g)" />
      <path
        d="M15 49 C 15 36, 30 40, 30 30 S 40 22, 46 17"
        fill="none"
        stroke="#fff"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <circle cx="15" cy="49" r="5" fill="#fff" />
      <circle cx="47" cy="16" r="7" fill="#f59e0b" stroke="#fff" strokeWidth="3" />
    </svg>
  )
}
