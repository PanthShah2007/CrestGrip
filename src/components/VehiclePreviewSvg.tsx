import { useId } from 'react';
import type { VehicleBodyStyle } from '../types/game.ts';

interface VehiclePreviewSvgProps {
  bodyStyle: VehicleBodyStyle;
  accentColor: string;
  bodyColor: string;
  stripeColor?: string;
  className?: string;
}

function AlloyWheel({ cx, cy, r, accent }: { cx: number; cy: number; r: number; accent: string }) {
  const spokes = [0, 60, 120, 180, 240, 300];
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill="#14181F" stroke="#272E3B" strokeWidth="1.5" />
      <circle cx={cx} cy={cy} r={r - 2} fill="none" stroke="#090B0E" strokeWidth="2.5" strokeDasharray="3 3" />
      <circle cx={cx} cy={cy} r={r * 0.62} fill="#CBD5E1" stroke="#475569" strokeWidth="1" />
      <circle cx={cx} cy={cy} r={r * 0.5} fill="#1E293B" />
      {spokes.map((deg) => {
        const rad = (deg * Math.PI) / 180;
        return (
          <line
            key={deg}
            x1={cx}
            y1={cy}
            x2={cx + Math.cos(rad) * r * 0.56}
            y2={cy + Math.sin(rad) * r * 0.56}
            stroke="#E2E8F0"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        );
      })}
      <circle cx={cx + r * 0.25} cy={cy} r={r * 0.14} fill="#EF4444" />
      <circle cx={cx} cy={cy} r={r * 0.2} fill={accent} stroke="#0F172A" strokeWidth="1" />
    </g>
  );
}

