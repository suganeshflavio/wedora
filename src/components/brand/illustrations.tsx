/**
 * Original flat-colour Indian wedding illustrations, drawn for Wedora (no external artwork).
 * Decorative only: aria-hidden and pointer-events-none. Jewellery and fabrics use the palette
 * CSS variables so they follow the light / dark theme.
 */
import type { CSSProperties, ReactNode } from 'react';

interface ArtProps {
  className?: string;
  style?: CSSProperties;
}

const decorative = { 'aria-hidden': true, focusable: false } as const;

const SKIN = '#E7B08A';
const SKIN_SHADE = '#CF916C';
const HAIR = '#2B1416';
const MEHENDI = '#8B2E16';
/** Fixed deep maroon for fabric, so outfits keep their colour in dark mode. */
const MAROON = '#7F1D1D';

function Svg({ viewBox, className = '', style, children }: ArtProps & { viewBox: string; children: ReactNode }) {
  return (
    <svg viewBox={viewBox} className={`pointer-events-none ${className}`} style={style} {...decorative}>
      {children}
    </svg>
  );
}

/** Bride figure in a 240 x 300 box: veil, maang tikka, nath, jhumkas, rani haar and pallu. */
function BrideFigure({ veilClass = '' }: { veilClass?: string }) {
  const butis = [
    [78, 150],
    [74, 190],
    [164, 150],
    [168, 190],
    [96, 66],
    [144, 66],
  ];
  return (
    <g>
      {/* hair mass behind the face */}
      <ellipse cx="120" cy="114" rx="40" ry="46" fill={HAIR} />
      {/* blouse and shoulders */}
      <path d="M54,300 C56,228 82,190 120,186 C158,190 184,228 186,300 Z" fill={MAROON} />
      {/* neck */}
      <path d="M107,138 L107,168 Q120,176 133,168 L133,138 Z" fill={SKIN_SHADE} />
      {/* choker + rani haar */}
      <path d="M104,170 Q120,182 136,170" fill="none" stroke="var(--brand-gold)" strokeWidth="4" strokeLinecap="round" />
      <path d="M94,180 Q120,222 146,180" fill="none" stroke="var(--brand-gold)" strokeWidth="3" strokeDasharray="1 4" strokeLinecap="round" />
      <path d="M98,182 Q120,212 142,182" fill="none" stroke="var(--brand-gold-light)" strokeWidth="2.2" />
      <circle cx="120" cy="207" r="6.5" fill="var(--brand-gold)" />
      <circle cx="120" cy="207" r="2.8" fill="var(--brand-primary)" />
      <path d="M116,213 L120,222 L124,213 Z" fill="var(--brand-gold)" />
      {/* pallu over the left shoulder */}
      <path d="M150,192 C172,204 186,244 192,300 L152,300 C148,262 134,228 112,202 Z" fill="var(--brand-primary)" />
      <path d="M150,192 C172,204 186,244 192,300" fill="none" stroke="var(--brand-gold)" strokeWidth="3" />
      <path d="M156,300 C152,264 138,230 116,206" fill="none" stroke="var(--brand-gold)" strokeWidth="1.4" strokeDasharray="2 3" />
      {/* face */}
      <ellipse cx="120" cy="116" rx="30" ry="36" fill={SKIN} />
      <circle cx="104" cy="127" r="5" fill="var(--brand-primary)" opacity="0.14" />
      <circle cx="136" cy="127" r="5" fill="var(--brand-primary)" opacity="0.14" />
      {/* hair parting */}
      <path d="M90,110 C89,82 108,74 120,79 C132,74 151,82 150,110 C146,93 134,86 120,88 C106,86 94,93 90,110 Z" fill={HAIR} />
      <path d="M120,79 L120,88" stroke="var(--brand-primary)" strokeWidth="2.2" strokeLinecap="round" />
      {/* maang tikka */}
      <path d="M120,78 L120,92" stroke="var(--brand-gold)" strokeWidth="1.2" />
      <circle cx="120" cy="95" r="4.2" fill="var(--brand-gold)" />
      <circle cx="120" cy="95" r="1.7" fill="var(--brand-primary)" />
      <path d="M118,99 L120,103 L122,99 Z" fill="var(--brand-gold)" />
      {/* brows, downcast eyes, lashes */}
      <path d="M100,106 q7,-4 14,0" fill="none" stroke={HAIR} strokeWidth="1.7" strokeLinecap="round" />
      <path d="M126,106 q7,-4 14,0" fill="none" stroke={HAIR} strokeWidth="1.7" strokeLinecap="round" />
      <path d="M101,114 q6,4.5 12,0" fill="none" stroke={HAIR} strokeWidth="2" strokeLinecap="round" />
      <path d="M127,114 q6,4.5 12,0" fill="none" stroke={HAIR} strokeWidth="2" strokeLinecap="round" />
      <path d="M103,116.5 l-1.5,2.5 M107,118 l0,2.8 M111,116.5 l1.5,2.5" stroke={HAIR} strokeWidth="1" strokeLinecap="round" />
      <path d="M129,116.5 l-1.5,2.5 M133,118 l0,2.8 M137,116.5 l1.5,2.5" stroke={HAIR} strokeWidth="1" strokeLinecap="round" />
      <circle cx="120" cy="108" r="1.6" fill="var(--brand-primary)" />
      {/* nose and nath */}
      <path d="M120,114 q-3,9 0,12" fill="none" stroke={SKIN_SHADE} strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="126" cy="125" r="7.5" fill="none" stroke="var(--brand-gold)" strokeWidth="1.6" />
      <circle cx="126" cy="132.5" r="1.5" fill="var(--brand-primary)" />
      <path d="M133,122 Q145,112 150,106" fill="none" stroke="var(--brand-gold)" strokeWidth="0.8" strokeDasharray="1 1.6" />
      {/* lips */}
      <path d="M112,136 q8,5 16,0 q-8,-3 -16,0 Z" fill="var(--brand-primary)" />
      {/* jhumkas */}
      {[89, 151].map((x) => (
        <g key={x}>
          <circle cx={x} cy="120" r="2.4" fill="var(--brand-gold)" />
          <path d={`M${x - 5},132 Q${x},121 ${x + 5},132 Z`} fill="var(--brand-gold)" />
          <circle cx={x - 3.5} cy="134.5" r="1.2" fill="var(--brand-gold-light)" />
          <circle cx={x} cy="135.5" r="1.2" fill="var(--brand-gold-light)" />
          <circle cx={x + 3.5} cy="134.5" r="1.2" fill="var(--brand-gold-light)" />
        </g>
      ))}
      {/* veil framing the face */}
      <g className={veilClass}>
        <path
          d="M70,98 C73,66 96,50 120,50 C144,50 167,66 170,98 C176,142 174,184 190,232 L172,236 C160,192 160,142 156,106 C150,82 136,70 120,70 C104,70 90,82 84,106 C80,142 80,192 68,236 L50,232 C66,184 64,142 70,98 Z"
          fill="var(--brand-primary)"
          opacity="0.94"
        />
        <path
          d="M70,98 C73,66 96,50 120,50 C144,50 167,66 170,98 C176,142 174,184 190,232 M84,106 C90,82 104,70 120,70 C136,70 150,82 156,106"
          fill="none"
          stroke="var(--brand-gold)"
          strokeWidth="2.2"
          strokeDasharray="1 3.2"
          strokeLinecap="round"
        />
        <path d="M68,236 C80,192 80,142 84,106" fill="none" stroke="var(--brand-gold)" strokeWidth="2.2" strokeDasharray="1 3.2" strokeLinecap="round" />
        {butis.map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="1.8" fill="var(--brand-gold-light)" />
        ))}
      </g>
    </g>
  );
}

