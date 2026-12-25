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

// ---- DJ & Music ---------------------------------------------------------------------------------

const DHOL_LACE = Array.from({ length: 9 }, (_, i) => round2(70 + i * 12.5));

/** A festive dhol with rope lacing, a strap, the two sticks, and notes rising off it. 240 x 180. */
export function DholDrum({ className, style, animated = false }: ArtProps & { animated?: boolean }) {
  const note = (delay: number) => (animated ? { className: 'wedora-note-rise', style: { animationDelay: `${delay}s` } } : {});
  return (
    <Svg viewBox="0 0 240 180" className={className} style={style}>
      {/* strap */}
      <path d="M62,92 C70,30 170,30 178,92" stroke={MAROON} strokeWidth="6" fill="none" strokeLinecap="round" />
      <path d="M62,92 C70,30 170,30 178,92" stroke="var(--brand-gold)" strokeWidth="1.6" fill="none" strokeDasharray="2 5" strokeLinecap="round" />
      <g className={animated ? 'wedora-dhol-beat' : undefined}>
        {/* barrel */}
        <path d="M58,96 C58,82 182,82 182,96 L182,140 C182,154 58,154 58,140 Z" fill="var(--brand-primary)" />
        <path d="M58,104 C58,92 182,92 182,104" stroke="var(--brand-gold)" strokeWidth="3" fill="none" />
        <path d="M58,132 C58,144 182,144 182,132" stroke="var(--brand-gold)" strokeWidth="3" fill="none" />
        {/* rope lacing */}
        {DHOL_LACE.map((x, i) => (
          <path key={x} d={`M${x},${i % 2 ? 136 : 100} L${round2(x + 12.5)},${i % 2 ? 100 : 136}`} stroke="#FDE68A" strokeWidth="1.8" strokeLinecap="round" />
        ))}
        {DHOL_LACE.map((x) => (
          <g key={`r${x}`}>
            <circle cx={x} cy="100" r="2" fill="var(--brand-gold)" />
            <circle cx={x} cy="136" r="2" fill="var(--brand-gold)" />
          </g>
        ))}
        {/* drum heads */}
        <ellipse cx="58" cy="118" rx="12" ry="31" fill="#F5E6C8" stroke="var(--brand-gold-deep)" strokeWidth="3" />
        <ellipse cx="58" cy="118" rx="5" ry="13" fill="#E8D3A8" />
        <ellipse cx="182" cy="118" rx="12" ry="31" fill="#F5E6C8" stroke="var(--brand-gold-deep)" strokeWidth="3" />
        <ellipse cx="182" cy="118" rx="5" ry="13" fill="#E8D3A8" />
        {/* tassels */}
        <path d="M100,148 l-3,16 M110,150 l0,16 M130,150 l0,16 M140,148 l3,16" stroke="#F59E0B" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="97" cy="166" r="3" fill="#F59E0B" />
        <circle cx="110" cy="168" r="3" fill="var(--brand-primary)" />
        <circle cx="130" cy="168" r="3" fill="var(--brand-primary)" />
        <circle cx="143" cy="166" r="3" fill="#F59E0B" />
      </g>
      {/* sticks: curved dagga and thin tilli */}
      <path d="M24,62 C34,74 40,86 44,104" stroke="#5B3A1E" strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d="M214,56 L194,104" stroke="#5B3A1E" strokeWidth="3" strokeLinecap="round" />
      {/* notes */}
      <g fill="var(--brand-primary)">
        <g {...note(0)}>
          <path d="M196,40 L196,16 L214,12 L214,34" stroke="var(--brand-primary)" strokeWidth="2.6" fill="none" />
          <ellipse cx="192" cy="40" rx="5" ry="4" />
          <ellipse cx="210" cy="35" rx="5" ry="4" />
        </g>
        <g {...note(0.9)} fill="var(--brand-gold)">
          <path d="M30,34 L30,12" stroke="var(--brand-gold)" strokeWidth="2.4" />
          <path d="M30,12 C36,14 38,18 36,24" stroke="var(--brand-gold)" strokeWidth="2.4" fill="none" />
          <ellipse cx="26" cy="34" rx="5" ry="4" />
        </g>
        <g {...note(1.7)} fill="#C2185B">
          <path d="M120,22 L120,4" stroke="#C2185B" strokeWidth="2.2" />
          <ellipse cx="116.5" cy="22" rx="4.4" ry="3.4" />
        </g>
      </g>
    </Svg>
  );
}