export function VehiclePreviewSvg({
  bodyStyle,
  accentColor,
  bodyColor,
  stripeColor = '#F8FAFC',
  className = 'w-full h-24',
}: VehiclePreviewSvgProps) {
  const uid = useId().replace(/:/g, '');
  const paintId = `paint-${uid}`;
  const glassId = `glass-${uid}`;

  return (
    <svg viewBox="0 0 200 96" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={paintId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.34" />
          <stop offset="35%" stopColor={bodyColor} stopOpacity="1" />
          <stop offset="100%" stopColor="#090D16" stopOpacity="0.88" />
        </linearGradient>
        <linearGradient id={glassId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.85" />
          <stop offset="50%" stopColor="#0F172A" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#1E293B" stopOpacity="0.95" />
        </linearGradient>
      </defs>

      {/* Subtle studio shadow under car */}
      <ellipse cx="100" cy="84" rx="76" ry="5" fill="#000000" opacity="0.22" />

      {bodyStyle === 'jeep' && (
        <g>
          {/* Coil suspension */}
          <path d="M56 54 L60 66 M140 54 L138 66" stroke={accentColor} strokeWidth="3.5" strokeDasharray="3 2" />
          {/* Spare tire mounted rear */}
          <rect x="34" y="34" width="11" height="24" rx="4" fill="#14181F" stroke="#334155" strokeWidth="1" />
          {/* Roll cage + windshield frame */}
          <path d="M54 40 L60 18 H118 L128 40" stroke="#1E293B" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="88" y1="18" x2="88" y2="40" stroke="#1E293B" strokeWidth="3" />
          <polygon points="116,20 125,38 113,38 109,20" fill={`url(#${glassId})`} />
          {/* Metallic SUV Body */}
          <path d="M44 62 V38 H108 L114 42 H152 L156 56 V62 Z" fill={bodyColor} stroke="#0F172A" strokeWidth="1.2" />
          <path d="M44 62 V38 H108 L114 42 H152 L156 56 V62 Z" fill={`url(#${paintId})`} opacity="0.45" />
          {/* Wheel arches */}
          <path d="M44 60 A18 18 0 0 1 78 60" fill="#0B0F17" />
          <path d="M120 60 A18 18 0 0 1 154 60" fill="#0B0F17" />
          {/* Racing stripe & door seam */}
          <rect x="46" y="48" width="106" height="3.5" fill={stripeColor} opacity="0.9" />
          <line x1="88" y1="40" x2="88" y2="60" stroke="#0F172A" strokeWidth="1.2" opacity="0.6" />
          {/* Front bull bar & headlight */}
          <path d="M154 45 H163 V60 H155" stroke="#334155" strokeWidth="2.8" strokeLinecap="round" />
          <rect x="150" y="44" width="6" height="7" rx="1.5" fill="#FEF08A" />
          <rect x="43" y="43" width="4" height="8" rx="1" fill="#EF4444" />
          <AlloyWheel cx={61} cy={66} r={17} accent={accentColor} />
          <AlloyWheel cx={137} cy={66} r={17} accent={accentColor} />
        </g>
      )}

      {bodyStyle === 'buggy' && (
        <g>
          {/* Twin bypass shocks */}
          <line x1="66" y1="44" x2="54" y2="64" stroke={accentColor} strokeWidth="3.5" strokeLinecap="round" />
          <line x1="126" y1="44" x2="142" y2="64" stroke={accentColor} strokeWidth="3.5" strokeLinecap="round" />
          {/* Tubular chrome rail cage */}
          <path d="M46 56 L66 22 H112 L148 54 L140 60 L54 60 Z" stroke="#CBD5E1" strokeWidth="3" strokeLinejoin="round" />
          <line x1="66" y1="22" x2="86" y2="56" stroke="#94A3B8" strokeWidth="2.2" />
          <line x1="112" y1="22" x2="96" y2="56" stroke="#94A3B8" strokeWidth="2.2" />
          {/* Rear wing */}
          <path d="M36 22 L54 20 L52 26 L34 28 Z" fill="#111827" stroke={accentColor} strokeWidth="1" />
          <line x1="46" y1="26" x2="54" y2="48" stroke="#334155" strokeWidth="3" />
          {/* Sleek composite body panel */}
          <path d="M44 58 L54 44 H116 L156 54 L152 60 Z" fill={bodyColor} stroke="#0F172A" strokeWidth="1.2" />
          <path d="M44 58 L54 44 H116 L156 54 L152 60 Z" fill={`url(#${paintId})`} opacity="0.45" />
          <polygon points="56,51 116,51 144,56 56,56" fill={stripeColor} opacity="0.9" />
          {/* Exhaust & LED pod */}
          <path d="M44 52 L32 48" stroke="#94A3B8" strokeWidth="4" strokeLinecap="round" />
          <rect x="114" y="19" width="10" height="5" rx="1" fill="#FEF08A" />
          <AlloyWheel cx={54} cy={66} r={16.5} accent={accentColor} />
          <AlloyWheel cx={142} cy={66} r={16.5} accent={accentColor} />
        </g>
      )}

      {bodyStyle === 'bike' && (
        <g>
          {/* Inverted front forks & rear swingarm */}
          <line x1="118" y1="28" x2="146" y2="66" stroke="#CBD5E1" strokeWidth="4.2" strokeLinecap="round" />
          <line x1="118" y1="28" x2="136" y2="52" stroke={accentColor} strokeWidth="5.2" strokeLinecap="round" />
          <line x1="88" y1="54" x2="52" y2="66" stroke="#64748B" strokeWidth="4.5" strokeLinecap="round" />
          {/* Engine block & exhaust pipe */}
          <rect x="82" y="42" width="28" height="18" rx="4" fill="#1E293B" stroke="#475569" strokeWidth="1" />
          <path d="M98 54 Q66 56 44 38" stroke="#94A3B8" strokeWidth="4.5" strokeLinecap="round" fill="none" />
          <rect x="34" y="34" width="18" height="6" rx="2" fill="#334155" />
          {/* Fairing, tank & seat */}
          <path d="M42 40 L74 36 L104 28 L138 38 L112 42 L84 44 L56 46 Z" fill={bodyColor} stroke="#0F172A" strokeWidth="1.2" />
          <path d="M42 40 L74 36 L104 28 L138 38 L112 42 L84 44 L56 46 Z" fill={`url(#${paintId})`} opacity="0.4" />
          <path d="M62 37 Q80 34 94 31 L92 38 Q76 41 62 42 Z" fill="#111827" />
          {/* Number plate & handlebars */}
          <path d="M116 26 L128 24 L126 36 L114 36 Z" fill={stripeColor} stroke="#0F172A" strokeWidth="1" />
          <path d="M112 24 L122 18 H128" stroke="#0F172A" strokeWidth="3.2" strokeLinecap="round" />
          <AlloyWheel cx={52} cy={66} r={17} accent={accentColor} />
          <AlloyWheel cx={146} cy={66} r={17} accent={accentColor} />
        </g>
      )}

      {(bodyStyle === 'monster' || bodyStyle === 'truck') && (
        <g>
          {/* Lift kit struts */}
          <line x1="60" y1="44" x2="54" y2="62" stroke={accentColor} strokeWidth="5" />
          <line x1="138" y1="44" x2="144" y2="62" stroke={accentColor} strokeWidth="5" />
          <path d="M64 46 L134 46" stroke="#334155" strokeWidth="5" />
          {/* Pickup cab & bed */}
          <path d="M40 50 V34 H82 L94 14 H134 L144 34 H160 V50 Z" fill={bodyColor} stroke="#0F172A" strokeWidth="1.3" />
          <path d="M40 50 V34 H82 L94 14 H134 L144 34 H160 V50 Z" fill={`url(#${paintId})`} opacity="0.45" />
          {/* Side cab windows */}
          <path d="M90 32 L98 18 H130 L139 32 Z" fill={`url(#${glassId})`} />
          <line x1="114" y1="18" x2="114" y2="32" stroke="#1E293B" strokeWidth="2.5" />
          {/* Rollbar with twin roof lights */}
          <path d="M56 34 L66 16 H86" stroke="#1E293B" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="88" cy="14" r="3" fill="#FEF08A" />
          {/* Stripe, grille & exhaust */}
          <rect x="42" y="40" width="116" height="4" fill={stripeColor} opacity="0.9" />
          <rect x="155" y="36" width="6" height="9" rx="1.5" fill="#FEF08A" />
          <rect x="38" y="36" width="4" height="8" rx="1" fill="#EF4444" />
          <AlloyWheel cx={54} cy={61} r={bodyStyle === 'monster' ? 22 : 18} accent={accentColor} />
          <AlloyWheel cx={144} cy={61} r={bodyStyle === 'monster' ? 22 : 18} accent={accentColor} />
        </g>
      )}

      {bodyStyle === 'formula' && (
        <g>
          {/* Rear DRS wing */}
          <path d="M26 24 H48 V31 H24 Z" fill="#0F172A" stroke={accentColor} strokeWidth="1.2" />
          <rect x="34" y="31" width="6" height="24" fill="#1E293B" />
          {/* Low sculpted aero monocoque */}
          <path d="M36 62 L44 44 H76 L88 34 H116 L130 46 L168 58 V64 H36 Z" fill={bodyColor} stroke="#0F172A" strokeWidth="1.2" />
          <path d="M36 62 L44 44 H76 L88 34 H116 L130 46 L168 58 V64 H36 Z" fill={`url(#${paintId})`} opacity="0.48" />
          {/* Glass canopy */}
          <path d="M84 44 L92 36 H115 L126 44 Z" fill={`url(#${glassId})`} />
          {/* Front carbon splitter */}
          <rect x="154" y="60" width="18" height="4" rx="1" fill="#0F172A" />
          <polygon points="48,54 138,54 156,60 48,60" fill={stripeColor} opacity="0.92" />
          <rect x="160" y="53" width="6" height="4" rx="1" fill="#FEF08A" />
          <AlloyWheel cx={56} cy={65} r={17} accent={accentColor} />
          <AlloyWheel cx={142} cy={65} r={16.5} accent={accentColor} />
        </g>
      )}

      {bodyStyle === 'kart' && (
        <g>
          {/* Exposed rear engine & twin exhaust */}
          <rect x="44" y="38" width="22" height="18" rx="3" fill="#334155" />
          <path d="M44 44 H30" stroke="#94A3B8" strokeWidth="4" strokeLinecap="round" />
          {/* Sculpted racing sidepods */}
          <path d="M46 58 L54 42 H126 L154 54 L152 62 Z" fill={bodyColor} stroke="#0F172A" strokeWidth="1.2" />
          <path d="M46 58 L54 42 H126 L154 54 L152 62 Z" fill={`url(#${paintId})`} opacity="0.42" />
          <rect x="64" y="48" width="70" height="4" fill={accentColor} />
          <rect x="68" y="55" width="60" height="3" fill={stripeColor} />
          {/* Bucket seat & steering column */}
          <path d="M74 42 L68 24 H76 L82 42 Z" fill="#111827" />
          <line x1="116" y1="44" x2="108" y2="26" stroke="#334155" strokeWidth="3" />
          <AlloyWheel cx={60} cy={66} r={15} accent={accentColor} />
          <AlloyWheel cx={142} cy={66} r={15} accent={accentColor} />
        </g>
      )}

      {bodyStyle === 'rover' && (
        <g>
          {/* High-gain comms dish & solar mast */}
          <line x1="56" y1="44" x2="56" y2="16" stroke="#CBD5E1" strokeWidth="3.5" />
          <path d="M42 16 A15 15 0 0 0 70 16" stroke={accentColor} strokeWidth="3.5" fill="none" />
          <circle cx="56" cy="14" r="3" fill="#38BDF8" />
          {/* Articulated rocker-bogie frame */}
          <path d="M44 62 L62 46 H136 L152 62" stroke="#94A3B8" strokeWidth="3.5" fill="none" />
          {/* Thermal foil chassis deck */}
          <rect x="34" y="42" width="128" height="14" rx="3" fill="#CBD5E1" stroke="#334155" strokeWidth="1.2" />
          <rect x="38" y="50" width="120" height="6" fill="#1E293B" />
          {/* Pressurized cockpit module */}
          <path d="M98 42 L106 20 H144 L154 42 Z" fill={bodyColor} stroke="#0F172A" strokeWidth="1.2" />
          <path d="M98 42 L106 20 H144 L154 42 Z" fill={`url(#${paintId})`} opacity="0.45" />
          <polygon points="122,24 140,24 147,38 122,38" fill={`url(#${glassId})`} />
          <rect x="40" y="44" width="52" height="5" fill={accentColor} />
          <AlloyWheel cx={46} cy={64} r={16.5} accent={accentColor} />
          <AlloyWheel cx={98} cy={66} r={15} accent={accentColor} />
          <AlloyWheel cx={150} cy={64} r={16.5} accent={accentColor} />
        </g>
      )}
    </svg>
  );
}
