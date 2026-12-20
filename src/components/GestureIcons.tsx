interface IconProps {
  className?: string;
}

export function OpenPalmIcon({ className = 'w-14 h-14' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <rect x="20" y="30" width="24" height="22" rx="8" stroke="currentColor" strokeWidth="2.5" />
      <path d="M22 33V16a3 3 0 0 1 6 0v14" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M28 30V11a3 3 0 0 1 6 0v19" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M34 30V13a3 3 0 0 1 6 0v17" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M40 31V20a3 3 0 0 1 6 0v17c0 8.5-5.5 15-14 15" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M20 40l-6-7a3 3 0 0 1 4.5-4l4.5 5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ClosedFistIcon({ className = 'w-14 h-14' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <rect x="18" y="25" width="28" height="27" rx="9" stroke="currentColor" strokeWidth="2.5" />
      <path d="M24 25v-3a3.5 3.5 0 0 1 7 0v3" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M31 25v-4a3.5 3.5 0 0 1 7 0v4" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M38 25v-2a3.5 3.5 0 0 1 7 0v4" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M18 33h24" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M20 39c6 0 14 1 17-6" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

export function PeaceBoostIcon({ className = 'w-14 h-14' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <rect x="20" y="32" width="24" height="20" rx="8" stroke="currentColor" strokeWidth="2.5" />
      <path d="M26 32l-4-19a3 3 0 0 1 5.9-1.2L31 30" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M33 30l4-18a3 3 0 0 1 5.9 1.3L38 32" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M40 35a3.5 3.5 0 0 1 5 3v4c0 5-4 10-10 10" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M22 41h12" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

export function WristTiltIcon({ className = 'w-14 h-14' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <g transform="rotate(-18 32 36)">
        <rect x="22" y="28" width="20" height="20" rx="7" stroke="currentColor" strokeWidth="2.5" />
        <path d="M26 28V16a2.5 2.5 0 0 1 5 0v12" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M31 28V14a2.5 2.5 0 0 1 5 0v14" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M36 28V18a2.5 2.5 0 0 1 5 0v14" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      </g>
      <path d="M12 18c4-5 10-8 17-9" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeDasharray="3 3" />
      <path d="M44 10c6 2 11 6 14 12" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeDasharray="3 3" />
      <path d="M11 12v6h6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M59 16v6h-6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