/** Groom figure in a 240 x 300 box: safa with kalgi, sehra strands, sherwani and marigold mala. */
function GroomFigure() {
  const mala = Array.from({ length: 15 }, (_, i) => {
    const t = i / 14;
    // U-shaped garland from one shoulder, down the chest, back to the other shoulder
    const x = 92 + 56 * t;
    const y = 188 + 74 * Math.sin(Math.PI * t);
    return { x: x.toFixed(1), y: y.toFixed(1), red: i % 3 === 1 };
  });
  return (
    <g>
      {/* sherwani */}
      <path d="M54,300 C56,228 82,192 120,188 C158,192 184,228 186,300 Z" fill="#F3E2BD" />
      <path d="M120,192 L120,300" stroke="var(--brand-gold)" strokeWidth="1.4" />
      {[214, 234, 254, 274].map((y) => (
        <circle key={y} cx="120" cy={y} r="2.6" fill="var(--brand-gold)" />
      ))}
      <path d="M70,250 Q84,262 96,252 M144,252 Q156,262 170,250" fill="none" stroke="var(--brand-gold)" strokeWidth="1.2" strokeDasharray="2 3" />
      {/* neck + collar */}
      <path d="M108,142 L108,176 L132,176 L132,142 Z" fill={SKIN_SHADE} />
      <path d="M104,176 L136,176 L134,192 Q120,198 106,192 Z" fill="var(--brand-gold)" />
      {/* marigold mala */}
      {mala.map((m) => (
        <g key={`${m.x}-${m.y}`}>
          <circle cx={m.x} cy={m.y} r="5.4" fill={m.red ? 'var(--brand-primary)' : 'var(--brand-gold-light)'} />
          <circle cx={m.x} cy={m.y} r="2.2" fill="var(--brand-gold)" />
        </g>
      ))}
      {/* ears + face */}
      <ellipse cx="91" cy="124" rx="4.5" ry="7" fill={SKIN_SHADE} />
      <ellipse cx="149" cy="124" rx="4.5" ry="7" fill={SKIN_SHADE} />
      <ellipse cx="120" cy="122" rx="29" ry="34" fill={SKIN} />
      {/* brows, eyes, nose */}
      <path d="M101,111 q7,-3.5 14,0 M125,111 q7,-3.5 14,0" fill="none" stroke={HAIR} strokeWidth="2.2" strokeLinecap="round" />
      <ellipse cx="108" cy="118" rx="2.4" ry="2.8" fill={HAIR} />
      <ellipse cx="132" cy="118" rx="2.4" ry="2.8" fill={HAIR} />
      <path d="M120,118 q-3,9 0,12" fill="none" stroke={SKIN_SHADE} strokeWidth="1.4" strokeLinecap="round" />
      {/* moustache + smile */}
      <path d="M107,136 q6.5,-4.5 13,-0.5 q6.5,-4 13,0.5 q-6.5,4.5 -13,1.5 q-6.5,3 -13,-1.5 Z" fill={HAIR} />
      <path d="M112,144 q8,5 16,0" fill="none" stroke="#9C4A3C" strokeWidth="1.8" strokeLinecap="round" />
      {/* sideburns */}
      <path d="M92,108 L95,124 L98,108 Z M142,108 L145,124 L148,108 Z" fill={HAIR} />
      {/* safa (turban) with pleats and tail */}
      <path d="M84,110 C78,72 98,54 120,54 C142,54 162,72 156,110 C140,98 100,98 84,110 Z" fill="var(--brand-gold-light)" />
      <path d="M88,98 C104,84 136,82 154,96 M86,86 C106,70 138,70 156,84 M96,70 C110,60 132,60 146,70" fill="none" stroke="var(--brand-gold-deep)" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M84,110 C100,100 140,100 156,110" fill="none" stroke="var(--brand-primary)" strokeWidth="3" strokeLinecap="round" />
      <path d="M156,92 C172,104 176,132 168,160 C162,136 160,116 152,104 Z" fill="var(--brand-gold)" />
      {/* kalgi brooch + plume */}
      <path d="M124,80 C130,62 142,50 156,42 C148,56 140,68 128,82 Z" fill="#FFF6E6" stroke="var(--brand-gold)" strokeWidth="0.8" />
      <circle cx="122" cy="84" r="5.5" fill="var(--brand-gold)" />
      <circle cx="122" cy="84" r="2.4" fill="var(--brand-primary)" />
      {/* sehra strands at the sides */}
      {[90, 95, 145, 150].map((x) => (
        <g key={x}>
          <line x1={x} y1="106" x2={x} y2="146" stroke="var(--brand-gold-light)" strokeWidth="0.8" />
          {[112, 120, 128, 136, 144].map((y) => (
            <circle key={y} cx={x} cy={y} r="1.5" fill="#FFF6E6" />
          ))}
        </g>
      ))}
    </g>
  );
}

