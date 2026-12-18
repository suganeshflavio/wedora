/**
 * Original inline-SVG Indian wedding motifs (drawn for Wedora — no external artwork).
 * All ornaments are decorative: aria-hidden, pointer-events-none, and coloured with
 * the palette CSS variables so they follow light / dark themes automatically.
 */
import type { CSSProperties } from 'react';

interface OrnamentProps {
  className?: string;
  style?: CSSProperties;
}

const decorative = { 'aria-hidden': true, focusable: false } as const;

/** Layered mandala / rangoli: petal rings, dotted circles and a lotus core. */
export function Mandala({ className = '', style }: OrnamentProps) {
  const ring = (count: number, radius: number, rx: number, ry: number, fill: string, opacity: number) =>
    Array.from({ length: count }, (_, i) => {
      const angle = (360 / count) * i;
      return (
        <ellipse
          key={`${radius}-${i}`}
          cx="100"
          cy={100 - radius}
          rx={rx}
          ry={ry}
          fill={fill}
          opacity={opacity}
          transform={`rotate(${angle} 100 100)`}
        />
      );
    });
  const dots = (count: number, radius: number, r: number, fill: string) =>
    Array.from({ length: count }, (_, i) => {
      const a = ((2 * Math.PI) / count) * i;
      return (
        <circle
          key={`d${radius}-${i}`}
          cx={(100 + radius * Math.sin(a)).toFixed(3)}
          cy={(100 - radius * Math.cos(a)).toFixed(3)}
          r={r}
          fill={fill}
        />
      );
    });

  return (
    <svg viewBox="0 0 200 200" className={`pointer-events-none ${className}`} style={style} {...decorative}>
      <circle cx="100" cy="100" r="96" fill="none" stroke="var(--brand-gold)" strokeWidth="0.8" opacity="0.7" />
      <circle cx="100" cy="100" r="90" fill="none" stroke="var(--brand-gold)" strokeWidth="0.4" strokeDasharray="2 3" />
      {dots(48, 93, 1.1, 'var(--brand-gold)')}
      {ring(24, 72, 6, 15, 'var(--brand-primary)', 0.22)}
      {ring(24, 72, 3, 10, 'var(--brand-gold)', 0.55)}
      <circle cx="100" cy="100" r="56" fill="none" stroke="var(--brand-gold)" strokeWidth="0.7" />
      {dots(32, 52, 1, 'var(--brand-primary)')}
      {ring(16, 38, 7, 14, 'var(--brand-gold)', 0.35)}
      {ring(16, 38, 3.5, 9, 'var(--brand-primary)', 0.45)}
      <circle cx="100" cy="100" r="22" fill="none" stroke="var(--brand-gold)" strokeWidth="0.8" />
      {ring(8, 12, 5, 10, 'var(--brand-primary)', 0.6)}
      <circle cx="100" cy="100" r="5" fill="var(--brand-gold)" />
    </svg>
  );
}

