import { useMemo, useState } from 'react';
import { ArrowRight, Trash2 } from 'lucide-react';
import { Footer } from '../components/Footer.tsx';
import { soundEngine } from '../game/audio.ts';
import { AVATARS } from '../game/avatars.ts';
import { STAGE_LIST, STAGES } from '../game/stages.ts';
import { VEHICLES } from '../game/vehicles.ts';
import type { PageId, PlayerProgress, StageId } from '../types/game.ts';

interface ScoresPageProps {
  progress: PlayerProgress;
  onDeleteRun: (runId: string) => void;
  onClearHistory: () => void;
  onNavigate: (page: PageId) => void;
}

export function ScoresPage({
  progress,
  onDeleteRun,
  onClearHistory,
  onNavigate,
}: ScoresPageProps) {
  const [stageFilter, setStageFilter] = useState<StageId | 'all'>('all');
  const [sortBy, setSortBy] = useState<'distance' | 'recent'>('distance');
  const [confirmClear, setConfirmClear] = useState(false);

  const activeAvatar = AVATARS[progress.avatarId] ?? AVATARS.rally;

  const filteredRuns = useMemo(() => {
    const items = progress.runHistory.filter((run) =>
      stageFilter === 'all' ? true : run.stage === stageFilter
    );
    return items.sort((a, b) => {
      if (sortBy === 'distance') {
        return b.distance - a.distance || new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [progress.runHistory, stageFilter, sortBy]);

  const totalFlips = useMemo(
    () => progress.runHistory.reduce((sum, r) => sum + r.flips, 0),
    [progress.runHistory]
  );
  const totalCoinsEarned = useMemo(
    () => progress.runHistory.reduce((sum, r) => sum + r.coins, 0),
    [progress.runHistory]
  );
  const totalLevelsCleared = useMemo(
    () =>
      Object.values(progress.stageLevelsUnlocked).reduce(
        (sum, unlocked) => sum + Math.max(0, unlocked - 1),
        0
      ),
    [progress.stageLevelsUnlocked]
  );

  // Show top 4 maps with best scores (or first 4 if none played yet)
  const featuredMaps = useMemo(() => {
    return [...STAGE_LIST]
      .sort(
        (a, b) => (progress.bestDistances[b.id] ?? 0) - (progress.bestDistances[a.id] ?? 0)
      )
      .slice(0, 4);
  }, [progress.bestDistances]);

  return (
    <div className="w-full">
      <main className="mx-auto max-w-6xl px-6 py-12 lg:py-16">
        {/* Driver Header Summary */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-8 border-b border-stone-200 dark:border-slate-800">
          <div className="flex items-center gap-4">
            <img
              src={activeAvatar.image}
              alt={`${progress.playerName} avatar`}
              referrerPolicy="no-referrer"
              className="h-16 w-16 rounded-full object-cover border-2 border-orange-500/80 shrink-0"
            />
            <div>
              <p className="text-xs font-medium text-orange-600 dark:text-orange-400">
                Personal Score History Only
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-stone-900 dark:text-slate-100">
                {progress.playerName}
              </h1>
              <p className="text-xs text-stone-500 dark:text-slate-400 mt-0.5">
                {progress.handle} · {progress.runHistory.length} saved runs stored privately on this device
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onNavigate('game');
            }}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-orange-600 px-5 text-sm font-semibold text-white hover:bg-orange-500 whitespace-nowrap shrink-0 self-start md:self-auto"
          >
            Set New Record
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Top Personal Stage Records */}
        <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-4">
          {featuredMaps.map((stage) => (
            <div
              key={stage.id}
              className="rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5"
            >
              <p className="text-xs text-stone-500 dark:text-slate-400">{stage.name} Best</p>
              <p className="mt-1 font-mono-nums text-2xl font-bold text-stone-900 dark:text-slate-100">
                {(progress.bestDistances[stage.id] ?? 0).toLocaleString()}m
              </p>
              <p className="mt-1 text-[11px] font-mono-nums text-orange-600 dark:text-orange-400">
                Level {progress.stageLevelsUnlocked[stage.id] ?? 1}/20 unlocked
              </p>
            </div>
          ))}
        </div>

        {/* Lifetime Rollup */}
        <div className="mt-6 flex flex-wrap items-center gap-8 text-xs text-stone-600 dark:text-slate-400">
          <span>
            Saved Runs:{' '}
            <strong className="font-mono-nums text-stone-900 dark:text-slate-100">
              {progress.runHistory.length}
            </strong>
          </span>
          <span>
            Levels Cleared:{' '}
            <strong className="font-mono-nums text-emerald-600 dark:text-emerald-400">
              {totalLevelsCleared}
            </strong>
          </span>
          <span>
            Total Flips:{' '}
            <strong className="font-mono-nums text-stone-900 dark:text-slate-100">
              {totalFlips.toLocaleString()}
            </strong>
          </span>
          <span>
            Coins Earned:{' '}
            <strong className="font-mono-nums text-stone-900 dark:text-slate-100">
              {totalCoinsEarned.toLocaleString()}
            </strong>
          </span>
        </div>

        {/* Filters & Clear Action */}
        <div className="mt-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-5">
          <div className="flex items-center gap-1 overflow-x-auto rounded-lg bg-stone-200/70 dark:bg-slate-900 p-1 max-w-full">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setStageFilter('all');
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                stageFilter === 'all'
                  ? 'bg-white dark:bg-slate-800 text-stone-900 dark:text-slate-100 shadow-sm'
                  : 'text-stone-600 dark:text-slate-400 hover:text-stone-900 dark:hover:text-slate-100'
              }`}
            >
              All 18 Maps
            </button>
            {STAGE_LIST.map((stage) => {
              const active = stageFilter === stage.id;
              return (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setStageFilter(stage.id);
                  }}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white dark:bg-slate-800 text-stone-900 dark:text-slate-100 shadow-sm'
                      : 'text-stone-600 dark:text-slate-400 hover:text-stone-900 dark:hover:text-slate-100'
                  }`}
                >
                  {stage.name}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="inline-flex rounded-lg bg-stone-200/70 dark:bg-slate-900 p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setSortBy('distance');
                }}
                className={`px-3 py-1.5 rounded-md ${
                  sortBy === 'distance'
                    ? 'bg-white dark:bg-slate-800 text-stone-900 dark:text-slate-100 shadow-sm'
                    : 'text-stone-600 dark:text-slate-400'
                }`}
              >
                Top Distance
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setSortBy('recent');
                }}
                className={`px-3 py-1.5 rounded-md ${
                  sortBy === 'recent'
                    ? 'bg-white dark:bg-slate-800 text-stone-900 dark:text-slate-100 shadow-sm'
                    : 'text-stone-600 dark:text-slate-400'
                }`}
              >
                Most Recent
              </button>
            </div>

            {progress.runHistory.length > 0 && !confirmClear && (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="h-9 rounded-lg border border-stone-300 dark:border-slate-700 px-3 text-xs font-semibold text-stone-600 dark:text-slate-300 hover:border-red-500 hover:text-red-500 transition-colors"
              >
                Clear History
              </button>
            )}
            {confirmClear && (
              <div className="inline-flex items-center gap-2 text-xs">
                <span className="text-red-600 dark:text-red-400 font-medium">Delete all runs?</span>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onClearHistory();
                    setConfirmClear(false);
                  }}
                  className="h-8 rounded-md bg-red-600 px-3 font-semibold text-white"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="h-8 rounded-md border border-stone-300 dark:border-slate-700 px-2.5"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>

        {/* History Table */}
        <div className="overflow-x-auto rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900/75">
          <table className="w-full text-left border-collapse min-w-[740px]">
            <thead>
              <tr className="border-b border-stone-200 dark:border-slate-800 text-xs font-semibold text-stone-500 dark:text-slate-400">
                <th className="py-3.5 px-5">#</th>
                <th className="py-3.5 px-5">Driver</th>
                <th className="py-3.5 px-5">Map</th>
                <th className="py-3.5 px-5">Level</th>
                <th className="py-3.5 px-5">Car</th>
                <th className="py-3.5 px-5">Control</th>
                <th className="py-3.5 px-5 text-right">Flips</th>
                <th className="py-3.5 px-5 text-right">Coins</th>
                <th className="py-3.5 px-5 text-right">Distance</th>
                <th className="py-3.5 px-5 text-right">Date</th>
                <th className="py-3.5 px-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-slate-800/80 text-sm">
              {filteredRuns.length === 0 ? (
                <tr>
                  <td
                    colSpan={11}
                    className="py-14 px-6 text-center text-stone-500 dark:text-slate-400"
                  >
                    No personal runs saved for this filter yet. Every completed race is added to
                    your personal history automatically.
                  </td>
                </tr>
              ) : (
                filteredRuns.map((run, idx) => {
                  const runAvatar = AVATARS[run.avatarId] ?? activeAvatar;
                  const stageName = STAGES[run.stage]?.name ?? run.stage;
                  const vehicleName = VEHICLES[run.vehicle]?.name ?? run.vehicle;
                  const levelLabel = run.level && run.level > 0 ? `Lv ${run.level}` : 'Endless';
                  const dateLabel = new Date(run.createdAt).toLocaleDateString(undefined, {
                    month: 'short',
                    day: 'numeric',
                  });

                  return (
                    <tr
                      key={run.id}
                      className="hover:bg-stone-50 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3.5 px-5 font-mono-nums text-xs text-stone-500 dark:text-slate-400">
                        {idx + 1}
                      </td>
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={runAvatar.image}
                            alt={run.playerName}
                            referrerPolicy="no-referrer"
                            className="h-7 w-7 rounded-full object-cover border border-stone-300 dark:border-slate-700"
                          />
                          <span className="font-semibold text-stone-900 dark:text-slate-100">
                            {run.playerName}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-5 text-stone-600 dark:text-slate-300 whitespace-nowrap">
                        {stageName}
                      </td>
                      <td className="py-3.5 px-5 text-xs font-mono-nums whitespace-nowrap">
                        <span
                          className={
                            run.reason === 'LEVEL_CLEAR'
                              ? 'font-bold text-emerald-600 dark:text-emerald-400'
                              : 'text-stone-500 dark:text-slate-400'
                          }
                        >
                          {levelLabel}
                          {run.reason === 'LEVEL_CLEAR' ? ' ✓' : ''}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-stone-600 dark:text-slate-300 whitespace-nowrap">
                        {vehicleName}
                      </td>
                      <td className="py-3.5 px-5 text-stone-500 dark:text-slate-400 capitalize text-xs">
                        {run.controlMode}
                      </td>
                      <td className="py-3.5 px-5 text-right font-mono-nums text-stone-600 dark:text-slate-300">
                        {run.flips}
                      </td>
                      <td className="py-3.5 px-5 text-right font-mono-nums text-stone-600 dark:text-slate-300">
                        {run.coins.toLocaleString()}
                      </td>
                      <td className="py-3.5 px-5 text-right font-mono-nums font-bold text-orange-600 dark:text-orange-400">
                        {run.distance.toLocaleString()}m
                      </td>
                      <td className="py-3.5 px-5 text-right text-xs text-stone-500 dark:text-slate-400 whitespace-nowrap">
                        {dateLabel}
                      </td>
                      <td className="py-3.5 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            onDeleteRun(run.id);
                          }}
                          aria-label="Delete run from history"
                          className="p-1.5 text-stone-400 hover:text-red-500 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </main>

      <Footer onNavigate={onNavigate} />
    </div>
  );
}