export function Bride({ className, style, animated = false }: ArtProps & { animated?: boolean }) {
  return (
    <Svg viewBox="0 0 240 300" className={className} style={style}>
      <BrideFigure veilClass={animated ? 'wedora-veil-sway' : ''} />
    </Svg>
  );
}

export function Groom({ className, style }: ArtProps) {
  return (
    <Svg viewBox="0 0 240 300" className={className} style={style}>
      <GroomFigure />
    </Svg>
  );
}

/** Bride and groom side by side, joined by a varmala, with a heart above. */
export function WeddingCouple({ className, style, animated = false }: ArtProps & { animated?: boolean }) {
  return (
    <Svg viewBox="0 0 420 320" className={className} style={style}>
      <g transform="translate(10 20)">
        <GroomFigure />
      </g>
      <g transform="translate(170 20)">
        <BrideFigure veilClass={animated ? 'wedora-veil-sway' : ''} />
      </g>
      {/* varmala swag between them */}
      <path d="M176,250 Q210,290 244,250" fill="none" stroke="var(--brand-gold)" strokeWidth="1.2" />
      {Array.from({ length: 9 }, (_, i) => {
        const t = i / 8;
        const x = 176 + 68 * t;
        const y = 250 + 40 * Math.sin(Math.PI * t) * 0.9;
        return <circle key={i} cx={x.toFixed(1)} cy={y.toFixed(1)} r="4.6" fill={i % 2 ? 'var(--brand-primary)' : 'var(--brand-gold-light)'} />;
      })}
      <g className={animated ? 'wedora-heartbeat' : ''} style={{ transformOrigin: '210px 34px' }}>
        <path
          d="M210,48 C196,38 188,30 188,21 C188,14 193,9 199.5,9 C204,9 207.5,11.5 210,15 C212.5,11.5 216,9 220.5,9 C227,9 232,14 232,21 C232,30 224,38 210,48 Z"
          fill="var(--brand-primary)"
        />
      </g>
    </Svg>
  );
}

/** Raised hand with mehendi: palm mandala, fingertip caps, finger bands and bangles. */
export function MehendiHand({ className, style }: ArtProps) {
  const fingers = [
    { x: 32, y: 32, w: 14 },
    { x: 48, y: 18, w: 14 },
    { x: 64, y: 26, w: 14 },
    { x: 80, y: 46, w: 12 },
  ];
  return (
    <Svg viewBox="0 0 120 210" className={className} style={style}>
      <rect x="18" y="100" width="15" height="58" rx="7.5" fill={SKIN} transform="rotate(-34 26 156)" />
      {fingers.map((f) => (
        <rect key={f.x} x={f.x} y={f.y} width={f.w} height={110 - f.y} rx={f.w / 2} fill={SKIN} />
      ))}
      <path d="M30,196 L30,112 Q30,96 42,94 L82,94 Q93,97 93,112 L93,196 Z" fill={SKIN} />
      {/* fingertip caps and bands */}
      {fingers.map((f) => (
        <g key={`m${f.x}`}>
          <path d={`M${f.x},${f.y + f.w / 2} a${f.w / 2},${f.w / 2} 0 0 1 ${f.w},0 L${f.x + f.w},${f.y + 14} L${f.x},${f.y + 14} Z`} fill={MEHENDI} />
          <line x1={f.x + 2} y1={f.y + 26} x2={f.x + f.w - 2} y2={f.y + 26} stroke={MEHENDI} strokeWidth="1.4" />
          <line x1={f.x + 2} y1={f.y + 30} x2={f.x + f.w - 2} y2={f.y + 30} stroke={MEHENDI} strokeWidth="0.8" strokeDasharray="1 1.5" />
          <circle cx={f.x + f.w / 2} cy={f.y + 40} r="2" fill="none" stroke={MEHENDI} strokeWidth="1" />
        </g>
      ))}
      <g transform="rotate(-34 26 156)">
        <path d="M18,107.5 a7.5,7.5 0 0 1 15,0 L33,118 L18,118 Z" fill={MEHENDI} />
        <line x1="20" y1="130" x2="31" y2="130" stroke={MEHENDI} strokeWidth="1.4" />
      </g>
      {/* palm mandala */}
      <circle cx="61" cy="142" r="17" fill="none" stroke={MEHENDI} strokeWidth="1.4" />
      <circle cx="61" cy="142" r="12" fill="none" stroke={MEHENDI} strokeWidth="0.8" strokeDasharray="1.2 1.8" />
      {Array.from({ length: 10 }, (_, i) => (
        <ellipse key={i} cx="61" cy="132" rx="2.2" ry="5" fill={MEHENDI} opacity="0.85" transform={`rotate(${i * 36} 61 142)`} />
      ))}
      <circle cx="61" cy="142" r="3" fill={MEHENDI} />
      <path d="M38,118 Q61,108 86,118" fill="none" stroke={MEHENDI} strokeWidth="1" strokeDasharray="2 2" />
      <path d="M38,170 Q61,180 86,170" fill="none" stroke={MEHENDI} strokeWidth="1.2" />
      {/* bangles */}
      {[180, 186, 192].map((y, i) => (
        <rect key={y} x="27" y={y} width="69" height="5" rx="2.5" fill={i === 1 ? 'var(--brand-primary)' : 'var(--brand-gold)'} />
      ))}
    </Svg>
  );
}