export function MusicNoteMotif({ className, style }: ArtProps) {
  return (
    <Svg viewBox="0 0 24 24" className={className} style={style}>
      <path d="M8,19 L8,5 L20,3 L20,16" stroke="currentColor" strokeWidth="2.2" fill="none" />
      <ellipse cx="5.5" cy="19" rx="3.5" ry="2.8" fill="currentColor" />
      <ellipse cx="17.5" cy="16" rx="3.5" ry="2.8" fill="currentColor" />
    </Svg>
  );
}

export function DholMotif({ className, style }: ArtProps) {
  return (
    <Svg viewBox="0 0 28 18" className={className} style={style}>
      <rect x="4" y="3" width="20" height="12" rx="3" fill="currentColor" />
      <path d="M7,4 L11,14 L15,4 L19,14 L22,5" stroke="#FDE68A" strokeWidth="1.2" fill="none" />
      <ellipse cx="4" cy="9" rx="2.4" ry="6" fill="#F5E6C8" />
      <ellipse cx="24" cy="9" rx="2.4" ry="6" fill="#F5E6C8" />
    </Svg>
  );
}

export function ShehnaiMotif({ className, style }: ArtProps) {
  return (
    <Svg viewBox="0 0 30 14" className={className} style={style}>
      <path d="M2,6 L20,5 L28,1 L28,13 L20,9 L2,8 Z" fill="currentColor" />
      {[7, 11, 15].map((x) => (
        <circle key={x} cx={x} cy="7" r="0.9" fill="#FDE68A" />
      ))}
    </Svg>
  );
}

// ---- Bride emblem -------------------------------------------------------------------------------

const EMBLEM_PETALS = Array.from({ length: 24 }, (_, i) => round2((i / 24) * 360));
const EMBLEM_PEARLS = Array.from({ length: 48 }, (_, i) => {
  const a = (i / 48) * Math.PI * 2;
  return { x: round2(100 + 83.5 * Math.cos(a)), y: round2(100 + 83.5 * Math.sin(a)) };
});
/** Lace scallops along the dupatta's front edge (points sampled on that curve). */
const LACE = [
  [113, 60], [106, 59.6], [99, 61], [93, 64.5], [88, 69.5], [84.5, 75.5], [82, 82.5], [80.6, 90], [80.2, 97.5],
  [80.6, 105], [81.6, 112.5], [83, 120], [84, 127.5], [84.2, 135], [83.6, 142.5], [82.4, 150], [80.8, 157.5],
] as const;

/**
 * Logo-style emblem of an Indian bride in profile: cream silhouette on deep maroon, a gold
 * lace-edged dupatta, maang tikka, nath with pearl chain, jhumka and choker, inside a
 * mandala-petal gold frame. 200 x 200. `animated` adds a soft sparkle to the jewellery.
 */
