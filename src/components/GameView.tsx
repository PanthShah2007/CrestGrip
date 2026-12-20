import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  CameraOff,
  ChevronDown,
  ChevronUp,
  Coins,
  Flag,
  Flame,
  Fuel,
  Gauge,
  Keyboard,
  Lock,
  Moon,
  Music,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Sun,
  Trophy,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import { MUSIC_TRACKS, soundEngine } from '../game/audio.ts';
import { AVATARS } from '../game/avatars.ts';
import { HillClimbEngine } from '../game/physics.ts';
import {
  LEVEL_REWARD_COINS,
  LEVEL_TARGETS_METERS,
  MAX_LEVEL,
  STAGE_LIST,
  STAGES,
} from '../game/stages.ts';
import {
  MAX_UPGRADE_LEVEL,
  VEHICLE_LIST,
  VEHICLES,
  getEffectiveVehicle,
  getUpgradeCost,
} from '../game/vehicles.ts';
import { useHandGesture } from '../hooks/useHandGesture.ts';
import type {
  ControlMode,
  GamePhase,
  HudSnapshot,
  PageId,
  PlayerProgress,
  RunHistoryEntry,
  StageId,
  UpgradeLevels,
  VehicleId,
} from '../types/game.ts';
import { ClosedFistIcon, OpenPalmIcon, PeaceBoostIcon, WristTiltIcon } from './GestureIcons.tsx';

interface GameViewProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  progress: PlayerProgress;
  onUpdateProgress: (updater: (prev: PlayerProgress) => PlayerProgress) => void;
  onSyncScoreToServer: (payload: {
    playerName: string;
    stage: StageId;
    vehicle: VehicleId;
    distance: number;
    coins: number;
    flips: number;
    controlMode: ControlMode;
  }) => Promise<boolean>;
  onNavigate: (page: PageId) => void;
}

const INITIAL_HUD: HudSnapshot = {
  distance: 0,
  bestDistance: 0,
  targetDistance: 120,
  level: 1,
  speedKmh: 0,
  rpm: 0.15,
  fuel: 100,
  maxFuel: 100,
  boost: 100,
  coinsThisRun: 0,
  flips: 0,
  airTimeBest: 0,
  activeGas: false,
  activeBrake: false,
  activeBoost: false,
  gameOverReason: null,
  isNewRecord: false,
  calloutText: null,
};

const UPGRADE_META: Array<{ key: keyof UpgradeLevels; label: string }> = [
  { key: 'engine', label: 'Engine' },
  { key: 'suspension', label: 'Suspension' },
  { key: 'tires', label: 'Tires' },
  { key: 'fuel', label: 'Fuel Tank' },
];

const MUSIC_CYCLE = MUSIC_TRACKS.map((t) => t.id);
const MUSIC_LABELS: Record<string, string> = Object.fromEntries(
  MUSIC_TRACKS.map((t) => [t.id, t.label])
);

const LEVEL_OPTIONS: number[] = [...Array.from({ length: MAX_LEVEL }, (_, i) => i + 1), 0];