/** Wedding mandap: four pillars, domed canopy, drapes, marigold strings and a kalash finial. */
export function Mandap({ className, style }: ArtProps) {
  return (
    <Svg viewBox="0 0 300 250" className={className} style={style}>
      <rect x="30" y="222" width="240" height="14" rx="3" fill="var(--brand-gold)" />
      <rect x="44" y="214" width="212" height="10" rx="2" fill="var(--brand-gold-light)" />
      {[56, 108, 184, 236].map((x) => (
        <g key={x}>
          <rect x={x} y="92" width="10" height="124" rx="2" fill="var(--brand-gold-deep)" />
          <rect x={x - 3} y="206" width="16" height="8" rx="2" fill="var(--brand-gold)" />
          <rect x={x - 3} y="88" width="16" height="7" rx="2" fill="var(--brand-gold)" />
        </g>
      ))}
      {/* canopy */}
      <path d="M40,92 C60,40 110,20 150,20 C190,20 240,40 260,92 Z" fill="var(--brand-primary)" />
      <path d="M40,92 C60,40 110,20 150,20 C190,20 240,40 260,92" fill="none" stroke="var(--brand-gold)" strokeWidth="3" />
      <path d="M70,92 C86,58 118,40 150,40 C182,40 214,58 230,92" fill="none" stroke="var(--brand-gold-light)" strokeWidth="1.4" strokeDasharray="2 4" />
      <rect x="34" y="88" width="232" height="8" rx="3" fill="var(--brand-gold)" />
      {/* kalash finial */}
      <path d="M140,20 Q138,8 150,4 Q162,8 160,20 Z" fill="var(--brand-gold)" />
      <circle cx="150" cy="2" r="3" fill="var(--brand-primary)" />
      {/* drapes */}
      <path d="M44,96 Q60,150 52,214 L60,214 Q72,150 66,96 Z" fill={MAROON} opacity="0.85" />
      <path d="M256,96 Q240,150 248,214 L240,214 Q228,150 234,96 Z" fill={MAROON} opacity="0.85" />
      <path d="M66,100 Q150,136 234,100" fill="none" stroke="var(--brand-gold)" strokeWidth="1.2" />
      {/* marigold strings */}
      {[84, 120, 150, 180, 216].map((x, i) => (
        <g key={x}>
          <line x1={x} y1="98" x2={x} y2={124 + (i % 2) * 14} stroke="var(--brand-gold)" strokeWidth="0.8" />
          {[106, 116, 126 + (i % 2) * 10].map((y) => (
            <circle key={y} cx={x} cy={y} r="3.6" fill={y > 120 ? 'var(--brand-primary)' : 'var(--brand-gold-light)'} />
          ))}
        </g>
      ))}
      {/* sacred fire */}
      <path d="M136,214 L164,214 L158,200 L142,200 Z" fill="var(--brand-gold-deep)" />
      <path d="M150,200 C140,190 146,178 150,170 C154,178 160,190 150,200 Z" fill="var(--brand-gold-light)" className="wedora-flicker" style={{ transformOrigin: '150px 200px' }} />
    </Svg>
  );
}

/** Wedding doli (palanquin) with drapes and poles. */
export function Doli({ className, style }: ArtProps) {
  return (
    <Svg viewBox="0 0 260 170" className={className} style={style}>
      <rect x="4" y="70" width="252" height="7" rx="3.5" fill="var(--brand-gold-deep)" />
      <path d="M70,60 C80,24 180,24 190,60 Z" fill="var(--brand-primary)" />
      <path d="M126,26 Q130,10 134,26 Z" fill="var(--brand-gold)" />
      <rect x="66" y="58" width="128" height="8" rx="3" fill="var(--brand-gold)" />
      <rect x="74" y="66" width="112" height="70" rx="6" fill={MAROON} />
      <path d="M86,70 Q100,104 92,136 L104,136 Q112,104 98,70 Z M174,70 Q160,104 168,136 L156,136 Q148,104 162,70 Z" fill="var(--brand-primary)" />
      <rect x="66" y="134" width="128" height="9" rx="3" fill="var(--brand-gold)" />
      {[90, 110, 130, 150, 170].map((x) => (
        <circle key={x} cx={x} cy="152" r="3.4" fill="var(--brand-gold-light)" />
      ))}
    </Svg>
  );
}

// ---- Small motifs used by the ambient particles ------------------------------------------------

export function HeartMotif({ className, style }: ArtProps) {
  return (
    <Svg viewBox="0 0 24 22" className={className} style={style}>
      <path d="M12,21 C5,16 1,12 1,7 C1,3.5 3.7,1 7,1 C9.2,1 11,2.2 12,4 C13,2.2 14.8,1 17,1 C20.3,1 23,3.5 23,7 C23,12 19,16 12,21 Z" fill="currentColor" />
    </Svg>
  );
}

export function PetalMotif({ className, style }: ArtProps) {
  return (
    <Svg viewBox="0 0 20 28" className={className} style={style}>
      <path d="M10,1 C17,7 19,17 10,27 C1,17 3,7 10,1 Z" fill="currentColor" />
      <path d="M10,5 L10,23" stroke="#fff" strokeOpacity="0.35" strokeWidth="1" />
    </Svg>
  );
}

export function MarigoldMotif({ className, style }: ArtProps) {
  return (
    <Svg viewBox="0 0 24 24" className={className} style={style}>
      {Array.from({ length: 10 }, (_, i) => (
        <ellipse key={i} cx="12" cy="5.5" rx="3.2" ry="5" fill="var(--brand-gold-light)" transform={`rotate(${i * 36} 12 12)`} />
      ))}
      <circle cx="12" cy="12" r="5" fill="var(--brand-gold)" />
      <circle cx="12" cy="12" r="2" fill="var(--brand-primary)" opacity="0.7" />
    </Svg>
  );
}

export function EnvelopeMotif({ className, style }: ArtProps) {
  return (
    <Svg viewBox="0 0 30 22" className={className} style={style}>
      <rect x="1" y="1" width="28" height="20" rx="2.5" fill="var(--brand-primary)" />
      <path d="M1.5,2 L15,12 L28.5,2" fill="none" stroke="var(--brand-gold-light)" strokeWidth="1.6" />
      <circle cx="15" cy="12" r="3.2" fill="var(--brand-gold)" />
      <path d="M13.6,12 h2.8 M15,10.6 v2.8" stroke="var(--brand-primary)" strokeWidth="0.9" />
    </Svg>
  );
}