/** Marigold toran: a scalloped garland with hanging marigold strings and mango leaves. */
export function Toran({ className = '', style, flowers = 13 }: OrnamentProps & { flowers?: number }) {
  const width = 600;
  const step = width / (flowers - 1);
  return (
    <svg
      viewBox={`0 0 ${width} 90`}
      preserveAspectRatio="none"
      className={`pointer-events-none ${className}`}
      style={style}
      {...decorative}
    >
      {/* Rope */}
      <path
        d={Array.from({ length: flowers - 1 }, (_, i) => {
          const x0 = i * step;
          const x1 = x0 + step;
          return `${i === 0 ? `M${x0},10` : ''} Q${x0 + step / 2},34 ${x1},10`;
        }).join(' ')}
        fill="none"
        stroke="var(--brand-gold)"
        strokeWidth="1.6"
        opacity="0.8"
      />
      {Array.from({ length: flowers }, (_, i) => {
        const x = i * step;
        const isLeaf = i % 2 === 1;
        return (
          <g key={i}>
            {/* Knot marigold on the rope */}
            <circle cx={x} cy="10" r="7" fill="var(--brand-gold-light)" />
            <circle cx={x} cy="10" r="4.2" fill="var(--brand-gold)" />
            <circle cx={x} cy="10" r="1.6" fill="var(--brand-primary)" />
            {isLeaf ? (
              /* Mango leaf */
              <path
                d={`M${x},18 C${x - 7},34 ${x - 4},50 ${x},58 C${x + 4},50 ${x + 7},34 ${x},18 Z`}
                fill="#2F7D4F"
                opacity="0.85"
              />
            ) : (
              /* Hanging marigold string ending in a bell */
              <g>
                <line x1={x} y1="16" x2={x} y2="62" stroke="var(--brand-gold)" strokeWidth="0.8" />
                {[26, 38, 50].map((cy) => (
                  <g key={cy}>
                    <circle cx={x} cy={cy} r="4.6" fill="var(--brand-gold-light)" />
                    <circle cx={x} cy={cy} r="2.4" fill="var(--brand-gold)" />
                  </g>
                ))}
                <path
                  d={`M${x - 4},62 Q${x},56 ${x + 4},62 L${x + 5},70 L${x - 5},70 Z`}
                  fill="var(--brand-primary)"
                  opacity="0.85"
                />
                <circle cx={x} cy="72" r="1.4" fill="var(--brand-gold)" />
              </g>
            )}
          </g>
        );
      })}
    </svg>
  );
}

/** Paisley (mango / kalka) motif with inner swirl and dot border. */
export function Paisley({ className = '', style }: OrnamentProps) {
  return (
    <svg viewBox="0 0 100 140" className={`pointer-events-none ${className}`} style={style} {...decorative}>
      <path
        d="M52 8 C20 30 8 70 22 104 C34 132 78 134 88 104 C96 80 80 62 60 66 C46 69 44 86 56 90"
        fill="none"
        stroke="var(--brand-gold)"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M50 24 C28 44 22 76 32 100 C40 118 70 120 76 100"
        fill="none"
        stroke="var(--brand-primary)"
        strokeWidth="1.4"
        strokeDasharray="1 4"
        strokeLinecap="round"
      />
      <circle cx="58" cy="82" r="5" fill="var(--brand-primary)" opacity="0.7" />
      <path d="M40 92 q6 -14 18 -10" fill="none" stroke="var(--brand-gold)" strokeWidth="1.2" />
    </svg>
  );
}

/** Diya (oil lamp) with flame. */
export function Diya({ className = '', style }: OrnamentProps) {
  return (
    <svg viewBox="0 0 120 100" className={`pointer-events-none ${className}`} style={style} {...decorative}>
      <defs>
        <radialGradient id="wedora-diya-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="var(--brand-gold-light)" stopOpacity="0.55" />
          <stop offset="100%" stopColor="var(--brand-gold-light)" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="60" cy="34" r="28" fill="url(#wedora-diya-glow)" />
      <path d="M60 14 C68 26 66 38 60 44 C54 38 52 26 60 14 Z" fill="var(--brand-gold-light)" />
      <path d="M60 24 C64 31 63 38 60 41 C57 38 56 31 60 24 Z" fill="var(--brand-primary)" opacity="0.8" />
      <path d="M14 52 Q60 50 106 52 Q96 82 60 84 Q24 82 14 52 Z" fill="var(--brand-primary)" />
      <path d="M22 56 Q60 55 98 56" stroke="var(--brand-gold-light)" strokeWidth="1.6" fill="none" />
      {[34, 48, 60, 72, 86].map((x) => (
        <circle key={x} cx={x} cy="68" r="2.2" fill="var(--brand-gold-light)" />
      ))}
      <path d="M44 84 L76 84 L70 92 L50 92 Z" fill="var(--brand-gold)" />
    </svg>
  );
}

