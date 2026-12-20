import { useState } from 'react';
import {
  Car,
  Gamepad2,
  Home,
  Menu,
  Moon,
  Music,
  Play,
  Sun,
  Trophy,
  User,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { MUSIC_TRACKS, soundEngine } from '../game/audio.ts';
import type { MusicVibe, PageId } from '../types/game.ts';

interface NavbarProps {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  musicVibe: MusicVibe;
  onChangeMusicVibe: (vibe: MusicVibe) => void;
}

const INDEX_ITEMS: Array<{
  id: PageId;
  label: string;
  desc: string;
  Icon: typeof Home;
}> = [
  { id: 'home', label: 'Home', desc: 'Welcome & animated launch', Icon: Home },
  { id: 'game', label: 'Play Game', desc: 'Levels, maps & hand racing', Icon: Play },
  { id: 'controls', label: 'Controls', desc: 'Hand gestures & keyboard keys', Icon: Gamepad2 },
  { id: 'garage', label: 'Garage', desc: '28 cars, upgrades & 18 maps', Icon: Car },
  { id: 'scores', label: 'My Scores', desc: 'Personal records & run history', Icon: Trophy },
  { id: 'profile', label: 'Profile', desc: 'Avatar, bio & Panth Shah', Icon: User },
];


export function Navbar({
  activePage,
  onNavigate,
  theme,
  onToggleTheme,
  soundEnabled,
  onToggleSound,
  musicVibe,
  onChangeMusicVibe,
}: NavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const handleNav = (page: PageId) => {
    soundEngine.playClick();
    setMenuOpen(false);
    onNavigate(page);
  };

  return (
    <>
      <header className="sticky top-0 z-30 w-full border-b border-stone-200/80 dark:border-slate-800/80 bg-[#F7F6F2]/92 dark:bg-[#0B0E11]/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 h-16">
          {/* Left: 3-line Index Menu button + Single wordmark */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setMenuOpen(true);
              }}
              aria-label="Open page index menu"
              title="Menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-stone-800 dark:text-slate-100 hover:border-orange-500 transition-colors shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => handleNav('home')}
              className="font-display text-xl font-extrabold tracking-tight text-stone-900 dark:text-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
            >
              CrestGrip
            </button>
          </div>

          {/* Center: Clean single-line links on desktop */}
          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium" aria-label="Primary navigation">
            {INDEX_ITEMS.filter((i) => i.id !== 'game').map((item) => {
              const active = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`relative py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-orange-600 dark:text-orange-400 font-semibold'
                      : 'text-stone-600 dark:text-slate-400 hover:text-stone-900 dark:hover:text-slate-100'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute inset-x-0 -bottom-[21px] h-[2px] bg-orange-600 dark:bg-orange-400" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right: Sound, Theme, Play CTA */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleSound}
              aria-label={soundEnabled ? 'Mute sound' : 'Enable sound'}
              title="Sound FX & Music"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-stone-700 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors shrink-0"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onToggleTheme();
              }}
              aria-label="Toggle theme"
              title="Light / Dark Theme"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-stone-700 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors shrink-0"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => handleNav('game')}
              className="inline-flex h-10 items-center justify-center rounded-lg bg-orange-600 px-5 text-sm font-semibold text-white hover:bg-orange-500 transition-colors whitespace-nowrap shrink-0"
            >
              Play Game
            </button>
          </div>
        </div>
      </header>

      {/* Slide-out 3-Line Index Drawer */}
      {menuOpen && (
        <div className="fixed inset-0 z-50 flex">
          <button
            type="button"
            aria-label="Close menu backdrop"
            onClick={() => setMenuOpen(false)}
            className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
          />
          <aside
            className="relative z-10 flex h-full w-80 max-w-[85vw] flex-col border-r border-stone-200 dark:border-slate-800 bg-[#F7F6F2] dark:bg-[#0B0E11] p-6 shadow-2xl overflow-y-auto"
            aria-label="Site Index Menu"
          >
            <div className="flex items-center justify-between pb-5 border-b border-stone-200 dark:border-slate-800">
              <div>
                <p className="font-display text-2xl font-extrabold">CrestGrip</p>
                <p className="text-xs text-stone-500 dark:text-slate-400">Page Index</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setMenuOpen(false);
                }}
                aria-label="Close menu"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-stone-300 dark:border-slate-700 hover:bg-stone-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <nav className="mt-5 flex flex-col gap-1.5">
              {INDEX_ITEMS.map(({ id, label, desc, Icon }) => {
                const active = activePage === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleNav(id)}
                    className={`flex items-center gap-3.5 rounded-xl px-3.5 py-3 text-left transition-colors ${
                      active
                        ? 'bg-orange-600 text-white'
                        : 'hover:bg-stone-200/70 dark:hover:bg-slate-900 text-stone-800 dark:text-slate-200'
                    }`}
                  >
                    <Icon className="w-5 h-5 shrink-0" />
                    <div className="min-w-0">
                      <div className="font-display text-sm font-bold">{label}</div>
                      <div
                        className={`text-xs truncate ${
                          active ? 'text-orange-100' : 'text-stone-500 dark:text-slate-400'
                        }`}
                      >
                        {desc}
                      </div>
                    </div>
                  </button>
                );
              })}
            </nav>

            {/* 10 Gen-Z Music Tracks selector inside drawer */}
            <div className="mt-auto pt-6 border-t border-stone-200 dark:border-slate-800">
              <div className="flex items-center justify-between text-xs font-semibold text-stone-600 dark:text-slate-300 mb-2.5">
                <span className="inline-flex items-center gap-2">
                  <Music className="w-3.5 h-3.5 text-orange-500" />
                  Gen-Z Driving Beats
                </span>
                <span className="font-mono-nums text-[10px] opacity-65">10 tracks</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 max-h-56 overflow-y-auto pr-0.5">
                {MUSIC_TRACKS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onChangeMusicVibe(opt.id);
                    }}
                    className={`flex flex-col items-start rounded-lg border px-2.5 py-1.5 text-left transition-colors ${
                      musicVibe === opt.id
                        ? 'border-orange-500 bg-orange-500/15 text-orange-600 dark:text-orange-400'
                        : 'border-stone-300 dark:border-slate-700 text-stone-600 dark:text-slate-300 hover:border-stone-400 dark:hover:border-slate-500'
                    }`}
                  >
                    <span className="text-[11px] font-semibold leading-tight truncate w-full">
                      {opt.label}
                    </span>
                    <span className="font-mono-nums text-[9px] opacity-70">
                      {opt.bpm === '—' ? 'Silent' : `${opt.bpm} BPM`}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
