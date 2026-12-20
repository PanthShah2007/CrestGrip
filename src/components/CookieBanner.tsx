import { Cookie } from 'lucide-react';
import type { CookieChoice } from '../types/game.ts';

interface CookieBannerProps {
  onChoose: (choice: Exclude<CookieChoice, null>) => void;
}

export function CookieBanner({ onChoose }: CookieBannerProps) {
  return (
    <div
      className="fixed bottom-4 inset-x-4 z-40 mx-auto max-w-3xl rounded-2xl border border-stone-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 p-5 shadow-2xl backdrop-blur-md"
      role="dialog"
      aria-label="Cookie preferences"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <Cookie className="w-5 h-5 text-orange-600 dark:text-orange-400 mt-0.5 shrink-0" />
          <div>
            <p className="font-display text-sm font-bold text-stone-900 dark:text-slate-100">
              Cookies & Local Storage
            </p>
            <p className="mt-1 text-xs leading-relaxed text-stone-600 dark:text-slate-300 max-w-md">
              CrestGrip uses local browser storage and essential cookies to remember your theme,
              selected driver avatar, garage upgrades, sound settings, and personal score history.
              Webcam video is processed locally and never uploaded.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onChoose('essential')}
            className="inline-flex h-10 items-center justify-center rounded-lg border border-stone-300 dark:border-slate-700 bg-transparent px-4 text-xs font-semibold text-stone-700 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            Essential Only
          </button>
          <button
            type="button"
            onClick={() => onChoose('all')}
            className="inline-flex h-10 items-center justify-center rounded-lg bg-orange-600 px-5 text-xs font-semibold text-white hover:bg-orange-500 transition-colors whitespace-nowrap shrink-0"
          >
            Accept All
          </button>
        </div>
      </div>
    </div>
  );
}