export function BrideEmblem({ className, style, animated = false }: ArtProps & { animated?: boolean }) {
  const sparkle = (delay: number) =>
    animated ? { className: 'wedora-jewel-glint', style: { animationDelay: `${delay}s` } } : {};
  const CREAM = '#FFF3DE';
  const INK = '#5A0F17';
  return (
    <Svg viewBox="0 0 200 200" className={className} style={style}>
      <defs>
        <radialGradient id="be-bg" cx="58%" cy="38%" r="70%">
          <stop offset="0%" stopColor="#9E1F2B" />
          <stop offset="100%" stopColor="#5A0F17" />
        </radialGradient>
        <linearGradient id="be-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F7D774" />
          <stop offset="50%" stopColor="#D4A017" />
          <stop offset="100%" stopColor="#A8740E" />
        </linearGradient>
        <linearGradient id="be-veil" x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0%" stopColor="#E9B949" />
          <stop offset="100%" stopColor="#B7860F" />
        </linearGradient>
        <radialGradient id="be-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFD98A" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#FFD98A" stopOpacity="0" />
        </radialGradient>
        <clipPath id="be-clip">
          <circle cx="100" cy="100" r="80" />
        </clipPath>
        <pattern id="be-buti" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(18)">
          <circle cx="4.5" cy="4.5" r="0.9" fill="#8A5A06" opacity="0.55" />
        </pattern>
      </defs>

      {/* mandala petal frame */}
      {EMBLEM_PETALS.map((deg) => (
        <path key={deg} d="M100,2 C105,8 105,12 100,16 C95,12 95,8 100,2 Z" fill="url(#be-gold)" transform={`rotate(${deg} 100 100)`} />
      ))}
      <circle cx="100" cy="100" r="86" fill="url(#be-gold)" />
      <circle cx="100" cy="100" r="82" fill="url(#be-bg)" />
      {EMBLEM_PEARLS.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r="0.9" fill="#F7D774" opacity="0.85" />
      ))}

      <g clipPath="url(#be-clip)">
        <circle cx="116" cy="92" r="44" fill="url(#be-glow)" />

        {/* hair, seen between dupatta and face */}
        <path d="M112,60 C98,60 88,70 85,86 C83,100 85,116 90,128 L98,126 C95,112 95,96 99,82 C102,72 106,65 114,62 Z" fill="#2B0A0E" />

        {/* face, neck and shoulder: cream silhouette */}
        <path
          d="M112,62 C120,63 125,70 126,78 C126.5,81 126,83 127,85 C128.5,88 131,92 134,96
             C135,97.5 134,99 132,99.5 C130.5,100 129,100.2 128.5,101 C128.6,102.5 129.6,103.5 129.4,104.6
             C129.2,105.6 127.8,106 127.6,106.6 C128.6,107.4 128.8,109 127.6,110 C126.6,110.8 126,112 126.6,114
             C127,117 125.6,120 122,121.5 C118,123 115,125 114,130 C113,140 114,150 118,160
             C126,166 140,172 150,200 L70,200 C78,178 86,160 92,142 C94,128 96,110 99,90 C101,76 105,66 112,62 Z"
          fill={CREAM}
        />

        {/* brow, lowered eye with lashes, lips */}
        <path d="M112.5,82 Q118,78.6 123.6,81" stroke={INK} strokeWidth="1.5" fill="none" strokeLinecap="round" />
        <path d="M113.5,89.6 Q118.4,93 123.4,89.8" stroke={INK} strokeWidth="1.5" fill="none" strokeLinecap="round" />
        <path d="M115,91.4 L114,93.8 M118,92.4 L117.6,95 M121,91.8 L121.4,94.2" stroke={INK} strokeWidth="0.9" strokeLinecap="round" />
        <path d="M129.4,104.6 C127.6,104.2 126,105 124.6,106 C126.4,106.8 128,106.8 127.6,106.6 Z" fill="#B4232F" />
        <path d="M127.6,106.8 C128.6,107.4 128.6,109 127.4,109.8 C126.2,109.4 125.4,108 124.8,106.6 C126,107.2 127,107.2 127.6,106.8 Z" fill="#9B1C27" />

        {/* maang tikka */}
        <path d="M107,61.5 C113,63 118,67 121,72" stroke="url(#be-gold)" strokeWidth="1.3" fill="none" />
        <path d="M121.6,72 l2.6,3.6 l-2.6,3.6 l-2.6,-3.6 Z" fill="#D4A017" stroke="#A8740E" strokeWidth="0.5" {...sparkle(0)} />
        <circle cx="121.6" cy="81" r="1" fill="#F5F0E6" />

        {/* nath: gold ring with pearls, chain back into the hair */}
        <circle cx="131" cy="102.5" r="6.2" stroke="url(#be-gold)" strokeWidth="1.5" fill="none" />
        <circle cx="136.4" cy="105.6" r="1.3" fill="#F5F0E6" {...sparkle(0.7)} />
        <circle cx="135.2" cy="107.8" r="1" fill="#F5F0E6" />
        <path d="M125.4,106.6 C116,110 106,104 100,94" stroke="url(#be-gold)" strokeWidth="0.8" fill="none" strokeDasharray="1.1 1.5" />

        {/* jhumka hanging below the dupatta edge */}
        <path d="M104,104 L104,110" stroke="#D4A017" strokeWidth="1.1" />
        <circle cx="104" cy="110.4" r="1.7" fill="#B4232F" stroke="#D4A017" strokeWidth="0.6" />
        <path d="M98,121 Q104,108.5 110,121 Z" fill="#D4A017" stroke="#A8740E" strokeWidth="0.6" {...sparkle(1.3)} />
        {[99, 101.5, 104, 106.5, 109].map((x) => (
          <circle key={x} cx={x} cy="123.2" r="1" fill="#F5F0E6" />
        ))}

        {/* choker and haar */}
        <path d="M113.6,138 C108,141 102,141 96.6,138.6" stroke="url(#be-gold)" strokeWidth="3.4" fill="none" strokeLinecap="round" />
        {[100, 104, 108, 112].map((x, i) => (
          <path key={x} d={`M${x},${141 + (i === 1 || i === 2 ? 0.6 : 0)} l0,3.4`} stroke="url(#be-gold)" strokeWidth="1.2" strokeLinecap="round" />
        ))}
        <circle cx="105.5" cy="140" r="1.6" fill="#B4232F" />
        <path d="M95,148 C102,158 112,158 117,150" stroke="url(#be-gold)" strokeWidth="1.6" fill="none" strokeDasharray="0.1 3.2" strokeLinecap="round" />

        {/* dupatta over the head and down the back */}
        <path
          d="M114,60 C110,42 86,36 72,48 C58,60 58,84 60,104 C62,128 56,156 42,200 L100,200
             C90,186 84,170 82,156 C84,140 84,126 82,114 C80,100 80,86 84,76 C90,64 100,58 114,60 Z"
          fill="url(#be-veil)"
        />
        <path
          d="M114,60 C110,42 86,36 72,48 C58,60 58,84 60,104 C62,128 56,156 42,200 L100,200
             C90,186 84,170 82,156 C84,140 84,126 82,114 C80,100 80,86 84,76 C90,64 100,58 114,60 Z"
          fill="url(#be-buti)"
        />
        {/* gota border and lace scallops along the front edge */}
        <path
          d="M114,60 C100,58 90,64 84,76 C80,86 80,100 82,114 C84,126 84,140 82,156 C84,170 90,186 100,200"
          stroke="#7A4E05" strokeWidth="4.2" fill="none" strokeLinecap="round"
        />
        <path
          d="M114,60 C100,58 90,64 84,76 C80,86 80,100 82,114 C84,126 84,140 82,156 C84,170 90,186 100,200"
          stroke="#F7D774" strokeWidth="1.2" fill="none" strokeDasharray="2 2.2" strokeLinecap="round"
        />
        {LACE.map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x + 1.8} cy={y + 0.6} r="1.2" fill="#F7D774" />
        ))}
        {/* a fold line for depth */}
        <path d="M72,52 C64,70 66,100 68,124 C70,150 64,174 56,200" stroke="#9C6C0B" strokeWidth="1" fill="none" opacity="0.6" />
      </g>

      {/* inner rim */}
      <circle cx="100" cy="100" r="80" fill="none" stroke="#F7D774" strokeWidth="1.2" />
    </Svg>
  );
}
