import { STAGE_LIST } from '../game/stages.ts';
import { VEHICLE_LIST } from '../game/vehicles.ts';
import type {
  AvatarId,
  CookieChoice,
  MusicVibe,
  PlayerProgress,
  RunHistoryEntry,
  StageId,
  VehicleId,
} from '../types/game.ts';

const STORAGE_KEY = 'crestgrip_progress_v4';
const THEME_KEY = 'crestgrip_theme_v1';
const COOKIE_KEY = 'crestgrip_cookie_consent_v1';

const VALID_MUSIC: MusicVibe[] = [
  'hyperpop',
  'phonk',
  'lofi',
  'trap',
  'jersey',
  'synthwave',
  'dnb',
  'plugg',
  'afro',
  'electro',
  'off',
];

export const DEFAULT_PROGRESS: PlayerProgress = {
  totalCoins: 250,
  unlockedStages: STAGE_LIST.map((s) => s.id),
  unlockedVehicles: ['jeep'],
  upgrades: {
    jeep: { engine: 1, suspension: 1, tires: 1, fuel: 1 },
  },
  bestDistances: {},
  stageLevelsUnlocked: {},
  runHistory: [],
  playerName: 'Racer',
  handle: '@racer',
  bio: 'Climbing hills and chasing flips on CrestGrip.',
  avatarId: 'rally',
  profileCreated: false,
  soundEnabled: true,
  musicVibe: 'phonk',
  controlMode: 'gesture',
  selectedStage: 'countryside',
  selectedVehicle: 'jeep',
  selectedLevel: 1,
};

export function loadProgress(): PlayerProgress {
  if (typeof window === 'undefined') return DEFAULT_PROGRESS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<PlayerProgress>;

    const validAvatars: AvatarId[] = [
      'rally',
      'desert',
      'arctic',
      'lunar',
      'neon',
      'moto',
      'jungle',
      'solar',
      'volcano',
      'synth',
    ];
    const avatarId = validAvatars.includes(parsed.avatarId as AvatarId)
      ? (parsed.avatarId as AvatarId)
      : 'rally';

    const musicVibe = VALID_MUSIC.includes(parsed.musicVibe as MusicVibe)
      ? (parsed.musicVibe as MusicVibe)
      : 'phonk';

    const knownStageIds = new Set(STAGE_LIST.map((s) => s.id));
    const selectedStage = knownStageIds.has(parsed.selectedStage as StageId)
      ? (parsed.selectedStage as StageId)
      : 'countryside';

    const knownVehicleIds = new Set(VEHICLE_LIST.map((v) => v.id));
    const selectedVehicle = knownVehicleIds.has(parsed.selectedVehicle as VehicleId)
      ? (parsed.selectedVehicle as VehicleId)
      : 'jeep';

    const unlockedVehicles = Array.isArray(parsed.unlockedVehicles)
      ? Array.from(new Set(['jeep', ...parsed.unlockedVehicles.filter((v) => knownVehicleIds.has(v))]))
      : DEFAULT_PROGRESS.unlockedVehicles;

    return {
      ...DEFAULT_PROGRESS,
      ...parsed,
      avatarId,
      musicVibe,
      selectedStage,
      selectedVehicle,
      profileCreated: Boolean(parsed.profileCreated),
      unlockedStages: STAGE_LIST.map((s) => s.id),
      unlockedVehicles,
      upgrades: {
        ...DEFAULT_PROGRESS.upgrades,
        ...(parsed.upgrades ?? {}),
      },
      bestDistances: {
        ...(parsed.bestDistances ?? {}),
      },
      stageLevelsUnlocked: {
        ...(parsed.stageLevelsUnlocked ?? {}),
      },
      runHistory: Array.isArray(parsed.runHistory)
        ? (parsed.runHistory as RunHistoryEntry[]).slice(0, 120)
        : [],
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export function saveProgress(progress: PlayerProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // ignore storage quota errors
  }
}

export function loadThemePreference(): 'light' | 'dark' {
  if (typeof window === 'undefined') return 'dark';
  try {
    const saved = window.localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignore
  }
  return 'dark';
}

export function saveThemePreference(theme: 'light' | 'dark'): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    // ignore
  }
}

export function loadCookieConsent(): CookieChoice {
  if (typeof window === 'undefined') return null;
  try {
    const saved = window.localStorage.getItem(COOKIE_KEY);
    if (saved === 'all' || saved === 'essential') return saved;
  } catch {
    // ignore
  }
  return null;
}

export function saveCookieConsent(choice: Exclude<CookieChoice, null>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(COOKIE_KEY, choice);
  } catch {
    // ignore
  }
}
