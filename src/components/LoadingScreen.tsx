import { useEffect, useState } from 'react';

interface LoadingScreenProps {
  onComplete: () => void;
}

const STEPS = [
  { threshold: 0, label: 'Warming up 28 garage rides' },
  { threshold: 26, label: 'Painting 18 colorful maps' },
  { threshold: 54, label: 'Loading Gen-Z driving beats' },
  { threshold: 80, label: 'Tuning bouncy hill physics' },
  { threshold: 97, label: 'Let us climb!' },
];

export function LoadingScreen({ onComplete }: LoadingScreenProps) {
  const [percent, setPercent] = useState(0);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const start = performance.now();
    const duration = 2300;
    let raf = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - t, 2.05);
      setPercent(Math.min(100, Math.round(eased * 100)));

      if (t < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        setFading(true);
        window.setTimeout(onComplete, 320);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [onComplete]);

  const activeLabel =
    [...STEPS].reverse().find((s) => percent >= s.threshold)?.label ?? STEPS[0].label;

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-gradient-to-b from-sky-400 via-sky-200 to-emerald-100 dark:from-[#0F172A] dark:via-[#1E1B4B] dark:to-[#0F172A] text-stone-900 dark:text-slate-100 px-6 transition-opacity duration-300 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      role="status"
      aria-live="polite"
      aria-label="Loading CrestGrip"
    >
      <div className="w-full max-w-md">
        {/* Joyful animated driving scene kids love */}
        <div className="relative h-36 w-full mb-5 overflow-hidden rounded-2xl border border-white/40 dark:border-slate-700/80 bg-gradient-to-b from-sky-300 to-amber-100 dark:from-indigo-950 dark:to-purple-950/70 shadow-xl">
          {/* Smiling bright sun */}
          <div className="absolute right-7 top-4 h-12 w-12 rounded-full bg-yellow-300 shadow-[0_0_32px_rgba(253,224,71,0.85)] animate-pulse" />
          {/* Drifting cloud */}
          <div className="absolute left-8 top-6 flex items-end animate-bounce" style={{ animationDuration: '2.6s' }}>
            <div className="h-5 w-10 rounded-full bg-white/90" />
            <div className="h-7 w-7 -ml-8 mb-1 rounded-full bg-white/90" />
          </div>
          {/* Floating coins */}
          <div
            className="absolute right-24 bottom-16 h-6 w-6 rounded-full bg-amber-400 border-2 border-yellow-200 flex items-center justify-center text-[10px] font-extrabold text-amber-900 animate-bounce"
            style={{ animationDuration: '1.1s' }}
          >
            $
          </div>
          <div
            className="absolute right-14 bottom-20 h-5 w-5 rounded-full bg-amber-400 border-2 border-yellow-200 flex items-center justify-center text-[9px] font-extrabold text-amber-900 animate-bounce"
            style={{ animationDuration: '1.4s' }}
          >
            ★
          </div>

          {/* Rolling green hill */}
          <svg viewBox="0 0 400 100" className="absolute bottom-0 inset-x-0 w-full h-16" preserveAspectRatio="none">
            <path d="M0 55 Q100 18 200 50 T400 42 L400 100 L0 100 Z" fill="#22C55E" />
            <path d="M0 64 Q100 28 200 58 T400 50 L400 100 L0 100 Z" fill="#78350F" />
          </svg>

          {/* Animated bouncing red jeep riding along the progress bar */}
          <div
            className="absolute bottom-6 transition-all duration-100 ease-out"
            style={{
              left: `calc(${Math.min(82, percent * 0.78 + 4)}% - 20px)`,
              transform: `translateY(${Math.sin(percent * 0.35) * -5}px) rotate(${Math.cos(percent * 0.25) * 6}deg)`,
            }}
          >
            <svg viewBox="0 0 90 52" className="w-20 h-12 drop-shadow-md">
              {/* Driver helmet */}
              <circle cx="38" cy="14" r="7" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
              <rect x="40" y="11" width="5" height="4" rx="1" fill="#0F172A" />
              {/* Waving scarf */}
              <path d="M32 18 Q20 14 12 20" stroke="#FACC15" strokeWidth="4" strokeLinecap="round" fill="none" />
              {/* Jeep body */}
              <rect x="14" y="20" width="58" height="16" rx="4" fill="#EF4444" />
              <rect x="20" y="28" width="46" height="4" fill="#FFFFFF" />
              <path d="M26 20 L30 9 H50 L54 20" stroke="#1E293B" strokeWidth="3" fill="none" />
              {/* Spinning wheels */}
              <g className="origin-center">
                <circle cx="26" cy="39" r="10" fill="#18181B" />
                <circle cx="26" cy="39" r="4.5" fill="#FDE047" />
                <circle cx="60" cy="39" r="10" fill="#18181B" />
                <circle cx="60" cy="39" r="4.5" fill="#FDE047" />
              </g>
            </svg>
          </div>
        </div>

        <div className="flex items-end justify-between mb-3">
          <div>
            <p className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight">
              CrestGrip
            </p>
            <p className="text-xs font-medium text-stone-700 dark:text-slate-300 mt-0.5">
              28 Cars · 18 Maps · Hand Gesture Racing · Panth Shah
            </p>
          </div>
          <span className="font-mono-nums text-3xl sm:text-4xl font-extrabold text-orange-600 dark:text-orange-400">
            {percent}%
          </span>
        </div>

        <div className="h-3 w-full overflow-hidden rounded-full bg-white/80 dark:bg-slate-800 shadow-inner">
          <div
            className="h-full rounded-full bg-gradient-to-r from-orange-500 via-amber-400 to-emerald-400 transition-all duration-75"
            style={{ width: `${percent}%` }}
          />
        </div>

        <div className="mt-3.5 flex items-center justify-between text-xs font-medium text-stone-700 dark:text-slate-300">
          <span>{activeLabel}</span>
          <button
            type="button"
            onClick={() => {
              setFading(true);
              window.setTimeout(onComplete, 180);
            }}
            className="font-bold text-orange-600 dark:text-orange-400 hover:underline"
          >
            Skip
          </button>
        </div>
      </div>
    </div>
  );
}