export function GiftMotif({ className, style }: ArtProps) {
  return (
    <Svg viewBox="0 0 26 26" className={className} style={style}>
      <rect x="2" y="10" width="22" height="15" rx="2" fill="var(--brand-primary)" />
      <rect x="1" y="7" width="24" height="5" rx="1.5" fill={MAROON} />
      <rect x="11.5" y="7" width="3" height="18" fill="var(--brand-gold-light)" />
      <path d="M13,7 C9,1 4,3 7,7 Z M13,7 C17,1 22,3 19,7 Z" fill="var(--brand-gold)" />
    </Svg>
  );
}

export function CoinMotif({ className, style }: ArtProps) {
  return (
    <Svg viewBox="0 0 22 22" className={className} style={style}>
      <circle cx="11" cy="11" r="10" fill="var(--brand-gold)" />
      <circle cx="11" cy="11" r="7.4" fill="none" stroke="var(--brand-gold-light)" strokeWidth="1.2" />
      <text x="11" y="15" textAnchor="middle" fontSize="10" fontWeight="700" fill="var(--brand-gold-deep)">
        ₹
      </text>
    </Svg>
  );
}

export function SparkleMotif({ className, style }: ArtProps) {
  return (
    <Svg viewBox="0 0 24 24" className={className} style={style}>
      <path d="M12,0 C13,8 16,11 24,12 C16,13 13,16 12,24 C11,16 8,13 0,12 C8,11 11,8 12,0 Z" fill="currentColor" />
    </Svg>
  );
}

export function DiyaMotif({ className, style }: ArtProps) {
  return (
    <Svg viewBox="0 0 30 26" className={className} style={style}>
      <circle cx="15" cy="9" r="8" fill="var(--brand-gold-light)" opacity="0.35" />
      <path d="M15,13 C11,9 13,4 15,1 C17,4 19,9 15,13 Z" fill="var(--brand-gold-light)" />
      <path d="M15,12 C13.5,10.5 14,8 15,6.5 C16,8 16.5,10.5 15,12 Z" fill="#fff" opacity="0.8" />
      <path d="M2,15 L28,15 C26,22 21,25 15,25 C9,25 4,22 2,15 Z" fill="var(--brand-gold-deep)" />
      <path d="M5,17 L25,17" stroke="var(--brand-primary)" strokeWidth="1.2" strokeDasharray="1.5 2" />
    </Svg>
  );
}

/** Server and browser can disagree on the last float digits of trig results: round to avoid hydration mismatches. */
const round2 = (n: number) => Math.round(n * 100) / 100;

// ---- Photography & Films ------------------------------------------------------------------------

/** Wedding camera with a gold strap, a marigold on the strap and a flash that pops now and then. */
export function WeddingCamera({ className, style, animated = false }: ArtProps & { animated?: boolean }) {
  return (
    <Svg viewBox="0 0 240 190" className={className} style={style}>
      <path d="M20,70 C10,20 230,20 220,70" fill="none" stroke="var(--brand-gold)" strokeWidth="4" strokeLinecap="round" />
      <circle cx="56" cy="34" r="7" fill="var(--brand-gold-light)" />
      <circle cx="56" cy="34" r="3" fill="var(--brand-primary)" />
      <rect x="86" y="46" width="60" height="24" rx="6" fill={MAROON} />
      <rect x="164" y="40" width="34" height="18" rx="4" fill="var(--brand-gold-deep)" />
      <rect x="168" y="43" width="26" height="12" rx="2" fill="#FFF7E0" className={animated ? 'wedora-flash' : undefined} />
      <rect x="20" y="62" width="200" height="112" rx="16" fill={MAROON} />
      <rect x="20" y="86" width="200" height="66" fill="var(--brand-primary)" opacity="0.9" />
      <path d="M20,86 L220,86 M20,152 L220,152" stroke="var(--brand-gold)" strokeWidth="2" strokeDasharray="3 5" />
      <circle cx="120" cy="118" r="46" fill="var(--brand-gold)" />
      <circle cx="120" cy="118" r="38" fill="#2A1214" />
      <circle cx="120" cy="118" r="26" fill="#3B2A4A" />
      <circle cx="120" cy="118" r="14" fill="#130A10" />
      <circle cx="108" cy="106" r="6" fill="#fff" opacity="0.55" />
      <circle cx="130" cy="126" r="3" fill="#fff" opacity="0.3" />
      <circle cx="194" cy="76" r="6" fill="var(--brand-gold-light)" />
    </Svg>
  );
}

/** Film reel with a strip of frames unspooling. */
export function FilmReel({ className, style, animated = false }: ArtProps & { animated?: boolean }) {
  return (
    <Svg viewBox="0 0 220 160" className={className} style={style}>
      <path d="M86,118 C120,150 170,140 214,104 L206,90 C166,122 124,130 96,104 Z" fill="#2A1214" />
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x={112 + i * 24} y={112 - i * 7} width="16" height="11" rx="2" fill="var(--brand-gold-light)" opacity="0.8" transform={`rotate(${-18 - i * 4} ${120 + i * 24} ${118 - i * 7})`} />
      ))}
      <g className={animated ? 'wedora-spin-slow' : undefined} style={{ transformOrigin: '76px 76px' }}>
        <circle cx="76" cy="76" r="66" fill="var(--brand-gold)" />
        <circle cx="76" cy="76" r="58" fill="var(--brand-gold-deep)" />
        {[0, 60, 120, 180, 240, 300].map((a) => (
          <circle key={a} cx={round2(76 + 34 * Math.cos((a * Math.PI) / 180))} cy={round2(76 + 34 * Math.sin((a * Math.PI) / 180))} r="13" fill={MAROON} />
        ))}
        <circle cx="76" cy="76" r="10" fill="var(--brand-gold-light)" />
        <circle cx="76" cy="76" r="4" fill={MAROON} />
      </g>
    </Svg>
  );
}

export function CameraMotif({ className, style }: ArtProps) {
  return (
    <Svg viewBox="0 0 26 22" className={className} style={style}>
      <rect x="8" y="2" width="10" height="5" rx="1.5" fill="currentColor" opacity="0.8" />
      <rect x="1" y="5" width="24" height="16" rx="3" fill="currentColor" />
      <circle cx="13" cy="13" r="5.5" fill="var(--brand-gold-light)" />
      <circle cx="13" cy="13" r="3" fill="#2A1214" />
    </Svg>
  );
}

