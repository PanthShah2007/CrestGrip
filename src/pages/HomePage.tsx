import { useState } from 'react';
import { ArrowRight, Github, Linkedin, Mail, Mountain, Music } from 'lucide-react';
import { soundEngine } from '../game/audio.ts';
import { AVATARS } from '../game/avatars.ts';
import { STAGE_LIST } from '../game/stages.ts';
import { VEHICLE_LIST, VEHICLES } from '../game/vehicles.ts';
import type { PageId, PlayerProgress } from '../types/game.ts';
import { EMAIL_ADDRESS, Footer, GITHUB_URL, LINKEDIN_URL } from '../components/Footer.tsx';

const HERO_IMAGE = '/src/assets/images/hero_hill_climb_1797749079908.jpg';

interface HomePageProps {
  progress: PlayerProgress;
  onNavigate: (page: PageId) => void;
}

export function HomePage({ progress, onNavigate }: HomePageProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const bestDistanceOverall = Math.max(0, ...Object.values(progress.bestDistances));
  const activeAvatar = AVATARS[progress.avatarId] ?? AVATARS.rally;
  const activeVehicle = VEHICLES[progress.selectedVehicle] ?? VEHICLE_LIST[0];

  const go = (page: PageId) => {
    soundEngine.playClick();
    onNavigate(page);
  };

  return (
    <div className="w-full">
      <main className="mx-auto max-w-6xl px-6 pt-12 pb-16 lg:pt-16 lg:pb-20">
        {/* Hero Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-center">
            <p className="text-sm font-medium text-orange-600 dark:text-orange-400 mb-3">
              CrestGrip · By Panth Shah
            </p>
            <h1 className="font-display text-[clamp(2.4rem,4.4vw,3.9rem)] font-extrabold leading-[1.06] tracking-tight text-stone-900 dark:text-slate-100">
              Hill climb racing controlled by your hands
            </h1>
            <p className="mt-5 text-base leading-relaxed text-stone-600 dark:text-slate-300 max-w-md">
              Jump into {VEHICLE_LIST.length} unlockable cars across {STAGE_LIST.length} uniquely
              illustrated maps with 20 challenging levels each, Gen-Z driving music, real webcam
              hand tracking, and full keyboard controls.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-5">
              <button
                type="button"
                onClick={() => go('game')}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-orange-600 px-6 text-sm font-semibold text-white hover:bg-orange-500 transition-colors whitespace-nowrap shrink-0"
              >
                Start Racing
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => go('controls')}
                className="text-sm font-semibold text-stone-700 dark:text-slate-300 hover:text-orange-600 dark:hover:text-orange-400 underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                Test hand gestures
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 relative min-h-[300px] lg:min-h-[430px] overflow-hidden rounded-xl border border-stone-200 dark:border-slate-800 bg-stone-900">
            {!heroImgFailed ? (
              <img
                src={HERO_IMAGE}
                alt="Red off-road rally jeep jumping over a sunlit hill crest"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-stone-800 via-stone-900 to-orange-950 p-8 text-center">
                <Mountain className="w-14 h-14 text-orange-400 mb-3" />
                <p className="font-display text-2xl font-bold text-white">CrestGrip</p>
              </div>
            )}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
            <div className="absolute bottom-5 left-6 right-6 flex flex-wrap items-end justify-between gap-4 text-white">
              <div>
                <p className="text-xs font-medium text-stone-200">
                  {VEHICLE_LIST.length} Cars · {STAGE_LIST.length} Maps · 20 Levels · +15 Flip Bonus
                </p>
                <p className="font-display text-lg font-bold">
                  Open palm gas · Fist brake · Peace boost
                </p>
              </div>
              <p className="font-mono-nums text-xs text-stone-200">
                Keys: A · D · Space · Q/E
              </p>
            </div>
          </div>
        </div>

        {/* Playful animated kids-friendly launch banner */}
        <div className="mt-10 relative overflow-hidden rounded-2xl border border-sky-200 dark:border-slate-800 bg-gradient-to-r from-sky-400 via-indigo-400 to-pink-400 dark:from-indigo-950 dark:via-purple-950 dark:to-slate-900 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 relative z-10 text-white">
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-200">
                <Music className="w-3.5 h-3.5" />
                Now Playing: Hyper-Pop · Night Phonk · Lo-Fi Beats
              </p>
              <h2 className="mt-1 font-display text-xl sm:text-2xl font-extrabold">
                Bright worlds made for big jumps & smiling flips
              </h2>
            </div>

            <div className="flex items-center gap-3">
              {/* Cute bouncing animated mini-car SVG */}
              <div className="hidden sm:block motion-safe:animate-bounce">
                <svg viewBox="0 0 110 56" className="w-24 h-12" aria-hidden="true">
                  <rect x="20" y="24" width="66" height="16" rx="5" fill="#EF4444" />
                  <path d="M36 24 L42 12 H68 L74 24 Z" fill="#FDE047" opacity="0.92" />
                  <circle cx="34" cy="42" r="10" fill="#18181B" />
                  <circle cx="34" cy="42" r="4" fill="#F8FAFC" />
                  <circle cx="72" cy="42" r="10" fill="#18181B" />
                  <circle cx="72" cy="42" r="4" fill="#F8FAFC" />
                </svg>
              </div>
              <button
                type="button"
                onClick={() => go('game')}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-white px-5 text-xs font-extrabold text-indigo-900 hover:bg-amber-100 transition-colors whitespace-nowrap"
              >
                Jump In Now
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Hairline summary strip */}
        <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-6 border-t border-b border-stone-200 dark:border-slate-800 py-6">
          <div className="flex items-center gap-3">
            <img
              src={activeAvatar.image}
              alt={`${progress.playerName} avatar`}
              referrerPolicy="no-referrer"
              className="h-11 w-11 rounded-full object-cover border border-stone-300 dark:border-slate-700 shrink-0"
            />
            <div className="min-w-0">
              <p className="text-xs text-stone-500 dark:text-slate-400">Active Driver</p>
              <p className="font-display text-sm font-bold text-stone-900 dark:text-slate-100 truncate">
                {progress.playerName}
              </p>
            </div>
          </div>

          <div>
            <p className="text-xs text-stone-500 dark:text-slate-400">Personal Best</p>
            <p className="mt-0.5 font-mono-nums text-2xl font-bold text-stone-900 dark:text-slate-100">
              {bestDistanceOverall}m
            </p>
          </div>

          <div>
            <p className="text-xs text-stone-500 dark:text-slate-400">Active Car</p>
            <p className="mt-0.5 font-display text-lg font-bold text-stone-900 dark:text-slate-100 truncate">
              {activeVehicle.name}
            </p>
          </div>

          <div>
            <p className="text-xs text-stone-500 dark:text-slate-400">Creator Links</p>
            <div className="mt-1.5 flex items-center gap-3.5 text-stone-600 dark:text-slate-300">
              <a
                href={LINKEDIN_URL}
                target="_blank"
                rel="noreferrer"
                aria-label="Panth Shah LinkedIn"
                className="hover:text-orange-600 dark:hover:text-orange-400 transition-colors"
              >
                <Linkedin className="w-4 h-4" />
              </a>
              <a
                href={GITHUB_URL}
                target="_blank"
                rel="noreferrer"
                aria-label="Panth Shah GitHub"
                className="hover:text-orange-600 dark:hover:text-orange-400 transition-colors"
              >
                <Github className="w-4 h-4" />
              </a>
              <a
                href={`mailto:${EMAIL_ADDRESS}`}
                aria-label="Email Panth Shah"
                className="hover:text-orange-600 dark:hover:text-orange-400 transition-colors"
              >
                <Mail className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>

        {/* Dedicated Pages Directory */}
        <section className="mt-14">
          <div className="mb-8">
            <p className="text-sm font-medium text-orange-600 dark:text-orange-400 mb-1.5">
              Explore Pages (or open the 3-line Menu)
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-stone-900 dark:text-slate-100">
              Everything organized on its own page
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <button
              type="button"
              onClick={() => go('controls')}
              className="group text-left rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-6 hover:border-orange-500/70 transition-colors"
            >
              <p className="text-xs font-medium text-stone-500 dark:text-slate-400">01 · Manual & Calibration</p>
              <h3 className="mt-1.5 font-display text-xl font-bold text-stone-900 dark:text-slate-100">
                Hand Gestures & Keyboard Controls
              </h3>
              <p className="mt-2 text-sm text-stone-600 dark:text-slate-300 leading-relaxed">
                See every hand sign paired with its keyboard operator and test your webcam live before racing.
              </p>
              <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-orange-600 dark:text-orange-400">
                Open Controls
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => go('garage')}
              className="group text-left rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-6 hover:border-orange-500/70 transition-colors"
            >
              <p className="text-xs font-medium text-stone-500 dark:text-slate-400">
                02 · {VEHICLE_LIST.length} Cars & {STAGE_LIST.length} Maps
              </p>
              <h3 className="mt-1.5 font-display text-xl font-bold text-stone-900 dark:text-slate-100">
                Garage Showroom ({progress.totalCoins.toLocaleString()} coins)
              </h3>
              <p className="mt-2 text-sm text-stone-600 dark:text-slate-300 leading-relaxed">
                Browse 4x4s, rally rails, motocross bikes, monster trucks, supercars, and fun karts, then race across 18 themed worlds.
              </p>
              <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-orange-600 dark:text-orange-400">
                Open Garage
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => go('scores')}
              className="group text-left rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-6 hover:border-orange-500/70 transition-colors"
            >
              <p className="text-xs font-medium text-stone-500 dark:text-slate-400">03 · Personal History Only</p>
              <h3 className="mt-1.5 font-display text-xl font-bold text-stone-900 dark:text-slate-100">
                My Top Scores & History ({progress.runHistory.length})
              </h3>
              <p className="mt-2 text-sm text-stone-600 dark:text-slate-300 leading-relaxed">
                Private log of your own best runs saved locally with level reached, distance, flips, coins, and air time.
              </p>
              <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-orange-600 dark:text-orange-400">
                Open My Scores
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => go('profile')}
              className="group text-left rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-6 hover:border-orange-500/70 transition-colors"
            >
              <p className="text-xs font-medium text-stone-500 dark:text-slate-400">04 · Avatar, Bio & Creator</p>
              <h3 className="mt-1.5 font-display text-xl font-bold text-stone-900 dark:text-slate-100">
                Driver Profile & Panth Shah
              </h3>
              <p className="mt-2 text-sm text-stone-600 dark:text-slate-300 leading-relaxed">
                Choose your racing avatar, customize your name and bio, and view direct links to Panth Shah on LinkedIn, GitHub, and email.
              </p>
              <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-orange-600 dark:text-orange-400">
                Open Profile
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </button>
          </div>
        </section>
      </main>

      <Footer onNavigate={onNavigate} />
    </div>
  );
}
