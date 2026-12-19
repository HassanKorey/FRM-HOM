/** Decorative soft leaf shapes in SVG (no images). Hidden from assistive tech. */
export function LeafDecoration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 400" className={className} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="leafA" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#C8E3B4" />
          <stop offset="1" stopColor="#4CAF50" stopOpacity="0.55" />
        </linearGradient>
        <linearGradient id="leafB" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#E3F1D9" />
          <stop offset="1" stopColor="#C8E3B4" />
        </linearGradient>
      </defs>
      <path d="M340 40C190 40 90 130 90 260c0 30 6 58 17 82 30-110 95-180 200-225C215 175 160 250 135 360c27 15 58 24 92 24 110 0 155-140 113-344Z" fill="url(#leafA)" />
      <path d="M60 120c70 0 120 45 120 110 0 15-3 29-8 41-15-55-48-90-100-112 46 29 74 66 86 121-14 8-29 12-46 12-55 0-78-70-52-172Z" fill="url(#leafB)" />
      <circle cx="300" cy="330" r="18" fill="#E3F1D9" />
      <circle cx="70" cy="330" r="10" fill="#C8E3B4" />
    </svg>
  );
}