export function ClapperMotif({ className, style }: ArtProps) {
  return (
    <Svg viewBox="0 0 26 24" className={className} style={style}>
      <path d="M2,6 L22,1 L23.4,5.6 L3.4,10.6 Z" fill="#2A1214" />
      <path d="M6,5 L9,9 M11,3.8 L14,7.8 M16,2.6 L19,6.6" stroke="var(--brand-gold-light)" strokeWidth="1.6" />
      <rect x="2" y="10" width="22" height="13" rx="1.5" fill="currentColor" />
      <path d="M5,15 L21,15 M5,19 L15,19" stroke="var(--brand-gold-light)" strokeWidth="1.2" />
    </Svg>
  );
}

export function FilmMotif({ className, style }: ArtProps) {
  return (
    <Svg viewBox="0 0 24 24" className={className} style={style}>
      <rect x="3" y="1" width="18" height="22" rx="2" fill="currentColor" />
      {[3, 8, 13, 18].map((y) => (
        <g key={y}>
          <rect x="4.5" y={y} width="2" height="2.5" rx="0.5" fill="var(--brand-gold-light)" />
          <rect x="17.5" y={y} width="2" height="2.5" rx="0.5" fill="var(--brand-gold-light)" />
        </g>
      ))}
      <rect x="8" y="4" width="8" height="7" rx="1" fill="var(--brand-gold-light)" opacity="0.7" />
      <rect x="8" y="13" width="8" height="7" rx="1" fill="var(--brand-gold-light)" opacity="0.7" />
    </Svg>
  );
}

// ---- Makeup Artists -----------------------------------------------------------------------------

/** Vanity mirror with bulbs, a bride's silhouette in the glass, brushes and a lipstick. */
export function VanityMirror({ className, style, animated = false }: ArtProps & { animated?: boolean }) {
  const bulbs = Array.from({ length: 9 }, (_, i) => {
    const a = Math.PI + (i / 8) * Math.PI;
    return { x: round2(110 + 84 * Math.cos(a)), y: round2(104 + 84 * Math.sin(a)) };
  });
  return (
    <Svg viewBox="0 0 220 230" className={className} style={style}>
      <path d="M26,104 A84,84 0 0 1 194,104 L194,180 L26,180 Z" fill="var(--brand-gold)" />
      <path d="M38,104 A72,72 0 0 1 182,104 L182,170 L38,170 Z" fill="#F6E7EA" />
      {/* bride reflection */}
      <g opacity="0.85">
        <path d="M110,64 C92,64 84,80 86,98 C88,112 98,120 110,120 C122,120 132,112 134,98 C136,80 128,64 110,64 Z" fill={SKIN} />
        <path d="M80,104 C78,70 96,54 110,54 C126,54 142,70 140,104 C134,82 124,72 110,72 C96,72 86,82 80,104 Z" fill={HAIR} />
        <path d="M70,170 C70,120 84,104 110,104 C136,104 150,120 150,170 Z" fill="var(--brand-primary)" opacity="0.4" />
        <path d="M84,96 C60,120 64,160 70,170 L84,170 C80,150 80,120 92,100 Z M136,96 C160,120 156,160 150,170 L136,170 C140,150 140,120 128,100 Z" fill={MAROON} opacity="0.75" />
        <circle cx="110" cy="80" r="2.6" fill="var(--brand-primary)" />
        <path d="M100,100 Q110,106 120,100" stroke="var(--brand-primary)" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      </g>
      {bulbs.map((b, i) => (
        <circle key={i} cx={b.x} cy={b.y} r="6" fill="#FFF7E0" className={animated ? 'wedora-twinkle-bulb' : undefined} style={animated ? { animationDelay: `${(i * 0.25).toFixed(2)}s` } : undefined} />
      ))}
      <rect x="10" y="178" width="200" height="14" rx="4" fill={MAROON} />
      {/* brushes in a cup */}
      <rect x="28" y="150" width="26" height="28" rx="4" fill="var(--brand-gold-deep)" />
      <path d="M34,150 L30,118 M41,150 L42,112 M48,150 L54,120" stroke="#2A1214" strokeWidth="3" strokeLinecap="round" />
      <ellipse cx="30" cy="114" rx="4" ry="7" fill="#E9B7A0" />
      <ellipse cx="42" cy="108" rx="4.5" ry="8" fill="#C97F8B" />
      <ellipse cx="54" cy="116" rx="3.5" ry="6" fill="#2A1214" />
      {/* lipstick + compact */}
      <rect x="166" y="156" width="12" height="22" rx="2" fill="var(--brand-gold)" />
      <path d="M168,156 L168,144 L176,140 L176,156 Z" fill="var(--brand-primary)" />
      <ellipse cx="192" cy="174" rx="12" ry="4" fill="var(--brand-gold-deep)" />
      <ellipse cx="192" cy="171" rx="12" ry="4" fill="#E9B7A0" />
    </Svg>
  );
}

export function LipstickMotif({ className, style }: ArtProps) {
  return (
    <Svg viewBox="0 0 14 26" className={className} style={style}>
      <path d="M4,10 L4,4 L10,1 L10,10 Z" fill="currentColor" />
      <rect x="3" y="10" width="8" height="5" rx="1" fill="var(--brand-gold-light)" />
      <rect x="2" y="15" width="10" height="10" rx="1.5" fill="var(--brand-gold)" />
    </Svg>
  );
}

export function BrushMotif({ className, style }: ArtProps) {
  return (
    <Svg viewBox="0 0 12 28" className={className} style={style}>
      <ellipse cx="6" cy="6" rx="5" ry="6" fill="currentColor" />
      <rect x="4" y="11" width="4" height="4" fill="var(--brand-gold)" />
      <path d="M4.5,15 L7.5,15 L7,27 L5,27 Z" fill="#2A1214" />
    </Svg>
  );
}

export function CompactMotif({ className, style }: ArtProps) {
  return (
    <Svg viewBox="0 0 24 24" className={className} style={style}>
      <circle cx="12" cy="12" r="11" fill="var(--brand-gold)" />
      <circle cx="12" cy="12" r="8" fill="currentColor" />
      <circle cx="9" cy="9" r="2" fill="#fff" opacity="0.5" />
    </Svg>
  );
}

