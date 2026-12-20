import { useMemo, useState } from 'react';
import { ArrowRight, Coins, Lock, Wrench } from 'lucide-react';
import { Footer } from '../components/Footer.tsx';
import { VehiclePreviewSvg } from '../components/VehiclePreviewSvg.tsx';
import { soundEngine } from '../game/audio.ts';
import { STAGE_LIST } from '../game/stages.ts';
import {
  MAX_UPGRADE_LEVEL,
  VEHICLE_CATEGORIES,
  VEHICLE_LIST,
  VEHICLES,
  getUpgradeCost,
} from '../game/vehicles.ts';
import type {
  PageId,
  PlayerProgress,
  StageId,
  StageSpec,
  UpgradeLevels,
  VehicleCategory,
  VehicleId,
} from '../types/game.ts';

interface GaragePageProps {
  progress: PlayerProgress;
  onUpdateProgress: (updater: (prev: PlayerProgress) => PlayerProgress) => void;
  onNavigate: (page: PageId) => void;
}

const UPGRADE_ROWS: Array<{ key: keyof UpgradeLevels; label: string; desc: string }> = [
  { key: 'engine', label: 'Engine', desc: 'Higher torque and top climbing speed.' },
  { key: 'suspension', label: 'Suspension', desc: 'Smoother landings and wheel travel.' },
  { key: 'tires', label: 'Tires & Grip', desc: 'Better mid-air pitch and slope bite.' },
  { key: 'fuel', label: 'Fuel Tank', desc: 'Larger capacity and slower burn rate.' },
];

function StageArtwork({ stage }: { stage: StageSpec }) {
  const pal = stage.lightPalette;
  return (
    <div
      className="relative h-full w-full overflow-hidden"
      style={{ background: `linear-gradient(180deg, ${pal.skyTop}, ${pal.skyBottom})` }}
    >
      <svg
        viewBox="0 0 320 180"
        preserveAspectRatio="xMidYMax slice"
        className="h-full w-full"
        aria-hidden="true"
      >
        {pal.rainbow && (
          <g fill="none" strokeWidth="6" opacity="0.55">
            <path d="M25 140 A135 120 0 0 1 295 140" stroke="#EF4444" />
            <path d="M31 140 A129 114 0 0 1 289 140" stroke="#F59E0B" />
            <path d="M37 140 A123 108 0 0 1 283 140" stroke="#FACC15" />
            <path d="M43 140 A117 102 0 0 1 277 140" stroke="#22C55E" />
            <path d="M49 140 A111 96 0 0 1 271 140" stroke="#38BDF8" />
          </g>
        )}
        <circle cx="242" cy="52" r="24" fill={pal.sunColor} />
        <circle cx="242" cy="52" r="38" fill={pal.sunGlow} />
        <path
          d="M0 130 Q80 90 165 118 T320 105 L320 180 L0 180 Z"
          fill={pal.farHill}
          opacity="0.9"
        />
        <path
          d="M0 146 Q95 108 190 138 T320 124 L320 180 L0 180 Z"
          fill={pal.midHill}
        />
        <path
          d="M0 156 Q85 130 160 150 T320 140 L320 180 L0 180 Z"
          fill={pal.groundFill}
        />
        <path
          d="M0 156 Q85 130 160 150 T320 140"
          fill="none"
          stroke={pal.surfaceLip}
          strokeWidth="6"
        />
        {stage.propStyle === 'lollipop' && (
          <g>
            <rect x="64" y="114" width="4" height="32" fill="#FFFFFF" />
            <circle cx="66" cy="110" r="10" fill={pal.propColor} />
            <circle cx="66" cy="110" r="5" fill="#FEF08A" />
          </g>
        )}
        {stage.propStyle === 'crystal' && (
          <polygon points="74,146 84,114 96,144" fill={pal.propColor} opacity="0.9" />
        )}
        {stage.propStyle === 'palm' && (
          <g>
            <path d="M68 148 Q74 122 82 108" stroke="#78350F" strokeWidth="5" fill="none" />
            <path d="M82 108 Q64 102 58 112" stroke={pal.propColor} strokeWidth="5" fill="none" />
            <path d="M82 108 Q98 100 106 112" stroke={pal.propColor} strokeWidth="5" fill="none" />
          </g>
        )}
        {stage.propStyle === 'pine' && (
          <polygon points="62,146 76,106 90,146" fill={pal.propColor} />
        )}
        {stage.propStyle === 'bamboo' && (
          <g stroke={pal.propColor} strokeWidth="5">
            <line x1="68" y1="148" x2="68" y2="96" />
            <line x1="82" y1="146" x2="82" y2="104" />
          </g>
        )}
        {stage.propStyle === 'lantern' && (
          <g>
            <line x1="74" y1="148" x2="74" y2="112" stroke="#1F2937" strokeWidth="4" />
            <circle cx="74" cy="110" r="9" fill={pal.propColor} />
          </g>
        )}
        {stage.propStyle === 'block' && (
          <g>
            <rect x="56" y="124" width="22" height="22" rx="3" fill={pal.propColor} />
            <rect x="80" y="132" width="18" height="18" rx="3" fill="#EF4444" />
          </g>
        )}
      </svg>
    </div>
  );
}

