import { Github, Linkedin, Mail } from 'lucide-react';
import { soundEngine } from '../game/audio.ts';
import type { PageId } from '../types/game.ts';

export const LINKEDIN_URL = 'https://www.linkedin.com/in/panth-shah-445144389';
export const GITHUB_URL = 'https://github.com/PanthShah2007';
export const EMAIL_ADDRESS = 'panthshah2007@gmail.com';

interface FooterProps {
  onNavigate: (page: PageId) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const go = (page: PageId) => {
    soundEngine.playClick();
    onNavigate(page);
  };

  return (
    <footer className="border-t border-stone-200 dark:border-slate-800 bg-stone-100/70 dark:bg-slate-950">
      <div className="mx-auto max-w-6xl px-6 py-10">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-8 border-b border-stone-200 dark:border-slate-800">
          <div>
            <p className="font-display text-lg font-extrabold text-stone-900 dark:text-slate-100">
              CrestGrip
            </p>
            <p className="mt-1 text-xs text-stone-600 dark:text-slate-400">
              Created by Panth Shah · Hand-tracked physics hill climb racer
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs font-medium">
            <a
              href={LINKEDIN_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 text-stone-700 dark:text-slate-200 hover:border-orange-500 transition-colors"
            >
              <Linkedin className="w-3.5 h-3.5" />
              LinkedIn
            </a>
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 text-stone-700 dark:text-slate-200 hover:border-orange-500 transition-colors"
            >
              <Github className="w-3.5 h-3.5" />
              GitHub
            </a>
            <a
              href={`mailto:${EMAIL_ADDRESS}`}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 text-stone-700 dark:text-slate-200 hover:border-orange-500 transition-colors"
            >
              <Mail className="w-3.5 h-3.5" />
              {EMAIL_ADDRESS}
            </a>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 text-xs text-stone-500 dark:text-slate-500">
          <div className="flex flex-wrap items-center gap-5">
            <button type="button" onClick={() => go('home')} className="hover:text-stone-900 dark:hover:text-slate-200">
              Home
            </button>
            <button type="button" onClick={() => go('controls')} className="hover:text-stone-900 dark:hover:text-slate-200">
              Controls
            </button>
            <button type="button" onClick={() => go('garage')} className="hover:text-stone-900 dark:hover:text-slate-200">
              Garage
            </button>
            <button type="button" onClick={() => go('scores')} className="hover:text-stone-900 dark:hover:text-slate-200">
              My Scores
            </button>
            <button type="button" onClick={() => go('profile')} className="hover:text-stone-900 dark:hover:text-slate-200">
              Profile
            </button>
          </div>
          <p>React · TypeScript · MediaPipe · Node · Express · MongoDB</p>
        </div>
      </div>
    </footer>
  );
}