// ---- Catering & Feasts --------------------------------------------------------------------------

/** A banana leaf feast: rice, sambar, poriyal, sweets and a payasam cup, with steam rising. */
export function BananaLeafFeast({ className, style, animated = false }: ArtProps & { animated?: boolean }) {
  return (
    <Svg viewBox="0 0 260 170" className={className} style={style}>
      <path d="M8,96 C30,40 150,22 252,54 C240,120 120,160 18,132 Z" fill="#2F8F46" />
      <path d="M8,96 C30,40 150,22 252,54 C240,120 120,160 18,132 Z" fill="none" stroke="#1F6B33" strokeWidth="2" />
      <path d="M14,112 C90,100 170,80 250,56" stroke="#9BD3A5" strokeWidth="2.4" fill="none" />
      {[40, 70, 100, 130, 160, 190, 220].map((x, i) => (
        <path key={x} d={`M${x},${110 - i * 7.5} C${x + 6},${90 - i * 7} ${x + 14},${78 - i * 6} ${x + 22},${70 - i * 5}`} stroke="#5BB06D" strokeWidth="1" fill="none" opacity="0.7" />
      ))}
      {/* rice mound + sambar */}
      <ellipse cx="128" cy="98" rx="34" ry="16" fill="#FFF8E7" />
      <ellipse cx="124" cy="92" rx="22" ry="9" fill="#FFFFFF" />
      <ellipse cx="140" cy="100" rx="14" ry="6" fill="#D97706" opacity="0.9" />
      {/* poriyal, kootu, pickle */}
      <ellipse cx="74" cy="82" rx="14" ry="7" fill="#84CC16" />
      <ellipse cx="102" cy="70" rx="12" ry="6" fill="#FBBF24" />
      <ellipse cx="138" cy="62" rx="10" ry="5" fill="#B91C1C" />
      <ellipse cx="172" cy="70" rx="13" ry="6" fill="#F59E0B" />
      {/* sweets */}
      <circle cx="198" cy="80" r="8" fill="#F59E0B" />
      <circle cx="196" cy="77" r="2" fill="#FCD34D" />
      <path d="M212,92 c6,-8 16,-2 10,4 c-6,6 -14,-2 -6,-6" stroke="#EA580C" strokeWidth="3" fill="none" strokeLinecap="round" />
      {/* payasam cup */}
      <path d="M176,108 L206,108 L202,124 L180,124 Z" fill="var(--brand-gold)" />
      <ellipse cx="191" cy="108" rx="15" ry="4" fill="#FDE7C2" />
      {/* steam */}
      {[116, 130, 144].map((x, i) => (
        <path
          key={x}
          d={`M${x},78 C${x - 6},66 ${x + 6},58 ${x},46`}
          stroke="#FFFFFF"
          strokeWidth="2.4"
          strokeLinecap="round"
          fill="none"
          opacity="0.75"
          className={animated ? 'wedora-steam' : undefined}
          style={animated ? { animationDelay: `${i * 0.5}s` } : undefined}
        />
      ))}
    </Svg>
  );
}

export function LeafMotif({ className, style }: ArtProps) {
  return (
    <Svg viewBox="0 0 26 18" className={className} style={style}>
      <path d="M1,12 C5,2 18,0 25,4 C22,14 10,18 1,12 Z" fill="currentColor" />
      <path d="M2,12 C10,10 18,7 24,4" stroke="#ffffff" strokeOpacity="0.6" strokeWidth="1" fill="none" />
    </Svg>
  );
}

export function LadduMotif({ className, style }: ArtProps) {
  return (
    <Svg viewBox="0 0 20 20" className={className} style={style}>
      <circle cx="10" cy="10" r="9" fill="currentColor" />
      {[[6, 7], [12, 6], [9, 12], [14, 12], [5, 13]].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="1.2" fill="#FDE68A" />
      ))}
    </Svg>
  );
}

export function ChilliMotif({ className, style }: ArtProps) {
  return (
    <Svg viewBox="0 0 26 14" className={className} style={style}>
      <path d="M4,6 C10,12 20,13 25,8 C20,9 12,7 6,3 Z" fill="currentColor" />
      <path d="M2,2 C3,4 4,5 6,4" stroke="#2F8F46" strokeWidth="2" fill="none" strokeLinecap="round" />
    </Svg>
  );
}

// ---- Bride emblem -------------------------------------------------------------------------------

const EMBLEM_DOTS = Array.from({ length: 36 }, (_, i) => {
  const a = (i / 36) * Math.PI * 2;
  return { x: round2(100 + 90 * Math.cos(a)), y: round2(100 + 90 * Math.sin(a)), big: i % 3 === 0 };
});

/**
 * Round emblem of an Indian bride in profile: dupatta over the head with a gold border,
 * maang tikka, nath with its chain, jhumka, choker, lowered eyes, inside a gold medallion.
 * 200 x 200. `animated` adds a gentle sparkle to the jewellery.
 */
