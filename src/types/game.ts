export type StageId =
  | 'countryside'
  | 'desert'
  | 'arctic'
  | 'moon'
  | 'candy'
  | 'volcano'
  | 'synthwave'
  | 'bamboo'
  | 'beach'
  | 'autumn'
  | 'mars'
  | 'clouds'
  | 'crystal'
  | 'jungle'
  | 'sunset'
  | 'haunted'
  | 'toybox'
  | 'galaxy';

export type VehicleCategory =
  | 'offroad'
  | 'rally'
  | 'bikes'
  | 'heavy'
  | 'speed'
  | 'scifi';

export type VehicleBodyStyle =
  | 'jeep'
  | 'buggy'
  | 'bike'
  | 'monster'
  | 'rover'
  | 'truck'
  | 'formula'
  | 'kart';

export type VehicleId = string;
export type AvatarId =
  | 'rally'
  | 'desert'
  | 'arctic'
  | 'lunar'
  | 'neon'
  | 'moto'
  | 'jungle'
  | 'solar'
  | 'volcano'
  | 'synth';
export type PageId = 'home' | 'controls' | 'garage' | 'scores' | 'profile' | 'game';
export type GamePhase = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'LEVEL_COMPLETE' | 'GAME_OVER';
export type ControlMode = 'gesture' | 'keyboard';
export type GestureAction = 'IDLE' | 'GAS' | 'BRAKE' | 'BOOST';
export type GameOverReason = 'DRIVER_DOWN' | 'OUT_OF_FUEL' | 'LEVEL_CLEAR' | null;
export type CookieChoice = 'all' | 'essential' | null;
export type MusicVibe =
  | 'hyperpop'
  | 'phonk'
  | 'lofi'
  | 'trap'
  | 'jersey'
  | 'synthwave'
  | 'dnb'
  | 'plugg'
  | 'afro'
  | 'electro'
  | 'off';

export interface AvatarSpec {
  id: AvatarId;
  name: string;
  role: string;
  image: string;
  accent: string;
}

export interface UpgradeLevels {
  engine: number;
  suspension: number;
  tires: number;
  fuel: number;
}

export interface StagePalette {
  skyTop: string;
  skyBottom: string;
  sunColor: string;
  sunGlow: string;
  farHill: string;
  midHill: string;
  groundFill: string;
  groundDeep: string;
  surfaceLip: string;
  surfaceHighlight: string;
  propColor: string;
  cloudColor: string;
  dustColor: string;
  isNight?: boolean;
  aurora?: boolean;
  rainbow?: boolean;
}

export type StagePropStyle =
  | 'pine'
  | 'cactus'
  | 'rock'
  | 'lollipop'
  | 'crystal'
  | 'palm'
  | 'bamboo'
  | 'lantern'
  | 'block';

export interface StageSpec {
  id: StageId;
  name: string;
  tagline: string;
  gravity: number;
  grip: number;
  amplitude: number;
  roughness: number;
  hillRamp: number;
  fuelSpacingMeters: number;
  coinBonus: number;
  unlockCost: number;
  propStyle: StagePropStyle;
  image?: string;
  lightPalette: StagePalette;
  darkPalette: StagePalette;
}

export interface VehicleSpec {
  id: VehicleId;
  name: string;
  category: VehicleCategory;
  categoryLabel: string;
  bodyStyle: VehicleBodyStyle;
  description: string;
  unlockCost: number;
  accentColor: string;
  bodyColor: string;
  stripeColor: string;
  wheelBase: number;
  wheelRadius: number;
  chassisLength: number;
  chassisHeight: number;
  restLength: number;
  springK: number;
  damping: number;
  engineTorque: number;
  maxSpeed: number;
  airTorque: number;
  fuelCapacity: number;
  fuelDrainRate: number;
  boostForce: number;
  mass: number;
  driverOffsetX: number;
  driverOffsetY: number;
  headRadius: number;
  ratings: {
    speed: number;
    climb: number;
    stability: number;
    fuel: number;
  };
}

export interface HudSnapshot {
  distance: number;
  bestDistance: number;
  targetDistance: number; // 0 for endless
  level: number;
  speedKmh: number;
  rpm: number;
  fuel: number;
  maxFuel: number;
  boost: number;
  coinsThisRun: number;
  flips: number;
  airTimeBest: number;
  activeGas: boolean;
  activeBrake: boolean;
  activeBoost: boolean;
  gameOverReason: GameOverReason;
  isNewRecord: boolean;
  calloutText: string | null;
}

export interface RunHistoryEntry {
  id: string;
  playerName: string;
  avatarId: AvatarId;
  stage: StageId;
  vehicle: VehicleId;
  level: number;
  distance: number;
  coins: number;
  flips: number;
  airTimeBest: number;
  controlMode: ControlMode;
  reason: GameOverReason;
  createdAt: string;
}

export interface PlayerProgress {
  totalCoins: number;
  unlockedStages: StageId[];
  unlockedVehicles: VehicleId[];
  upgrades: Record<string, UpgradeLevels>;
  bestDistances: Record<string, number>;
  stageLevelsUnlocked: Record<string, number>; // 1..5 unlocked per map
  runHistory: RunHistoryEntry[];
  playerName: string;
  handle: string;
  bio: string;
  avatarId: AvatarId;
  profileCreated?: boolean;
  soundEnabled: boolean;
  musicVibe: MusicVibe;
  controlMode: ControlMode;
  selectedStage: StageId;
  selectedVehicle: VehicleId;
  selectedLevel: number; // 1..20, or 0 for Endless
}

export interface LeaderboardEntry {
  id: string;
  playerName: string;
  stage: StageId;
  vehicle: VehicleId;
  distance: number;
  coins: number;
  flips: number;
  controlMode: ControlMode;
  createdAt: string;
}

export interface ServerStats {
  totalRuns: number;
  bestDistance: number;
  totalCoins: number;
  totalFlips: number;
}
