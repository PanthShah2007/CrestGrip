import { ArrowRight, Camera, CameraOff, Keyboard } from 'lucide-react';
import { Footer } from '../components/Footer.tsx';
import {
  ClosedFistIcon,
  OpenPalmIcon,
  PeaceBoostIcon,
  WristTiltIcon,
} from '../components/GestureIcons.tsx';
import { soundEngine } from '../game/audio.ts';
import { useHandGesture } from '../hooks/useHandGesture.ts';
import type { PageId } from '../types/game.ts';

interface ControlsPageProps {
  onNavigate: (page: PageId) => void;
}

const SHORTCUTS = [
  { key: 'D / →', action: 'Gas / Accelerate (also backflip nose-up in air)' },
  { key: 'A / ←', action: 'Brake / Reverse (also frontflip nose-down in air)' },
  { key: 'Space / Shift', action: 'Turbo Boost (burns rechargeable boost bar)' },
  { key: 'Q / W', action: 'Tilt Nose Up (Backflip pitch assist)' },
  { key: 'E / S', action: 'Tilt Nose Down (Frontflip pitch assist)' },
  { key: 'P / Esc', action: 'Pause or Resume current run' },
  { key: 'R', action: 'Quick Restart after crash or pause' },
  { key: 'M', action: 'Toggle Sound FX & Engine Audio on/off' },
];