export function GameView({
  theme,
  onToggleTheme,
  progress,
  onUpdateProgress,
  onSyncScoreToServer,
  onNavigate,
}: GameViewProps) {
  const [phase, setPhase] = useState<GamePhase>('TITLE_MENU');
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [pipExpanded, setPipExpanded] = useState(true);
  const [garageOpen, setGarageOpen] = useState(false);
  const [inputBadge, setInputBadge] = useState<string>('READY');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<HillClimbEngine | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);
  const phaseRef = useRef<GamePhase>(phase);
  const controlModeRef = useRef<ControlMode>(progress.controlMode);
  const soundEnabledRef = useRef<boolean>(progress.soundEnabled);
  const bestDistancesRef = useRef<Record<string, number>>(progress.bestDistances);
  const selectedLevelRef = useRef<number>(progress.selectedLevel);
  const hudThrottleRef = useRef<number>(0);
  const lastBadgeRef = useRef<string>('READY');
  const runSavedRef = useRef<boolean>(false);

  const keysRef = useRef({
    gas: false,
    brake: false,
    boost: false,
    tiltUp: false,
    tiltDown: false,
  });
  const pointerRef = useRef({ gas: false, brake: false, boost: false });

  const { videoRef, overlayRef, liveRef, state: gestureState, startCamera, stopCamera } =
    useHandGesture();

  phaseRef.current = phase;
  controlModeRef.current = progress.controlMode;
  soundEnabledRef.current = progress.soundEnabled;
  bestDistancesRef.current = progress.bestDistances;
  selectedLevelRef.current = progress.selectedLevel;

  const selectedStage = STAGES[progress.selectedStage] ?? STAGE_LIST[0];
  const baseVehicle = VEHICLES[progress.selectedVehicle] ?? VEHICLE_LIST[0];
  const rawUpgrades = progress.upgrades[baseVehicle.id];
  const upEngine = rawUpgrades?.engine ?? 1;
  const upSusp = rawUpgrades?.suspension ?? 1;
  const upTires = rawUpgrades?.tires ?? 1;
  const upFuel = rawUpgrades?.fuel ?? 1;

  // Memoize effectiveVehicle on primitive values so React never triggers reset loops!
  const effectiveVehicle = useMemo(
    () =>
      getEffectiveVehicle(VEHICLES[baseVehicle.id] ?? VEHICLE_LIST[0], {
        engine: upEngine,
        suspension: upSusp,
        tires: upTires,
        fuel: upFuel,
      }),
    [baseVehicle.id, upEngine, upSusp, upTires, upFuel]
  );

  const activeAvatar = AVATARS[progress.avatarId] ?? AVATARS.rally;
  const selectedLevel = progress.selectedLevel ?? 1;
  const unlockedLevelForStage = progress.stageLevelsUnlocked[selectedStage.id] ?? 1;
  const currentRewardCoins = LEVEL_REWARD_COINS[selectedLevel] ?? 0;

  useEffect(() => {
    soundEngine.setEnabled(progress.soundEnabled);
    if (!progress.soundEnabled) {
      soundEngine.stopMusic();
    }
  }, [progress.soundEnabled]);

  useEffect(() => {
    soundEngine.setMusicVibe(progress.musicVibe);
  }, [progress.musicVibe]);

  useEffect(() => {
    engineRef.current?.setTheme(theme === 'dark');
  }, [theme]);

  // Instantiate physics engine once
  useEffect(() => {
    const engine = new HillClimbEngine(
      selectedStage,
      effectiveVehicle,
      bestDistancesRef.current[selectedStage.id] ?? 0,
      selectedLevel
    );
    engine.setTheme(theme === 'dark');
    engineRef.current = engine;

    return () => {
      soundEngine.stopEngine();
      soundEngine.stopMusic();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Reset demo scene ONLY when primitive selection changes while on TITLE_MENU
  useEffect(() => {
    if (phase === 'TITLE_MENU' && engineRef.current) {
      engineRef.current.reset(
        STAGES[selectedStage.id] ?? STAGE_LIST[0],
        effectiveVehicle,
        bestDistancesRef.current[selectedStage.id] ?? 0,
        selectedLevel,
        true
      );
    }
  }, [phase, selectedStage.id, baseVehicle.id, selectedLevel, effectiveVehicle]);

  const recordRun = useCallback(
    (snap: HudSnapshot) => {
      if (runSavedRef.current) return;
      runSavedRef.current = true;

      const isLevelClear = snap.gameOverReason === 'LEVEL_CLEAR';
      const bonusCoins = isLevelClear ? LEVEL_REWARD_COINS[snap.level] ?? 0 : 0;
      const totalEarned = snap.coinsThisRun + bonusCoins;

      const entry: RunHistoryEntry = {
        id:
          typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
            ? crypto.randomUUID()
            : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        playerName: progress.playerName,
        avatarId: progress.avatarId,
        stage: progress.selectedStage,
        vehicle: progress.selectedVehicle,
        level: snap.level,
        distance: snap.distance,
        coins: totalEarned,
        flips: snap.flips,
        airTimeBest: snap.airTimeBest,
        controlMode: progress.controlMode,
        reason: snap.gameOverReason,
        createdAt: new Date().toISOString(),
      };

      onUpdateProgress((prev) => {
        const prevBest = prev.bestDistances[prev.selectedStage] ?? 0;
        const prevUnlocked = prev.stageLevelsUnlocked[prev.selectedStage] ?? 1;
        const nextUnlocked =
          isLevelClear && snap.level > 0
            ? Math.min(MAX_LEVEL, Math.max(prevUnlocked, snap.level + 1))
            : prevUnlocked;
        const nextHistory = [entry, ...prev.runHistory].slice(0, 120);
        return {
          ...prev,
          totalCoins: prev.totalCoins + totalEarned,
          bestDistances: {
            ...prev.bestDistances,
            [prev.selectedStage]: Math.max(prevBest, snap.distance),
          },
          stageLevelsUnlocked: {
            ...prev.stageLevelsUnlocked,
            [prev.selectedStage]: nextUnlocked,
          },
          runHistory: nextHistory,
        };
      });

      void onSyncScoreToServer({
        playerName: entry.playerName,
        stage: entry.stage,
        vehicle: entry.vehicle,
        distance: entry.distance,
        coins: entry.coins,
        flips: entry.flips,
        controlMode: entry.controlMode,
      });
    },
    [
      onUpdateProgress,
      onSyncScoreToServer,
      progress.avatarId,
      progress.controlMode,
      progress.playerName,
      progress.selectedStage,
      progress.selectedVehicle,
    ]
  );

  const startRunWithOptions = useCallback(
    (overrideLevel?: number, keepKeysPressed = false) => {
      const engine = engineRef.current;
      if (!engine) return;
      const lvl = overrideLevel !== undefined ? overrideLevel : selectedLevelRef.current;
      if (overrideLevel !== undefined && overrideLevel !== selectedLevelRef.current) {
        onUpdateProgress((prev) => ({ ...prev, selectedLevel: overrideLevel }));
      }
      runSavedRef.current = false;
      pointerRef.current = { gas: false, brake: false, boost: false };
      if (!keepKeysPressed) {
        keysRef.current = {
          gas: false,
          brake: false,
          boost: false,
          tiltUp: false,
          tiltDown: false,
        };
      }
      engine.reset(
        selectedStage,
        effectiveVehicle,
        bestDistancesRef.current[selectedStage.id] ?? 0,
        lvl,
        false
      );
      setHud(engine.getHudSnapshot());
      setPhase('PLAYING');
      if (soundEnabledRef.current) {
        soundEngine.playStart();
        soundEngine.startEngine();
        soundEngine.startMusic();
      }
      if (controlModeRef.current === 'gesture' && gestureState.status === 'idle') {
        void startCamera();
      }
    },
    [selectedStage, effectiveVehicle, onUpdateProgress, gestureState.status, startCamera]
  );

  const startRunRef = useRef(startRunWithOptions);
  startRunRef.current = startRunWithOptions;

  // Main 60fps canvas loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    lastTimeRef.current = performance.now();

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTimeRef.current) / 1000));
      lastTimeRef.current = now;

      const engine = engineRef.current;
      const ctx = canvas.getContext('2d');
      const rect = container.getBoundingClientRect();

      if (engine && ctx) {
        const currentPhase = phaseRef.current;
        if (currentPhase !== 'PAUSED') {
          const gLive = liveRef.current;
          // Accept hand gestures whenever hand is detected (even if user hasn't toggled mode!)
          const handActive = gLive.handDetected;

          const keyGas = keysRef.current.gas || pointerRef.current.gas;
          const keyBrake = keysRef.current.brake || pointerRef.current.brake;
          const keyBoost = keysRef.current.boost || pointerRef.current.boost;

          const handGas = handActive && gLive.action === 'GAS';
          const handBrake = handActive && gLive.action === 'BRAKE';
          const handBoost = handActive && gLive.action === 'BOOST';

          const gas = keyGas || handGas;
          const brake = keyBrake || handBrake;
          const boost = keyBoost || handBoost;

          const keyTilt =
            (keysRef.current.tiltDown ? 1 : 0) - (keysRef.current.tiltUp ? 1 : 0);
          const tilt = keyTilt !== 0 ? keyTilt : handActive ? gLive.tilt : 0;

          // Update crisp live input badge only when changed
          let badge = 'COAST';
          if (handBoost) badge = 'HAND: BOOST';
          else if (keyBoost) badge = 'KEY: BOOST';
          else if (handGas) badge = 'HAND: GAS';
          else if (keyGas) badge = 'KEY: GAS';
          else if (handBrake) badge = 'HAND: BRAKE';
          else if (keyBrake) badge = 'KEY: BRAKE';
          else if (handActive) badge = 'HAND: READY';
          if (badge !== lastBadgeRef.current) {
            lastBadgeRef.current = badge;
            setInputBadge(badge);
          }

          const snap = engine.step(dt, { gas, brake, boost, tilt });

          if (currentPhase === 'PLAYING' && snap.gameOverReason) {
            soundEngine.stopEngine();
            soundEngine.stopMusic();
            recordRun(snap);
            setHud(snap);
            if (snap.gameOverReason === 'LEVEL_CLEAR') {
              setPhase('LEVEL_COMPLETE');
            } else {
              setPhase('GAME_OVER');
            }
          } else {
            hudThrottleRef.current += dt;
            if (hudThrottleRef.current >= 0.05) {
              hudThrottleRef.current = 0;
              setHud(snap);
            }
          }
        }

        engine.render(ctx, rect.width, rect.height);
      }

      rafRef.current = requestAnimationFrame(frame);
    };

    rafRef.current = requestAnimationFrame(frame);

    return () => {
      ro.disconnect();
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [recordRun, liveRef]);

  // Global keyboard bindings (instant-start from TITLE_MENU on D / ArrowRight / Space / Enter!)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        keysRef.current.gas = true;
        if (phaseRef.current === 'TITLE_MENU') {
          startRunRef.current(undefined, true);
        }
      } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        keysRef.current.brake = true;
        if (phaseRef.current === 'TITLE_MENU') {
          startRunRef.current(undefined, true);
        }
      } else if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        e.preventDefault();
        keysRef.current.boost = true;
        if (phaseRef.current === 'TITLE_MENU') {
          startRunRef.current(undefined, true);
        }
      } else if (e.code === 'Enter' && phaseRef.current === 'TITLE_MENU') {
        e.preventDefault();
        startRunRef.current(undefined, false);
      } else if (e.code === 'KeyQ' || e.code === 'KeyW' || e.code === 'ArrowUp') {
        e.preventDefault();
        keysRef.current.tiltUp = true;
      } else if (e.code === 'KeyE' || e.code === 'KeyS' || e.code === 'ArrowDown') {
        e.preventDefault();
        keysRef.current.tiltDown = true;
      } else if (e.code === 'KeyM') {
        onUpdateProgress((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }));
      } else if (e.code === 'KeyP' || e.code === 'Escape') {
        if (phaseRef.current === 'PLAYING') {
          setPhase('PAUSED');
          soundEngine.stopEngine();
          soundEngine.stopMusic();
        } else if (phaseRef.current === 'PAUSED') {
          setPhase('PLAYING');
          if (soundEnabledRef.current) {
            soundEngine.startEngine();
            soundEngine.startMusic();
          }
        }
      } else if (
        e.code === 'KeyR' &&
        (phaseRef.current === 'GAME_OVER' ||
          phaseRef.current === 'PAUSED' ||
          phaseRef.current === 'LEVEL_COMPLETE')
      ) {
        e.preventDefault();
        startRunRef.current(undefined, false);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowRight' || e.code === 'KeyD') keysRef.current.gas = false;
      else if (e.code === 'ArrowLeft' || e.code === 'KeyA') keysRef.current.brake = false;
      else if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        keysRef.current.boost = false;
      } else if (e.code === 'KeyQ' || e.code === 'KeyW' || e.code === 'ArrowUp') {
        keysRef.current.tiltUp = false;
      } else if (e.code === 'KeyE' || e.code === 'KeyS' || e.code === 'ArrowDown') {
        keysRef.current.tiltDown = false;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [onUpdateProgress]);

  const handleSelectStage = (stageId: StageId) => {
    soundEngine.playClick();
    onUpdateProgress((prev) => {
      const unlocked = prev.stageLevelsUnlocked[stageId] ?? 1;
      const safeLevel = prev.selectedLevel === 0 ? 0 : Math.min(prev.selectedLevel, unlocked);
      return { ...prev, selectedStage: stageId, selectedLevel: safeLevel };
    });
  };

  const handleSelectLevel = (lvl: number) => {
    if (lvl > 0 && lvl > unlockedLevelForStage) return;
    soundEngine.playClick();
    onUpdateProgress((prev) => ({ ...prev, selectedLevel: lvl }));
  };

  const handleSelectVehicle = (vehicleId: VehicleId) => {
    const spec = VEHICLES[vehicleId];
    if (!spec) return;
    if (progress.unlockedVehicles.includes(vehicleId)) {
      soundEngine.playClick();
      onUpdateProgress((prev) => ({ ...prev, selectedVehicle: vehicleId }));
      return;
    }
    if (progress.totalCoins >= spec.unlockCost) {
      soundEngine.playUpgrade();
      onUpdateProgress((prev) => ({
        ...prev,
        totalCoins: prev.totalCoins - spec.unlockCost,
        unlockedVehicles: [...prev.unlockedVehicles, vehicleId],
        selectedVehicle: vehicleId,
      }));
    }
  };

  const handleBuyUpgrade = (key: keyof UpgradeLevels) => {
    const curLevel =
      key === 'engine'
        ? upEngine
        : key === 'suspension'
          ? upSusp
          : key === 'tires'
            ? upTires
            : upFuel;
    if (curLevel >= MAX_UPGRADE_LEVEL) return;
    const cost = getUpgradeCost(curLevel - 1);
    if (progress.totalCoins < cost) return;
    soundEngine.playUpgrade();
    onUpdateProgress((prev) => {
      const existing = prev.upgrades[prev.selectedVehicle] ?? {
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
            ...existing,
            [key]: curLevel + 1,
          },
        },
      };
    });
  };

  const handleCycleMusic = () => {
    soundEngine.playClick();
    const idx = MUSIC_CYCLE.indexOf(progress.musicVibe);
    const next = MUSIC_CYCLE[(idx + 1) % MUSIC_CYCLE.length];
    onUpdateProgress((prev) => ({ ...prev, musicVibe: next }));
    soundEngine.setMusicVibe(next);
    if (phase === 'PLAYING' && progress.soundEnabled && next !== 'off') {
      soundEngine.startMusic();
    }
  };

  const handleSwitchMode = (mode: ControlMode) => {
    soundEngine.playClick();
    onUpdateProgress((prev) => ({ ...prev, controlMode: mode }));
    if (mode === 'gesture' && gestureState.status === 'idle') {
      void startCamera();
    }
  };

  const leaveToPage = (page: PageId) => {
    soundEngine.playClick();
    soundEngine.stopEngine();
    soundEngine.stopMusic();
    stopCamera();
    onNavigate(page);
  };

  const fuelPct = Math.max(0, Math.min(100, (hud.fuel / Math.max(1, hud.maxFuel)) * 100));
  const boostPct = Math.max(0, Math.min(100, hud.boost));
  const lowFuel = fuelPct < 22;
  const levelPct =
    hud.targetDistance > 0
      ? Math.max(0, Math.min(100, (hud.distance / hud.targetDistance) * 100))
      : 0;

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#F7F6F2] dark:bg-[#0B0E11] text-stone-900 dark:text-slate-100">
      {/* Compact Game Top Bar */}
      <header className="z-30 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-stone-200 dark:border-slate-800 bg-white/95 dark:bg-[#0B0E11]/95 px-4 backdrop-blur-md">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => leaveToPage('home')}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-stone-200 dark:border-slate-700 px-3 text-xs font-semibold hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Home
          </button>

          <img
            src={activeAvatar.image}
            alt={progress.playerName}
            referrerPolicy="no-referrer"
            className="hidden sm:block h-7 w-7 rounded-full object-cover border border-orange-500/70 shrink-0"
          />

          <span className="hidden lg:inline font-display text-sm font-bold truncate">
            {selectedStage.name} · {selectedLevel > 0 ? `Lv ${selectedLevel}` : 'Endless'} ·{' '}
            {baseVehicle.name}
          </span>
        </div>

        {/* Live Telemetry */}
        <div className="flex items-center gap-4 text-xs font-mono-nums">
          <div className="flex items-center gap-1.5">
            <span className="text-stone-500 dark:text-slate-400">DIST</span>
            <span className="font-bold text-sm">
              {hud.distance}m{hud.targetDistance > 0 ? ` / ${hud.targetDistance}m` : ''}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <Coins className="w-3.5 h-3.5 text-amber-500" />
            <span className="font-bold text-sm">
              {phase === 'TITLE_MENU'
                ? progress.totalCoins.toLocaleString()
                : hud.coinsThisRun.toLocaleString()}
            </span>
          </div>
          <div className="hidden sm:flex items-center gap-1.5">
            <span className="text-stone-500 dark:text-slate-400">FLIPS</span>
            <span className="font-bold text-orange-600 dark:text-orange-400 text-sm">
              {hud.flips}
            </span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCycleMusic}
            title="Cycle Gen-Z Driving Music"
            className="hidden md:inline-flex h-9 items-center gap-1.5 rounded-lg border border-stone-200 dark:border-slate-700 px-2.5 text-xs font-semibold hover:bg-stone-100 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <Music className="w-3.5 h-3.5 text-pink-500" />
            <span>{MUSIC_LABELS[progress.musicVibe]}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              onUpdateProgress((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))
            }
            aria-label={progress.soundEnabled ? 'Mute sound' : 'Unmute sound'}
            title="Toggle Sound (M)"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-stone-200 dark:border-slate-700 hover:bg-stone-100 dark:hover:bg-slate-800"
          >
            {progress.soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onToggleTheme();
            }}
            aria-label="Toggle theme"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-stone-200 dark:border-slate-700 hover:bg-stone-100 dark:hover:bg-slate-800"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {(phase === 'PLAYING' || phase === 'PAUSED') && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                if (phase === 'PLAYING') {
                  setPhase('PAUSED');
                  soundEngine.stopEngine();
                  soundEngine.stopMusic();
                } else {
                  setPhase('PLAYING');
                  if (progress.soundEnabled) {
                    soundEngine.startEngine();
                    soundEngine.startMusic();
                  }
                }
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-stone-900 dark:bg-slate-100 px-3 text-xs font-semibold text-white dark:text-slate-900 hover:opacity-90"
            >
              {phase === 'PAUSED' ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{phase === 'PAUSED' ? 'Resume' : 'Pause'}</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Playfield Container */}
      <div ref={containerRef} className="relative flex-1 min-h-0 w-full overflow-hidden">
        <canvas ref={canvasRef} className="block h-full w-full select-none touch-none" />

        {/* Compact Top-Left HUD (Fuel, Boost, Speed, Input & Level Goal) — keeps car 100% visible! */}
        {phase === 'PLAYING' && (
          <div className="pointer-events-none absolute top-3 left-3 z-20 flex flex-col gap-2 max-w-[260px]">
            <div className="rounded-xl border border-black/10 dark:border-white/10 bg-white/88 dark:bg-slate-950/88 px-3 py-2 backdrop-blur-md shadow-sm">
              <div className="flex items-center gap-3 text-[10px] font-mono-nums">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-0.5 font-semibold">
                    <span className="inline-flex items-center gap-1">
                      <Fuel className={`w-3 h-3 ${lowFuel ? 'text-red-500' : 'text-orange-500'}`} />
                      {lowFuel ? 'LOW' : 'Fuel'}
                    </span>
                    <span>{Math.round(fuelPct)}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-200 dark:bg-slate-800">
                    <div
                      className={`h-full transition-all duration-100 ${
                        lowFuel ? 'bg-red-500' : fuelPct < 50 ? 'bg-amber-500' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${fuelPct}%` }}
                    />
                  </div>
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-0.5 font-semibold">
                    <span className="inline-flex items-center gap-1">
                      <Flame className="w-3 h-3 text-sky-500" />
                      Boost
                    </span>
                    <span>{Math.round(boostPct)}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-200 dark:bg-slate-800">
                    <div
                      className="h-full bg-sky-500 transition-all duration-100"
                      style={{ width: `${boostPct}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="mt-1.5 flex items-center justify-between text-[10px] font-mono-nums text-stone-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <Gauge className="w-3 h-3" />
                  {hud.speedKmh} km/h
                </span>
                <span
                  className={`font-bold ${
                    inputBadge.includes('GAS')
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : inputBadge.includes('BRAKE')
                        ? 'text-red-600 dark:text-red-400'
                        : inputBadge.includes('BOOST')
                          ? 'text-amber-500'
                          : 'text-stone-600 dark:text-slate-300'
                  }`}
                >
                  {inputBadge}
                </span>
              </div>
            </div>

            {hud.targetDistance > 0 && (
              <div className="rounded-xl border border-black/10 dark:border-white/10 bg-white/88 dark:bg-slate-950/88 px-3 py-1.5 backdrop-blur-md shadow-sm">
                <div className="flex items-center justify-between text-[10px] font-semibold mb-1">
                  <span className="inline-flex items-center gap-1">
                    <Flag className="w-3 h-3 text-orange-500" />
                    Lv {hud.level}/{MAX_LEVEL} · {hud.targetDistance}m
                  </span>
                  <span className="font-mono-nums">{Math.round(levelPct)}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-200 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-orange-500 via-amber-400 to-emerald-500 transition-all duration-100"
                    style={{ width: `${levelPct}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Corner Live Hand-Tracking PIP */}
        <div className="absolute top-3 right-3 z-20 w-48 overflow-hidden rounded-xl border border-stone-300/70 dark:border-slate-700/90 bg-white/92 dark:bg-slate-950/92 backdrop-blur-md shadow-lg">
          <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-stone-200/70 dark:border-slate-800/80">
            <span className="text-[11px] font-semibold truncate">
              {gestureState.status === 'active'
                ? gestureState.gestureLabel
                : gestureState.status === 'loading'
                  ? 'Starting camera...'
                  : 'Hand Camera'}
            </span>
            <button
              type="button"
              onClick={() => setPipExpanded((v) => !v)}
              aria-label={pipExpanded ? 'Collapse camera' : 'Expand camera'}
              className="text-stone-500 hover:text-stone-900 dark:text-slate-400 dark:hover:text-slate-100"
            >
              {pipExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>

          <div className={pipExpanded ? 'block' : 'hidden'}>
            <div className="relative h-32 w-48 bg-slate-900 overflow-hidden">
              <video
                ref={videoRef}
                muted
                playsInline
                className="h-full w-full object-cover -scale-x-100"
              />
              <canvas
                ref={overlayRef}
                width={192}
                height={128}
                className="pointer-events-none absolute inset-0 h-full w-full"
              />
              {gestureState.status !== 'active' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center p-3 text-center bg-slate-950/82">
                  <Camera className="w-5 h-5 text-slate-400 mb-1" />
                  <p className="text-[10px] leading-snug text-slate-300">
                    {gestureState.errorMessage || 'Enable webcam for hand gestures.'}
                  </p>
                </div>
              )}
              {gestureState.status === 'active' && (
                <div className="absolute bottom-1.5 left-2 right-2 flex items-center justify-between text-[10px] font-mono-nums font-bold text-white bg-black/65 px-2 py-0.5 rounded">
                  <span>{gestureState.action}</span>
                  <span>
                    {gestureState.handDetected ? `${gestureState.fingerCount}f` : 'No hand'}
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-1.5 p-2">
              {gestureState.status === 'active' ? (
                <button
                  type="button"
                  onClick={stopCamera}
                  className="flex-1 inline-flex h-7 items-center justify-center gap-1 rounded-md border border-stone-300 dark:border-slate-700 text-[11px] font-semibold hover:bg-stone-100 dark:hover:bg-slate-800"
                >
                  <CameraOff className="w-3 h-3" />
                  Stop
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onUpdateProgress((prev) => ({ ...prev, controlMode: 'gesture' }));
                    void startCamera();
                  }}
                  disabled={gestureState.status === 'loading'}
                  className="flex-1 inline-flex h-7 items-center justify-center gap-1 rounded-md bg-orange-600 text-[11px] font-semibold text-white hover:bg-orange-500 disabled:opacity-60"
                >
                  <Camera className="w-3 h-3" />
                  {gestureState.status === 'loading' ? 'Loading...' : 'Enable Camera'}
                </button>
              )}
              <button
                type="button"
                onClick={() => handleSwitchMode('keyboard')}
                title="Keyboard mode (A/D/Space/Q/E)"
                className={`inline-flex h-7 items-center justify-center rounded-md px-2 border ${
                  progress.controlMode === 'keyboard'
                    ? 'border-orange-500 text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-950/30'
                    : 'border-stone-300 dark:border-slate-700 text-stone-600 dark:text-slate-300'
                }`}
              >
                <Keyboard className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Slim Bottom Pedals (tucked cleanly at very bottom so the car is always clear!) */}
        {phase === 'PLAYING' && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex items-end justify-end gap-2 p-3">
            <button
              type="button"
              onPointerDown={() => (pointerRef.current.brake = true)}
              onPointerUp={() => (pointerRef.current.brake = false)}
              onPointerLeave={() => (pointerRef.current.brake = false)}
              onPointerCancel={() => (pointerRef.current.brake = false)}
              className={`pointer-events-auto flex h-14 w-24 flex-col items-center justify-center rounded-xl border-2 font-display select-none transition-transform shadow-md ${
                hud.activeBrake
                  ? 'scale-95 border-red-500 bg-red-600 text-white'
                  : 'border-stone-400/70 dark:border-slate-600 bg-white/88 dark:bg-slate-900/88'
              }`}
            >
              <span className="text-xs font-extrabold">BRAKE</span>
              <span className="text-[9px] font-sans opacity-75">Fist · A/←</span>
            </button>

            <button
              type="button"
              onPointerDown={() => (pointerRef.current.boost = true)}
              onPointerUp={() => (pointerRef.current.boost = false)}
              onPointerLeave={() => (pointerRef.current.boost = false)}
              onPointerCancel={() => (pointerRef.current.boost = false)}
              className={`pointer-events-auto flex h-14 w-20 flex-col items-center justify-center rounded-xl border-2 font-display select-none transition-transform shadow-md ${
                hud.activeBoost
                  ? 'scale-95 border-amber-400 bg-amber-500 text-slate-950'
                  : 'border-stone-400/70 dark:border-slate-600 bg-white/88 dark:bg-slate-900/88'
              }`}
            >
              <span className="inline-flex items-center gap-0.5 text-[11px] font-extrabold">
                <Flame className="w-3.5 h-3.5" />
                BOOST
              </span>
              <span className="text-[9px] font-sans opacity-75">Peace · Space</span>
            </button>

            <button
              type="button"
              onPointerDown={() => (pointerRef.current.gas = true)}
              onPointerUp={() => (pointerRef.current.gas = false)}
              onPointerLeave={() => (pointerRef.current.gas = false)}
              onPointerCancel={() => (pointerRef.current.gas = false)}
              className={`pointer-events-auto flex h-14 w-24 flex-col items-center justify-center rounded-xl border-2 font-display select-none transition-transform shadow-md ${
                hud.activeGas
                  ? 'scale-95 border-emerald-400 bg-emerald-600 text-white'
                  : 'border-stone-400/70 dark:border-slate-600 bg-white/88 dark:bg-slate-900/88'
              }`}
            >
              <span className="text-xs font-extrabold">GAS</span>
              <span className="text-[9px] font-sans opacity-75">Palm · D/→</span>
            </button>
          </div>
        )}

        {/* TITLE_MENU Pre-Run Overlay */}
        {phase === 'TITLE_MENU' && (
          <div className="absolute inset-0 z-20 flex items-center justify-center p-4 bg-black/38 backdrop-blur-[2px] overflow-y-auto">
            <div className="w-full max-w-3xl rounded-2xl border border-stone-200 dark:border-slate-800 bg-[#F7F6F2]/96 dark:bg-[#0F141A]/96 p-5 sm:p-6 shadow-2xl my-auto">
              <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
                <div className="flex items-center gap-3">
                  <img
                    src={activeAvatar.image}
                    alt={progress.playerName}
                    referrerPolicy="no-referrer"
                    className="h-11 w-11 rounded-full object-cover border-2 border-orange-500"
                  />
                  <div>
                    <h2 className="font-display text-2xl font-extrabold leading-tight">
                      Let&apos;s hit the hills!
                    </h2>
                    <p className="text-xs text-stone-500 dark:text-slate-400">
                      Press <strong className="text-stone-800 dark:text-slate-200">D / →</strong> or{' '}
                      <strong className="text-stone-800 dark:text-slate-200">Start Run</strong> to
                      drive right away
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCycleMusic}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-semibold hover:border-pink-500"
                  >
                    <Music className="w-3.5 h-3.5 text-pink-500" />
                    {MUSIC_LABELS[progress.musicVibe]}
                  </button>

                  <div className="inline-flex rounded-lg bg-stone-200/80 dark:bg-slate-900 p-1">
                    <button
                      type="button"
                      onClick={() => handleSwitchMode('gesture')}
                      className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold ${
                        progress.controlMode === 'gesture'
                          ? 'bg-white dark:bg-slate-800 text-stone-900 dark:text-slate-100 shadow-sm'
                          : 'text-stone-600 dark:text-slate-400'
                      }`}
                    >
                      <Camera className="w-3.5 h-3.5" />
                      Hands
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSwitchMode('keyboard')}
                      className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold ${
                        progress.controlMode === 'keyboard'
                          ? 'bg-white dark:bg-slate-800 text-stone-900 dark:text-slate-100 shadow-sm'
                          : 'text-stone-600 dark:text-slate-400'
                      }`}
                    >
                      <Keyboard className="w-3.5 h-3.5" />
                      Keys
                    </button>
                  </div>
                </div>
              </div>

              {/* 20-Level Selector */}
              <div className="mb-4">
                <div className="flex items-center justify-between mb-1.5">
                  <p className="text-xs font-semibold text-stone-500 dark:text-slate-400">
                    Level Goal on {selectedStage.name} ({MAX_LEVEL} hard levels)
                  </p>
                  <span className="text-[11px] font-mono-nums text-orange-600 dark:text-orange-400 font-semibold">
                    {unlockedLevelForStage}/{MAX_LEVEL} unlocked
                  </span>
                </div>
                <div className="flex gap-1.5 overflow-x-auto pb-1.5">
                  {LEVEL_OPTIONS.map((lvl) => {
                    const locked = lvl > 0 && lvl > unlockedLevelForStage;
                    const active = selectedLevel === lvl;
                    const goal = LEVEL_TARGETS_METERS[lvl] ?? 0;
                    return (
                      <button
                        key={lvl}
                        type="button"
                        disabled={locked}
                        onClick={() => handleSelectLevel(lvl)}
                        className={`shrink-0 w-20 rounded-lg border px-2 py-2 text-center transition-colors disabled:opacity-40 ${
                          active
                            ? 'border-orange-500 bg-orange-500/15 text-orange-700 dark:text-orange-300'
                            : 'border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                        }`}
                      >
                        <div className="flex items-center justify-center gap-1 font-display text-xs font-bold">
                          {locked && <Lock className="w-3 h-3" />}
                          {lvl === 0 ? '∞' : `Lv ${lvl}`}
                        </div>
                        <div className="font-mono-nums text-[10px] opacity-75">
                          {lvl === 0 ? 'Endless' : `${goal.toLocaleString()}m`}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 18 Maps compact scrollable picker */}
              <div className="mb-4">
                <p className="text-xs font-semibold text-stone-500 dark:text-slate-400 mb-1.5">
                  Map ({STAGE_LIST.length} unique worlds)
                </p>
                <div className="flex gap-2 overflow-x-auto pb-1.5">
                  {STAGE_LIST.map((stage) => {
                    const active = stage.id === selectedStage.id;
                    return (
                      <button
                        key={stage.id}
                        type="button"
                        onClick={() => handleSelectStage(stage.id)}
                        className={`shrink-0 w-36 overflow-hidden rounded-lg border text-left transition-colors ${
                          active
                            ? 'border-orange-500 bg-orange-500/12'
                            : 'border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                        }`}
                      >
                        {stage.image && (
                          <img
                            src={stage.image}
                            alt={stage.name}
                            referrerPolicy="no-referrer"
                            className="h-12 w-full object-cover"
                          />
                        )}
                        <div className="px-2 py-1.5">
                          <div className="font-display text-xs font-bold truncate">{stage.name}</div>
                          <div className="font-mono-nums text-[10px] opacity-75">
                            Lv {progress.stageLevelsUnlocked[stage.id] ?? 1}/{MAX_LEVEL} ·{' '}
                            {progress.bestDistances[stage.id] ?? 0}m
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 28 Vehicles compact scrollable picker */}
              <div className="mb-4">
                <div className="flex items-center justify-between mb-1.5">
                  <p className="text-xs font-semibold text-stone-500 dark:text-slate-400">
                    Vehicle ({progress.unlockedVehicles.length}/{VEHICLE_LIST.length} unlocked)
                  </p>
                  <button
                    type="button"
                    onClick={() => setGarageOpen((v) => !v)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-orange-600 dark:text-orange-400 hover:underline"
                  >
                    <Wrench className="w-3.5 h-3.5" />
                    {garageOpen ? 'Hide Upgrades' : 'Tune Upgrades'}
                  </button>
                </div>
                <div className="flex gap-2 overflow-x-auto pb-1.5">
                  {VEHICLE_LIST.map((v) => {
                    const owned = progress.unlockedVehicles.includes(v.id);
                    const active = v.id === baseVehicle.id;
                    const canBuy = progress.totalCoins >= v.unlockCost;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => handleSelectVehicle(v.id)}
                        disabled={!owned && !canBuy}
                        className={`shrink-0 w-32 rounded-lg border px-2.5 py-2 text-left transition-colors disabled:opacity-45 ${
                          active
                            ? 'border-orange-500 bg-orange-500/12'
                            : 'border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 mb-1">
                          <span
                            className="h-2.5 w-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: v.bodyColor }}
                          />
                          <span className="text-[10px] opacity-70 truncate">{v.categoryLabel}</span>
                        </div>
                        <div className="font-display text-xs font-bold truncate">{v.name}</div>
                        <div className="font-mono-nums text-[10px] opacity-75">
                          {owned ? 'Owned' : `${v.unlockCost.toLocaleString()}c`}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {garageOpen && (
                <div className="mb-4 grid grid-cols-2 sm:grid-cols-4 gap-2 rounded-xl border border-stone-200 dark:border-slate-800 bg-white/75 dark:bg-slate-900/75 p-3">
                  {UPGRADE_META.map(({ key, label }) => {
                    const level =
                      key === 'engine'
                        ? upEngine
                        : key === 'suspension'
                          ? upSusp
                          : key === 'tires'
                            ? upTires
                            : upFuel;
                    const maxed = level >= MAX_UPGRADE_LEVEL;
                    const cost = getUpgradeCost(level - 1);
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => handleBuyUpgrade(key)}
                        disabled={maxed || progress.totalCoins < cost}
                        className="rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-2.5 text-left disabled:opacity-50"
                      >
                        <div className="text-xs font-semibold">{label}</div>
                        <div className="font-mono-nums text-[11px] opacity-70">
                          Lv {level}/{MAX_UPGRADE_LEVEL}
                        </div>
                        <div className="mt-1 font-mono-nums text-[11px] font-bold text-orange-600 dark:text-orange-400">
                          {maxed ? 'Maxed' : `${cost.toLocaleString()}c`}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Gesture + Keyboard Quick Guide */}
              <div className="mb-4 grid grid-cols-2 sm:grid-cols-4 gap-2 rounded-xl border border-stone-200 dark:border-slate-800 bg-stone-100/80 dark:bg-slate-900/60 p-3 text-[11px]">
                <div className="flex items-center gap-2">
                  <OpenPalmIcon className="w-7 h-7 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <div>
                    <div className="font-bold">Palm → Gas</div>
                    <div className="text-stone-500 dark:text-slate-400">Key: D / →</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <ClosedFistIcon className="w-7 h-7 text-red-600 dark:text-red-400 shrink-0" />
                  <div>
                    <div className="font-bold">Fist → Brake</div>
                    <div className="text-stone-500 dark:text-slate-400">Key: A / ←</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <PeaceBoostIcon className="w-7 h-7 text-amber-600 dark:text-amber-400 shrink-0" />
                  <div>
                    <div className="font-bold">Peace → Boost</div>
                    <div className="text-stone-500 dark:text-slate-400">Key: Space</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <WristTiltIcon className="w-7 h-7 text-sky-600 dark:text-sky-400 shrink-0" />
                  <div>
                    <div className="font-bold">Tilt → Balance</div>
                    <div className="text-stone-500 dark:text-slate-400">Key: Q / E</div>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => leaveToPage('garage')}
                  className="text-xs font-semibold text-stone-600 dark:text-slate-300 hover:text-orange-600 dark:hover:text-orange-400 underline underline-offset-4"
                >
                  Open full Garage (28 cars & 18 maps)
                </button>
                <button
                  type="button"
                  onClick={() => startRunWithOptions()}
                  className="inline-flex h-11 items-center gap-2 rounded-lg bg-orange-600 px-7 text-sm font-semibold text-white hover:bg-orange-500"
                >
                  <Play className="w-4 h-4" />
                  Start {selectedLevel > 0 ? `Level ${selectedLevel}` : 'Endless Run'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* PAUSED Overlay */}
        {phase === 'PAUSED' && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <div className="w-full max-w-sm rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 text-center shadow-2xl">
              <h2 className="font-display text-2xl font-bold">Paused</h2>
              <p className="mt-1 text-xs text-stone-500 dark:text-slate-400">
                {selectedStage.name} · {selectedLevel > 0 ? `Level ${selectedLevel}` : 'Endless'} ·{' '}
                {hud.distance}m
              </p>
              <div className="mt-6 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setPhase('PLAYING');
                    if (progress.soundEnabled) {
                      soundEngine.startEngine();
                      soundEngine.startMusic();
                    }
                  }}
                  className="h-10 rounded-lg bg-orange-600 text-sm font-semibold text-white hover:bg-orange-500"
                >
                  Resume Run
                </button>
                <button
                  type="button"
                  onClick={() => startRunWithOptions()}
                  className="h-10 rounded-lg border border-stone-300 dark:border-slate-700 text-sm font-semibold hover:bg-stone-100 dark:hover:bg-slate-800"
                >
                  Restart (R)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setPhase('TITLE_MENU');
                  }}
                  className="h-10 rounded-lg border border-stone-300 dark:border-slate-700 text-sm font-semibold hover:bg-stone-100 dark:hover:bg-slate-800"
                >
                  Change Level / Map
                </button>
                <button
                  type="button"
                  onClick={() => leaveToPage('garage')}
                  className="h-10 rounded-lg border border-stone-300 dark:border-slate-700 text-sm font-semibold hover:bg-stone-100 dark:hover:bg-slate-800"
                >
                  Garage & Cars
                </button>
              </div>
            </div>
          </div>
        )}

        {/* LEVEL_COMPLETE Celebration Modal */}
        {phase === 'LEVEL_COMPLETE' && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4">
            <div className="w-full max-w-md rounded-2xl border-2 border-amber-400/80 bg-white dark:bg-slate-900 p-6 shadow-2xl">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                    <Sparkles className="w-4 h-4 text-amber-500" />
                    LEVEL {hud.level} CLEARED!
                  </p>
                  <h2 className="mt-1 font-display text-3xl font-extrabold">{selectedStage.name}</h2>
                  <p className="text-xs text-stone-500 dark:text-slate-400 mt-0.5">
                    Awesome driving, {progress.playerName}!
                  </p>
                </div>
                <img
                  src={activeAvatar.image}
                  alt={progress.playerName}
                  referrerPolicy="no-referrer"
                  className="h-14 w-14 rounded-full object-cover border-2 border-amber-400"
                />
              </div>

              <div className="mt-5 grid grid-cols-3 gap-3 border-t border-b border-stone-200 dark:border-slate-800 py-4 text-center font-mono-nums">
                <div>
                  <p className="text-[11px] font-sans text-stone-500 dark:text-slate-400">Bonus</p>
                  <p className="mt-0.5 text-lg font-bold text-amber-600 dark:text-amber-400">
                    +{(hud.coinsThisRun + currentRewardCoins).toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-sans text-stone-500 dark:text-slate-400">Flips</p>
                  <p className="mt-0.5 text-lg font-bold">{hud.flips}</p>
                </div>
                <div>
                  <p className="text-[11px] font-sans text-stone-500 dark:text-slate-400">Goal</p>
                  <p className="mt-0.5 text-lg font-bold text-emerald-600 dark:text-emerald-400">
                    {hud.targetDistance}m
                  </p>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => startRunWithOptions(hud.level)}
                  className="flex-1 inline-flex h-11 items-center justify-center gap-1.5 rounded-lg border border-stone-300 dark:border-slate-700 text-xs font-semibold hover:bg-stone-100 dark:hover:bg-slate-800"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Replay
                </button>
                <button
                  type="button"
                  onClick={() => leaveToPage('garage')}
                  className="flex-1 inline-flex h-11 items-center justify-center gap-1.5 rounded-lg border border-stone-300 dark:border-slate-700 text-xs font-semibold hover:bg-stone-100 dark:hover:bg-slate-800"
                >
                  Garage
                </button>
                {hud.level < MAX_LEVEL ? (
                  <button
                    type="button"
                    onClick={() => startRunWithOptions(hud.level + 1)}
                    className="w-full sm:w-auto sm:flex-[1.6] inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 text-sm font-semibold text-white hover:bg-emerald-500"
                  >
                    Next Level (Lv {hud.level + 1})
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => startRunWithOptions(0)}
                    className="w-full sm:w-auto sm:flex-[1.6] inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-orange-600 px-5 text-sm font-semibold text-white hover:bg-orange-500"
                  >
                    Try Endless Mode
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* GAME_OVER Summary Modal */}
        {phase === 'GAME_OVER' && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <div className="w-full max-w-md rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-red-600 dark:text-red-400">
                    {hud.gameOverReason === 'OUT_OF_FUEL' ? 'Out of Fuel' : 'Driver Down'}
                  </p>
                  <h2 className="mt-0.5 font-display text-4xl font-extrabold">{hud.distance}m</h2>
                  {hud.isNewRecord && (
                    <p className="mt-0.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                      New personal record on {selectedStage.name}!
                    </p>
                  )}
                </div>
                <img
                  src={activeAvatar.image}
                  alt={progress.playerName}
                  referrerPolicy="no-referrer"
                  className="h-14 w-14 rounded-full object-cover border-2 border-orange-500"
                />
              </div>

              <div className="mt-5 grid grid-cols-3 gap-3 border-t border-b border-stone-200 dark:border-slate-800 py-4 text-center font-mono-nums">
                <div>
                  <p className="text-[11px] font-sans text-stone-500 dark:text-slate-400">Coins</p>
                  <p className="mt-0.5 text-lg font-bold text-amber-600 dark:text-amber-400">
                    +{hud.coinsThisRun.toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-sans text-stone-500 dark:text-slate-400">Flips</p>
                  <p className="mt-0.5 text-lg font-bold">{hud.flips}</p>
                </div>
                <div>
                  <p className="text-[11px] font-sans text-stone-500 dark:text-slate-400">Best Air</p>
                  <p className="mt-0.5 text-lg font-bold">{hud.airTimeBest.toFixed(1)}s</p>
                </div>
              </div>

              <p className="mt-4 text-xs text-stone-500 dark:text-slate-400">
                Saved to your personal history as{' '}
                <strong className="text-stone-900 dark:text-slate-100">{progress.playerName}</strong>.
              </p>

              <div className="mt-5 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => leaveToPage('scores')}
                  className="flex-1 inline-flex h-11 items-center justify-center gap-1.5 rounded-lg border border-stone-300 dark:border-slate-700 text-xs font-semibold hover:bg-stone-100 dark:hover:bg-slate-800"
                >
                  <Trophy className="w-3.5 h-3.5" />
                  My History
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setPhase('TITLE_MENU');
                  }}
                  className="flex-1 inline-flex h-11 items-center justify-center gap-1.5 rounded-lg border border-stone-300 dark:border-slate-700 text-xs font-semibold hover:bg-stone-100 dark:hover:bg-slate-800"
                >
                  Levels
                </button>
                <button
                  type="button"
                  onClick={() => startRunWithOptions()}
                  className="flex-[1.5] inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-orange-600 text-sm font-semibold text-white hover:bg-orange-500"
                >
                  <RotateCcw className="w-4 h-4" />
                  Play Again
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
