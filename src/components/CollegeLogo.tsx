export function CollegeLogo({ size = 44 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-label="St. Joseph's College Crest">
      <defs>
        <linearGradient id="crestGrad" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1e3a5f" />
          <stop offset="100%" stopColor="#0284c7" />
        </linearGradient>
      </defs>
      <path d="M32 4L56 13V31C56 46 45.5 56.5 32 60C18.5 56.5 8 46 8 31V13L32 4Z" fill="url(#crestGrad)" stroke="#bae6fd" strokeWidth="2.5" />
      <path d="M22 25H42M32 17V45M23 39C26 42 38 42 41 39" stroke="#faf8f2" strokeWidth="3" strokeLinecap="round" />
      <circle cx="32" cy="17" r="2.5" fill="#38bdf8" />
    </svg>
  );
}