export function ControlsPage({ onNavigate }: ControlsPageProps) {
  const { videoRef, overlayRef, state, startCamera, stopCamera } = useHandGesture();

  const tiltPercent = Math.round(((state.tilt + 1) / 2) * 100);

  return (
    <div className="w-full">
      <main className="mx-auto max-w-6xl px-6 py-12 lg:py-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <p className="text-sm font-medium text-orange-600 dark:text-orange-400 mb-2">
              Controls & Rules
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-stone-900 dark:text-slate-100">
              Hand gestures & keyboard operators
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-stone-600 dark:text-slate-300 max-w-xl">
              Every hand gesture has a direct keyboard operator so you can race with your webcam,
              keyboard, or on-screen pedals seamlessly. Test your hand signs below before starting.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              stopCamera();
              onNavigate('game');
            }}
            className="inline-flex h-11 items-center gap-2 rounded-lg bg-orange-600 px-5 text-sm font-semibold text-white hover:bg-orange-500 transition-colors whitespace-nowrap shrink-0 self-start md:self-auto"
          >
            Jump into Race
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* 4 Gesture + Keyboard paired cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div
            className={`rounded-xl border p-6 transition-colors ${
              state.action === 'GAS'
                ? 'border-emerald-500 bg-emerald-500/10'
                : 'border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900/75'
            }`}
          >
            <div className="text-emerald-600 dark:text-emerald-400 mb-4">
              <OpenPalmIcon />
            </div>
            <p className="text-xs font-medium text-stone-500 dark:text-slate-400">
              4 or 5 fingers open
            </p>
            <h2 className="mt-1 font-display text-lg font-bold text-stone-900 dark:text-slate-100">
              Open Palm → Gas
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-stone-600 dark:text-slate-300">
              Accelerates up steep hills. Holding gas mid-air tilts your nose up for backflips.
            </p>
            <div className="mt-4 pt-3 border-t border-stone-200 dark:border-slate-800 flex items-center justify-between text-xs">
              <span className="text-stone-500 dark:text-slate-400">Keyboard</span>
              <span className="font-mono-nums font-bold text-stone-900 dark:text-slate-100">
                D / →
              </span>
            </div>
          </div>

          <div
            className={`rounded-xl border p-6 transition-colors ${
              state.action === 'BRAKE'
                ? 'border-red-500 bg-red-500/10'
                : 'border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900/75'
            }`}
          >
            <div className="text-red-600 dark:text-red-400 mb-4">
              <ClosedFistIcon />
            </div>
            <p className="text-xs font-medium text-stone-500 dark:text-slate-400">
              0 or 1 finger curled
            </p>
            <h2 className="mt-1 font-display text-lg font-bold text-stone-900 dark:text-slate-100">
              Closed Fist → Brake
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-stone-600 dark:text-slate-300">
              Brakes downhill or reverses. Holding brake mid-air pitches your nose forward for frontflips.
            </p>
            <div className="mt-4 pt-3 border-t border-stone-200 dark:border-slate-800 flex items-center justify-between text-xs">
              <span className="text-stone-500 dark:text-slate-400">Keyboard</span>
              <span className="font-mono-nums font-bold text-stone-900 dark:text-slate-100">
                A / ←
              </span>
            </div>
          </div>

          <div
            className={`rounded-xl border p-6 transition-colors ${
              state.action === 'BOOST'
                ? 'border-amber-500 bg-amber-500/10'
                : 'border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900/75'
            }`}
          >
            <div className="text-amber-600 dark:text-amber-400 mb-4">
              <PeaceBoostIcon />
            </div>
            <p className="text-xs font-medium text-stone-500 dark:text-slate-400">
              Index + middle up
            </p>
            <h2 className="mt-1 font-display text-lg font-bold text-stone-900 dark:text-slate-100">
              Peace Sign → Boost
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-stone-600 dark:text-slate-300">
              Ignites rocket thrust to conquer steep peaks. Boost refills over time and on every flip.
            </p>
            <div className="mt-4 pt-3 border-t border-stone-200 dark:border-slate-800 flex items-center justify-between text-xs">
              <span className="text-stone-500 dark:text-slate-400">Keyboard</span>
              <span className="font-mono-nums font-bold text-stone-900 dark:text-slate-100">
                Space / Shift
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-6">
            <div className="text-sky-600 dark:text-sky-400 mb-4">
              <WristTiltIcon />
            </div>
            <p className="text-xs font-medium text-stone-500 dark:text-slate-400">
              Rotate wrist left/right
            </p>
            <h2 className="mt-1 font-display text-lg font-bold text-stone-900 dark:text-slate-100">
              Wrist Tilt → Balance
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-stone-600 dark:text-slate-300">
              Smoothly fine-tunes your chassis angle mid-air so both wheels touch down together.
            </p>
            <div className="mt-4 pt-3 border-t border-stone-200 dark:border-slate-800 flex items-center justify-between text-xs">
              <span className="text-stone-500 dark:text-slate-400">Keyboard</span>
              <span className="font-mono-nums font-bold text-stone-900 dark:text-slate-100">
                Q / E or W / S
              </span>
            </div>
          </div>
        </div>

        {/* Live Hand Gesture Tester + Keyboard Table */}
        <div className="mt-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Interactive Webcam Tester */}
          <div className="lg:col-span-6 rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-6">
            <div className="flex items-center justify-between gap-4 mb-4">
              <div>
                <h2 className="font-display text-xl font-bold text-stone-900 dark:text-slate-100">
                  Live gesture test
                </h2>
                <p className="text-xs text-stone-500 dark:text-slate-400 mt-0.5">
                  Video runs locally in your browser. Practice your gestures here.
                </p>
              </div>
              {state.status === 'active' ? (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    stopCamera();
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-stone-300 dark:border-slate-700 px-3 text-xs font-semibold hover:bg-stone-100 dark:hover:bg-slate-800"
                >
                  <CameraOff className="w-3.5 h-3.5" />
                  Stop Camera
                </button>
              ) : (
                <button
                  type="button"
                  disabled={state.status === 'loading'}
                  onClick={() => {
                    soundEngine.playClick();
                    void startCamera();
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-orange-600 px-4 text-xs font-semibold text-white hover:bg-orange-500 disabled:opacity-60"
                >
                  <Camera className="w-3.5 h-3.5" />
                  {state.status === 'loading' ? 'Loading...' : 'Start Camera'}
                </button>
              )}
            </div>

            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-slate-950 border border-stone-200 dark:border-slate-800">
              <video
                ref={videoRef}
                muted
                playsInline
                className="h-full w-full object-cover -scale-x-100"
              />
              <canvas
                ref={overlayRef}
                width={480}
                height={360}
                className="pointer-events-none absolute inset-0 h-full w-full"
              />
              {state.status !== 'active' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-slate-950/85">
                  <Camera className="w-9 h-9 text-slate-400 mb-3" />
                  <p className="text-sm text-slate-300 max-w-xs">
                    {state.errorMessage ||
                      'Click Start Camera to verify Open Palm, Closed Fist, Peace Sign, and Wrist Tilt.'}
                  </p>
                </div>
              )}
            </div>

            <div className="mt-4 grid grid-cols-3 gap-4 text-xs">
              <div>
                <p className="text-stone-500 dark:text-slate-400">Detected Action</p>
                <p className="mt-1 font-display text-sm font-bold text-stone-900 dark:text-slate-100">
                  {state.gestureLabel}
                </p>
              </div>
              <div>
                <p className="text-stone-500 dark:text-slate-400">Fingers Extended</p>
                <p className="mt-1 font-mono-nums text-sm font-bold text-stone-900 dark:text-slate-100">
                  {state.handDetected ? state.fingerCount : '—'}
                </p>
              </div>
              <div>
                <p className="text-stone-500 dark:text-slate-400">Wrist Tilt</p>
                <div className="mt-2 h-2 w-full rounded-full bg-stone-200 dark:bg-slate-800 relative">
                  <div
                    className="absolute top-1/2 -translate-y-1/2 h-3.5 w-3.5 -ml-1.5 rounded-full bg-orange-500 transition-all duration-75"
                    style={{ left: `${tiltPercent}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Complete Keyboard Reference Table */}
          <div className="lg:col-span-6 rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 overflow-hidden">
            <div className="flex items-center gap-2 px-6 py-5 border-b border-stone-200 dark:border-slate-800">
              <Keyboard className="w-5 h-5 text-orange-600 dark:text-orange-400" />
              <h2 className="font-display text-xl font-bold text-stone-900 dark:text-slate-100">
                Complete keyboard bindings
              </h2>
            </div>

            <div className="divide-y divide-stone-100 dark:divide-slate-800/80">
              {SHORTCUTS.map((row) => (
                <div
                  key={row.key}
                  className="flex items-center justify-between gap-4 px-6 py-3.5 text-sm"
                >
                  <span className="text-stone-600 dark:text-slate-300">{row.action}</span>
                  <kbd className="font-mono-nums text-xs font-bold text-stone-900 dark:text-slate-100 rounded-md border border-stone-300 dark:border-slate-700 bg-stone-100 dark:bg-slate-950 px-2.5 py-1 whitespace-nowrap shrink-0">
                    {row.key}
                  </kbd>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Core Gameplay Rules */}
        <section className="mt-14 grid grid-cols-1 md:grid-cols-3 gap-8 border-t border-stone-200 dark:border-slate-800 pt-10">
          <div>
            <h3 className="font-display text-base font-bold text-stone-900 dark:text-slate-100">
              01. Watch your fuel gauge
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-stone-600 dark:text-slate-400">
              Gas and boost steadily consume fuel. A warning beep plays under 22%. Grab red jerry
              cans spaced along every stage to refill to 100%.
            </p>
          </div>
          <div>
            <h3 className="font-display text-base font-bold text-stone-900 dark:text-slate-100">
              02. Earn flips, protect the helmet
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-stone-600 dark:text-slate-400">
              Full airborne rotations award +15 bonus coins and recharge 35% boost. Avoid landing
              upside down on the driver head or the run ends.
            </p>
          </div>
          <div>
            <h3 className="font-display text-base font-bold text-stone-900 dark:text-slate-100">
              03. Track lighting & grip tips
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-stone-600 dark:text-slate-400">
              Keep your hand well-lit against a plain background. On Arctic Ridge, ease off full gas
              so tires keep grip on icy slopes.
            </p>
          </div>
        </section>
      </main>

      <Footer onNavigate={onNavigate} />
    </div>
  );
}