/** Kalash (sacred pot) with coconut and mango leaves. */
export function Kalash({ className = '', style }: OrnamentProps) {
  return (
    <svg viewBox="0 0 120 150" className={`pointer-events-none ${className}`} style={style} {...decorative}>
      {[-50, -25, 0, 25, 50].map((angle) => (
        <path
          key={angle}
          d="M60 44 C52 30 54 14 60 6 C66 14 68 30 60 44 Z"
          fill="#2F7D4F"
          opacity="0.85"
          transform={`rotate(${angle} 60 44)`}
        />
      ))}
      <ellipse cx="60" cy="40" rx="13" ry="15" fill="#8A5A2B" />
      <path d="M50 30 q10 -6 20 0" stroke="#5E3B1A" strokeWidth="1.2" fill="none" />
      <rect x="40" y="52" width="40" height="8" rx="3" fill="var(--brand-gold)" />
      <path d="M44 60 C14 72 14 126 60 132 C106 126 106 72 76 60 Z" fill="var(--brand-gold)" />
      <path d="M30 92 Q60 102 90 92" stroke="var(--brand-primary)" strokeWidth="4" fill="none" />
      <path d="M28 104 Q60 114 92 104" stroke="var(--brand-gold-light)" strokeWidth="1.4" fill="none" />
      <circle cx="60" cy="80" r="7" fill="var(--brand-primary)" />
      <circle cx="60" cy="80" r="3" fill="var(--brand-gold-light)" />
      <rect x="44" y="132" width="32" height="6" rx="2" fill="var(--brand-primary)" />
    </svg>
  );
}

/** Thin gold divider with a lotus centrepiece. */
export function OrnamentDivider({ className = '', style }: OrnamentProps) {
  return (
    <svg viewBox="0 0 320 24" className={`pointer-events-none ${className}`} style={style} {...decorative}>
      <line x1="0" y1="12" x2="130" y2="12" stroke="var(--brand-gold)" strokeWidth="0.9" />
      <line x1="190" y1="12" x2="320" y2="12" stroke="var(--brand-gold)" strokeWidth="0.9" />
      <circle cx="124" cy="12" r="1.8" fill="var(--brand-gold)" />
      <circle cx="196" cy="12" r="1.8" fill="var(--brand-gold)" />
      {[-60, -30, 0, 30, 60].map((angle) => (
        <path
          key={angle}
          d="M160 18 C154 12 155 5 160 1 C165 5 166 12 160 18 Z"
          fill={angle === 0 ? 'var(--brand-primary)' : 'var(--brand-gold)'}
          opacity={angle === 0 ? 0.9 : 0.7}
          transform={`rotate(${angle} 160 18)`}
        />
      ))}
    </svg>
  );
}

/** Corner flourish (rotate via className for the other corners). */
export function CornerFlourish({ className = '', style }: OrnamentProps) {
  return (
    <svg viewBox="0 0 80 80" className={`pointer-events-none ${className}`} style={style} {...decorative}>
      <path d="M4 76 L4 20 Q4 4 20 4 L76 4" fill="none" stroke="var(--brand-gold)" strokeWidth="1.4" />
      <path d="M12 76 L12 26 Q12 12 26 12 L76 12" fill="none" stroke="var(--brand-gold)" strokeWidth="0.6" strokeDasharray="2 3" />
      <circle cx="20" cy="20" r="5" fill="var(--brand-primary)" opacity="0.8" />
      <circle cx="20" cy="20" r="2" fill="var(--brand-gold-light)" />
      <path d="M30 20 C38 14 46 16 50 20 C46 24 38 26 30 20 Z" fill="var(--brand-gold)" opacity="0.7" />
      <path d="M20 30 C14 38 16 46 20 50 C24 46 26 38 20 30 Z" fill="var(--brand-gold)" opacity="0.7" />
    </svg>
  );
}