export function BrideEmblem({ className, style, animated = false }: ArtProps & { animated?: boolean }) {
  const twinkle = animated ? 'wedora-particle-twinkle' : undefined;
  return (
    <Svg viewBox="0 0 200 200" className={className} style={style}>
      <defs>
        <clipPath id="bride-emblem-clip">
          <circle cx="100" cy="100" r="82" />
        </clipPath>
        <radialGradient id="bride-emblem-bg" cx="62%" cy="40%" r="75%">
          <stop offset="0%" stopColor="#FFF4DC" />
          <stop offset="100%" stopColor="#F4D9B0" />
        </radialGradient>
        <linearGradient id="bride-emblem-veil" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#B4232F" />
          <stop offset="100%" stopColor={MAROON} />
        </linearGradient>
      </defs>

      {/* medallion */}
      <circle cx="100" cy="100" r="96" fill="var(--brand-gold)" />
      <circle cx="100" cy="100" r="92" fill={MAROON} />
      {EMBLEM_DOTS.map((d, i) => (
        <circle key={i} cx={d.x} cy={d.y} r={d.big ? 1.8 : 1} fill="var(--brand-gold-light)" />
      ))}
      <circle cx="100" cy="100" r="84" fill="none" stroke="var(--brand-gold)" strokeWidth="2.5" />

      <g clipPath="url(#bride-emblem-clip)">
        <circle cx="100" cy="100" r="82" fill="url(#bride-emblem-bg)" />
        {/* sun-ray glow behind the head */}
        <circle cx="104" cy="92" r="46" fill="#FFE3A3" opacity="0.55" />

        {/* blouse and shoulders */}
        <path d="M58,200 C60,172 76,160 100,158 C126,158 142,170 146,200 Z" fill={MAROON} />
        <path d="M74,170 C86,164 112,162 132,170" stroke="var(--brand-gold)" strokeWidth="2" fill="none" strokeDasharray="1 3" strokeLinecap="round" />

        {/* neck */}
        <path d="M92,128 L90,160 L116,160 L113,128 Z" fill={SKIN_SHADE} />

        {/* hair under the dupatta */}
        <path d="M102,56 C86,58 76,72 76,92 C76,104 80,114 86,120 L94,112 C90,100 90,84 96,72 C99,66 104,61 110,59 Z" fill={HAIR} />

        {/* face in profile, looking right */}
        <path
          d="M104,58 C116,58 124,66 125,77 L126,85 C128,89 133,94 133,97 C133,99.5 130,100.5 127,100.5
             C128,103 128,105 126.5,107 C127.5,108.5 127,111 124.5,112.5 C124.5,117 123,121 119,124
             C116,126 114,128 113.5,134 L92,134 C90,126 88,120 88,112 C86,96 90,76 96,66 C98,61 101,58 104,58 Z"
          fill={SKIN}
        />
        {/* ear */}
        <ellipse cx="97" cy="96" rx="4.6" ry="7" fill={SKIN_SHADE} />

        {/* brow, lowered eye and lashes */}
        <path d="M109,80 Q115,77 121,79.5" stroke={HAIR} strokeWidth="1.8" fill="none" strokeLinecap="round" />
        <path d="M110,88 Q115,91.5 120.5,88" stroke={HAIR} strokeWidth="1.8" fill="none" strokeLinecap="round" />
        <path d="M112,89.5 L111,92 M115,90.6 L114.6,93.2 M118,90 L118.4,92.6" stroke={HAIR} strokeWidth="1" strokeLinecap="round" />
        {/* lips */}
        <path d="M126.6,106.8 Q125,106.4 122.8,108.3 Q125,108.9 127.1,108.4 Z" fill="#B4232F" />
        <path d="M127,108.6 Q125.6,111.2 123.4,109.6 Q125.2,109.6 127,108.6 Z" fill="#9B1C27" />

        {/* dupatta over the head with gold border */}
        <path
          d="M116,60 C112,40 84,34 68,50 C54,64 54,96 60,128 C64,150 58,172 48,200 L92,200
             C84,176 84,152 86,132 C80,118 78,98 84,80 C90,66 102,58 116,60 Z"
          fill="url(#bride-emblem-veil)"
        />
        <path
          d="M116,60 C102,58 90,66 84,80 C78,98 80,118 86,132 C84,152 84,176 92,200"
          stroke="var(--brand-gold)" strokeWidth="3.5" fill="none" strokeLinecap="round"
        />
        <path
          d="M113,56 C104,54 92,60 86,72 C80,86 78,102 82,122"
          stroke="var(--brand-gold-light)" strokeWidth="1.2" fill="none" strokeDasharray="1 4" strokeLinecap="round"
        />
        {/* butis on the dupatta */}
        {[
          [72, 70], [66, 96], [70, 122], [64, 150], [74, 176], [90, 48],
        ].map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="1.8" fill="var(--brand-gold-light)" opacity="0.9" />
        ))}

        {/* maang tikka */}
        <path d="M108,59 C114,62 118,66 120,70" stroke="var(--brand-gold)" strokeWidth="1.4" fill="none" />
        <circle cx="120.5" cy="72" r="3" fill="var(--brand-gold)" className={twinkle} />
        <circle cx="120.5" cy="72" r="1.2" fill="#B4232F" />

        {/* nath and its chain to the ear */}
        <circle cx="128" cy="101" r="5.5" stroke="var(--brand-gold)" strokeWidth="1.6" fill="none" />
        <path d="M123,104 C114,108 104,104 99,98" stroke="var(--brand-gold)" strokeWidth="0.9" fill="none" strokeDasharray="1.2 1.6" />
        <circle cx="132.5" cy="103" r="1.4" fill="#F5F0E6" className={twinkle} style={animated ? { animationDelay: '0.6s' } : undefined} />

        {/* jhumka */}
        <path d="M97,102 L97,106" stroke="var(--brand-gold)" strokeWidth="1.2" />
        <path d="M91.5,113 Q97,103 102.5,113 Z" fill="var(--brand-gold)" />
        {[92.5, 95, 97.5, 100, 102].map((x) => (
          <circle key={x} cx={x} cy="115" r="0.9" fill="var(--brand-gold-light)" />
        ))}
        <circle cx="97" cy="110" r="1.2" fill="#B4232F" className={twinkle} style={animated ? { animationDelay: '1.2s' } : undefined} />

        {/* choker and rani haar */}
        <path d="M91,140 Q102,148 114,141" stroke="var(--brand-gold)" strokeWidth="3.2" fill="none" strokeLinecap="round" />
        <path d="M90,148 Q102,162 116,149" stroke="var(--brand-gold)" strokeWidth="1.6" fill="none" strokeDasharray="0.1 3.4" strokeLinecap="round" />
        <circle cx="102.5" cy="146" r="2" fill="#B4232F" />
      </g>

      {/* lotus at the foot of the medallion */}
      <path d="M100,188 C94,182 94,176 100,170 C106,176 106,182 100,188 Z" fill="var(--brand-gold)" />
      <path d="M100,188 C92,186 86,182 84,176 C92,176 97,180 100,188 Z M100,188 C108,186 114,182 116,176 C108,176 103,180 100,188 Z" fill="var(--brand-gold-light)" />
    </Svg>
  );
}