export function GaragePage({ progress, onUpdateProgress, onNavigate }: GaragePageProps) {
  const [failedStageImgs, setFailedStageImgs] = useState<Record<string, boolean>>({});
  const [category, setCategory] = useState<VehicleCategory | 'all'>('all');

  const selectedVehicle = VEHICLES[progress.selectedVehicle] ?? VEHICLE_LIST[0];
  const upgrades: UpgradeLevels = progress.upgrades[selectedVehicle.id] ?? {
    engine: 1,
    suspension: 1,
    tires: 1,
    fuel: 1,
  };

  const filteredVehicles = useMemo(
    () =>
      category === 'all'
        ? VEHICLE_LIST
        : VEHICLE_LIST.filter((v) => v.category === category),
    [category]
  );

  const handleVehicleClick = (id: VehicleId) => {
    const spec = VEHICLES[id];
    if (!spec) return;
    const owned = progress.unlockedVehicles.includes(id);
    if (owned) {
      soundEngine.playClick();
      onUpdateProgress((prev) => ({ ...prev, selectedVehicle: id }));
      return;
    }
    if (progress.totalCoins >= spec.unlockCost) {
      soundEngine.playUpgrade();
      onUpdateProgress((prev) => ({
        ...prev,
        totalCoins: prev.totalCoins - spec.unlockCost,
        unlockedVehicles: [...prev.unlockedVehicles, id],
        selectedVehicle: id,
      }));
    }
  };

  const handleUpgrade = (key: keyof UpgradeLevels) => {
    const level = upgrades[key];
    if (level >= MAX_UPGRADE_LEVEL) return;
    const cost = getUpgradeCost(level - 1);
    if (progress.totalCoins < cost) return;
    soundEngine.playUpgrade();
    onUpdateProgress((prev) => {
      const current = prev.upgrades[prev.selectedVehicle] ?? {
        engine: 1,
        suspension: 1,
        tires: 1,
        fuel: 1,
      };
      return {
        ...prev,
        totalCoins: prev.totalCoins - cost,
        upgrades: {
          ...prev.upgrades,
          [prev.selectedVehicle]: {
            ...current,
            [key]: level + 1,
          },
        },
      };
    });
  };

  const handleRaceStage = (stageId: StageId) => {
    soundEngine.playClick();
    onUpdateProgress((prev) => ({ ...prev, selectedStage: stageId }));
    onNavigate('game');
  };

  return (
    <div className="w-full">
      <main className="mx-auto max-w-6xl px-6 py-12 lg:py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-8">
          <div>
            <p className="text-sm font-medium text-orange-600 dark:text-orange-400 mb-2">
              Garage & Worlds
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-stone-900 dark:text-slate-100">
              {VEHICLE_LIST.length} vehicles & {STAGE_LIST.length} maps
            </h1>
            <p className="mt-1.5 text-sm text-stone-600 dark:text-slate-400">
              Unlocked {progress.unlockedVehicles.length} of {VEHICLE_LIST.length} rides
            </p>
          </div>

          <div className="inline-flex items-center gap-2 rounded-lg border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-2.5 font-mono-nums text-sm font-bold self-start sm:self-auto">
            <Coins className="w-4 h-4 text-amber-500" />
            <span>{progress.totalCoins.toLocaleString()} coins</span>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="mb-7 flex flex-wrap gap-2">
          {VEHICLE_CATEGORIES.map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setCategory(cat.id);
                }}
                className={`h-9 rounded-lg border px-4 text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'border-orange-500 bg-orange-600 text-white'
                    : 'border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-stone-700 dark:text-slate-300 hover:border-orange-400'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Vehicles Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filteredVehicles.map((v) => {
            const owned = progress.unlockedVehicles.includes(v.id);
            const active = v.id === selectedVehicle.id;
            const canAfford = progress.totalCoins >= v.unlockCost;
            return (
              <div
                key={v.id}
                className={`flex flex-col rounded-xl border p-4 transition-colors ${
                  active
                    ? 'border-orange-500 bg-orange-500/[0.06]'
                    : 'border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900/75'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-stone-500 dark:text-slate-400 truncate">
                      {v.categoryLabel}
                    </p>
                    <h2 className="font-display text-lg font-bold text-stone-900 dark:text-slate-100 truncate">
                      {v.name}
                    </h2>
                  </div>
                  {active && (
                    <span className="text-[11px] font-semibold text-orange-600 dark:text-orange-400 shrink-0">
                      Active
                    </span>
                  )}
                  {!owned && <Lock className="w-4 h-4 text-stone-400 shrink-0" />}
                </div>

                <div className="my-3 rounded-lg bg-stone-100 dark:bg-slate-950/70 p-2 text-stone-900 dark:text-slate-100">
                  <VehiclePreviewSvg
                    bodyStyle={v.bodyStyle}
                    accentColor={v.accentColor}
                    bodyColor={v.bodyColor}
                    stripeColor={v.stripeColor}
                    className="w-full h-20"
                  />
                </div>

                <p className="text-xs leading-relaxed text-stone-600 dark:text-slate-300 mb-3 line-clamp-2">
                  {v.description}
                </p>

                {/* Rating bars */}
                <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[10px] mb-4">
                  {(
                    [
                      ['Speed', v.ratings.speed],
                      ['Climb', v.ratings.climb],
                      ['Stability', v.ratings.stability],
                      ['Fuel', v.ratings.fuel],
                    ] as const
                  ).map(([label, val]) => (
                    <div key={label}>
                      <div className="flex justify-between text-stone-500 dark:text-slate-400 mb-0.5">
                        <span>{label}</span>
                        <span className="font-mono-nums">{val}</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-stone-200 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${val}%`, backgroundColor: v.accentColor }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => handleVehicleClick(v.id)}
                  disabled={!owned && !canAfford}
                  className={`mt-auto h-9 w-full rounded-lg text-xs font-semibold transition-colors disabled:opacity-45 ${
                    active
                      ? 'bg-orange-600 text-white'
                      : owned
                        ? 'border border-stone-300 dark:border-slate-700 hover:bg-stone-100 dark:hover:bg-slate-800 text-stone-800 dark:text-slate-100'
                        : 'bg-stone-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90'
                  }`}
                >
                  {active
                    ? 'Selected Ride'
                    : owned
                      ? 'Select Ride'
                      : `Unlock · ${v.unlockCost.toLocaleString()}c`}
                </button>
              </div>
            );
          })}
        </div>

        {/* Upgrade Tuner for Selected Vehicle */}
        <section className="mt-12 rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div className="flex items-center gap-2.5">
              <Wrench className="w-5 h-5 text-orange-600 dark:text-orange-400" />
              <div>
                <h2 className="font-display text-xl font-bold text-stone-900 dark:text-slate-100">
                  Tune {selectedVehicle.name}
                </h2>
                <p className="text-xs text-stone-500 dark:text-slate-400">
                  Upgrades save automatically for this vehicle.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onNavigate('game');
              }}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-orange-600 px-5 text-xs font-semibold text-white hover:bg-orange-500"
            >
              Drive {selectedVehicle.name}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {UPGRADE_ROWS.map(({ key, label, desc }) => {
              const level = upgrades[key];
              const maxed = level >= MAX_UPGRADE_LEVEL;
              const cost = getUpgradeCost(level - 1);
              const canBuy = progress.totalCoins >= cost;
              return (
                <div
                  key={key}
                  className="flex flex-col rounded-xl border border-stone-200 dark:border-slate-800 bg-stone-50 dark:bg-slate-950 p-4"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-display text-sm font-bold">{label}</span>
                    <span className="font-mono-nums text-xs text-stone-500 dark:text-slate-400">
                      Lv {level}/{MAX_UPGRADE_LEVEL}
                    </span>
                  </div>
                  <p className="text-xs text-stone-500 dark:text-slate-400 mb-3">{desc}</p>
                  <div className="flex gap-1 mb-4">
                    {Array.from({ length: MAX_UPGRADE_LEVEL }).map((_, idx) => (
                      <div
                        key={idx}
                        className={`h-1.5 flex-1 rounded-full ${
                          idx < level ? 'bg-orange-500' : 'bg-stone-200 dark:bg-slate-800'
                        }`}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    disabled={maxed || !canBuy}
                    onClick={() => handleUpgrade(key)}
                    className="mt-auto h-9 rounded-lg border border-stone-300 dark:border-slate-700 text-xs font-semibold hover:border-orange-500 disabled:opacity-50 transition-colors"
                  >
                    {maxed ? 'Max Level' : `Upgrade · ${cost.toLocaleString()} coins`}
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* 18 Maps Selection */}
        <section className="mt-14">
          <div className="mb-7">
            <p className="text-sm font-medium text-orange-600 dark:text-orange-400 mb-1.5">
              18 Playable Worlds
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-stone-900 dark:text-slate-100">
              Choose a map & beat all 20 levels
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {STAGE_LIST.map((stage) => {
              const best = progress.bestDistances[stage.id] ?? 0;
              const unlockedLv = progress.stageLevelsUnlocked[stage.id] ?? 1;
              const showPhoto = Boolean(stage.image) && !failedStageImgs[stage.id];
              return (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => handleRaceStage(stage.id)}
                  className="group text-left overflow-hidden rounded-xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-orange-500/70 transition-colors"
                >
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-stone-800">
                    {showPhoto ? (
                      <img
                        src={stage.image}
                        alt={`${stage.name} map preview`}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedStageImgs((prev) => ({ ...prev, [stage.id]: true }))
                        }
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="h-full w-full transition-transform duration-300 group-hover:scale-[1.03]">
                        <StageArtwork stage={stage} />
                      </div>
                    )}
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                    <div className="absolute bottom-3.5 left-4 right-4 flex items-end justify-between text-white">
                      <div className="min-w-0 pr-2">
                        <p className="font-display text-lg font-bold truncate">{stage.name}</p>
                        <p className="font-mono-nums text-[11px] text-stone-200">
                          Lv {unlockedLv}/20 · Best {best}m · {(stage.gravity / 980).toFixed(2)}g
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-orange-300 shrink-0">
                        Play
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </main>

      <Footer onNavigate={onNavigate} />
    </div>
  );
}
