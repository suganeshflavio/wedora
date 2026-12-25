const PHRASES = ['Lighting the diyas…', 'Stringing the marigolds…', 'Drawing the kolam…'];

/** Marigold positions on the ring, rounded so server and client markup match exactly. */
const MARIGOLDS = Array.from({ length: 8 }, (_, i) => {
  const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
  return { x: Math.round((60 + Math.cos(a) * 47) * 100) / 100, y: Math.round((60 + Math.sin(a) * 47) * 100) / 100, i };
});

/**
 * Traditional loader: a lit clay diya with a flickering flame, a slowly turning ring of
 * marigolds and a dotted kolam circle. Calm under reduced motion (static lamp, one line).
 */
export function WeddingLoader({
  label,
  size = 'md',
  className,
}: {
  /** Fixed message; when omitted the loader cycles through gentle wedding phrases. */
  label?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const px = size === 'sm' ? 64 : size === 'lg' ? 128 : 96;
  return (
    <div role="status" aria-live="polite" className={`flex flex-col items-center justify-center gap-3 text-center ${className ?? ''}`}>
      <svg width={px} height={px} viewBox="0 0 120 120" aria-hidden="true" className="overflow-visible">
        <defs>
          <radialGradient id="wl-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFD27A" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#FFD27A" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="wl-flame" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor="#E8590C" />
            <stop offset="55%" stopColor="#FFA41B" />
            <stop offset="100%" stopColor="#FFE8A3" />
          </linearGradient>
          <linearGradient id="wl-clay" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#C2622D" />
            <stop offset="100%" stopColor="#8A3B12" />
          </linearGradient>
        </defs>

        {/* Kolam dots, turning the other way */}
        <g className="wedora-loader-orbit-rev">
          {Array.from({ length: 24 }, (_, i) => {
            const a = (i / 24) * Math.PI * 2;
            return (
              <circle
                key={i}
                cx={Math.round((60 + Math.cos(a) * 56) * 100) / 100}
                cy={Math.round((60 + Math.sin(a) * 56) * 100) / 100}
                r={i % 3 === 0 ? 1.6 : 0.9}
                fill="var(--brand-gold)"
                opacity={0.55}
              />
            );
          })}
        </g>

        {/* Marigold garland ring */}
        <g className="wedora-loader-orbit">
          <circle cx="60" cy="60" r="47" fill="none" stroke="var(--brand-gold)" strokeOpacity="0.35" strokeWidth="0.8" strokeDasharray="2 3" />
          {MARIGOLDS.map(({ x, y, i }) => (
            <g key={i} transform={`translate(${x} ${y})`}>
              {i % 2 === 0 ? (
                <>
                  <circle r="5.2" fill="#F08C00" />
                  <circle r="3.6" fill="#FFB000" />
                  <circle r="1.5" fill="#C45A00" />
                </>
              ) : (
                <ellipse rx="2.4" ry="4.6" fill="#4F8A5B" transform={`rotate(${(i / 8) * 360})`} />
              )}
            </g>
          ))}
        </g>

        {/* Lamp glow */}
        <circle cx="60" cy="58" r="22" fill="url(#wl-glow)" className="wedora-loader-glow" />

        {/* Flame */}
        <g className="wedora-loader-flame">
          <path d="M60 41 C66 50 67 57 64 63 C62.5 66 57.5 66 56 63 C53 57 54 50 60 41 Z" fill="url(#wl-flame)" />
          <path d="M60 52 C62.5 56 62.6 59.5 61.2 62 C60.6 63 59.4 63 58.8 62 C57.4 59.5 57.5 56 60 52 Z" fill="#FFF6D6" />
        </g>
        <rect x="59.2" y="63" width="1.6" height="4" rx="0.8" fill="#5B3A1E" />

        {/* Clay diya */}
        <path d="M34 67 Q60 64 86 67 Q84 84 60 86 Q36 84 34 67 Z" fill="url(#wl-clay)" />
        <path d="M34 67 Q60 64 86 67" fill="none" stroke="var(--brand-gold)" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M80 67 Q90 64 92 60" fill="none" stroke="url(#wl-clay)" strokeWidth="4" strokeLinecap="round" />
        {[42, 51, 60, 69, 78].map((x) => (
          <circle key={x} cx={x} cy={75} r="1.3" fill="var(--brand-gold-light)" opacity="0.9" />
        ))}
        <ellipse cx="60" cy="88.5" rx="16" ry="2" fill="#000" opacity="0.08" />
      </svg>

      {label ? (
        <p className="text-sm text-ink-secondary">{label}</p>
      ) : (
        <p className="grid text-sm text-ink-secondary">
          {PHRASES.map((phrase, i) => (
            <span key={phrase} className="wedora-loader-phrase [grid-area:1/1]" style={{ animationDelay: `${i * 3}s` }}>
              {phrase}
            </span>
          ))}
        </p>
      )}
      <span className="sr-only">Loading</span>
    </div>
  );
}

/** Full-area loader for route transitions and page-level Suspense fallbacks. */
export function PageLoader({ label }: { label?: string }) {
  return (
    <div className="flex min-h-[60vh] w-full items-center justify-center px-6 py-16">
      <WeddingLoader size="lg" label={label} />
    </div>
  );
}
