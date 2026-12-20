import type {
  UpgradeLevels,
  VehicleBodyStyle,
  VehicleCategory,
  VehicleId,
  VehicleSpec,
} from '../types/game.ts';

interface VehicleSeed {
  id: string;
  name: string;
  category: VehicleCategory;
  categoryLabel: string;
  bodyStyle: VehicleBodyStyle;
  description: string;
  unlockCost: number;
  bodyColor: string;
  accentColor: string;
  stripeColor: string;
  speed: number;
  climb: number;
  stability: number;
  fuel: number;
}

// Realistic progression pricing: starter Jeep free, top hyper/sci-fi rigs require real grinding!
const SEEDS: VehicleSeed[] = [
  // Off-Road 4x4 (5)
  { id: 'jeep', name: 'Wrangler 4x4', category: 'offroad', categoryLabel: '4x4 SUV', bodyStyle: 'jeep', description: 'Open-top trail SUV with steel bull bar and balanced torque.', unlockCost: 0, bodyColor: '#B91C1C', accentColor: '#F97316', stripeColor: '#F1F5F9', speed: 70, climb: 80, stability: 84, fuel: 76 },
  { id: 'canyon', name: 'Canyon Defender', category: 'offroad', categoryLabel: '4x4 SUV', bodyStyle: 'jeep', description: 'Lifted rock crawler with roof rack and upgraded shocks.', unlockCost: 3500, bodyColor: '#92400E', accentColor: '#F59E0B', stripeColor: '#FEF3C7', speed: 74, climb: 85, stability: 86, fuel: 78 },
  { id: 'safari', name: 'Land Expedition', category: 'offroad', categoryLabel: 'Overland', bodyStyle: 'truck', description: 'Long-wheelbase diesel rig built with an oversized fuel tank.', unlockCost: 6800, bodyColor: '#3F6212', accentColor: '#84CC16', stripeColor: '#ECFCCB', speed: 72, climb: 82, stability: 88, fuel: 92 },
  { id: 'mud', name: 'Trail Blazer', category: 'offroad', categoryLabel: '4x4 SUV', bodyStyle: 'jeep', description: 'Snorkel-equipped mud runner tuned for slick ridges.', unlockCost: 11500, bodyColor: '#0F766E', accentColor: '#2DD4BF', stripeColor: '#CCFBF1', speed: 78, climb: 88, stability: 82, fuel: 80 },
  { id: 'summit', name: 'Alpine Bronco', category: 'offroad', categoryLabel: 'Overland', bodyStyle: 'truck', description: 'High-clearance mountain cruiser with twin-bypass springs.', unlockCost: 18000, bodyColor: '#1D4ED8', accentColor: '#38BDF8', stripeColor: '#E0F2FE', speed: 80, climb: 86, stability: 90, fuel: 84 },

  // Desert & Rally (5)
  { id: 'buggy', name: 'Sand Rail GT', category: 'rally', categoryLabel: 'Sand Rail', bodyStyle: 'buggy', description: 'Tubular chrome dune buggy built for effortless backflips.', unlockCost: 4800, bodyColor: '#D97706', accentColor: '#FACC15', stripeColor: '#1E293B', speed: 89, climb: 78, stability: 74, fuel: 68 },
  { id: 'dakar', name: 'Dakar Raid', category: 'rally', categoryLabel: 'Rally Raid', bodyStyle: 'truck', description: 'Factory desert rally truck with long-travel suspension.', unlockCost: 14500, bodyColor: '#DC2626', accentColor: '#F59E0B', stripeColor: '#FFFFFF', speed: 88, climb: 84, stability: 85, fuel: 92 },
  { id: 'viper', name: 'Dune Viper', category: 'rally', categoryLabel: 'Sand Rail', bodyStyle: 'buggy', description: 'Mid-engine desert rail with punchy mid-air rotation.', unlockCost: 22500, bodyColor: '#6D28D9', accentColor: '#E879F9', stripeColor: '#F5D0FE', speed: 93, climb: 82, stability: 76, fuel: 74 },
  { id: 'baja', name: 'Baja Trophy', category: 'rally', categoryLabel: 'Rally Raid', bodyStyle: 'buggy', description: 'Wide-track desert racer built to clear massive crests.', unlockCost: 31000, bodyColor: '#EA580C', accentColor: '#FB923C', stripeColor: '#FFF7ED', speed: 92, climb: 87, stability: 82, fuel: 78 },
  { id: 'shark', name: 'Nomad RS', category: 'rally', categoryLabel: 'Sand Rail', bodyStyle: 'buggy', description: 'Carbon-frame dune jumper with razor-sharp throttle.', unlockCost: 42000, bodyColor: '#0369A1', accentColor: '#22D3EE', stripeColor: '#ECFEFF', speed: 96, climb: 86, stability: 80, fuel: 78 },

  // Bikes & ATVs (5)
  { id: 'bike', name: 'Enduro 450', category: 'bikes', categoryLabel: 'Motocross', bodyStyle: 'bike', description: 'Real-frame 4-stroke dirt bike engineered for fast flips.', unlockCost: 5500, bodyColor: '#047857', accentColor: '#34D399', stripeColor: '#ECFDF5', speed: 91, climb: 82, stability: 64, fuel: 74 },
  { id: 'mxpro', name: 'Supercross Pro', category: 'bikes', categoryLabel: 'Motocross', bodyStyle: 'bike', description: 'Factory race bike with inverted forks and high RPM.', unlockCost: 13500, bodyColor: '#BE123C', accentColor: '#FB7185', stripeColor: '#FFE4E6', speed: 95, climb: 86, stability: 64, fuel: 72 },
  { id: 'scrambler', name: 'Cafe Scrambler', category: 'bikes', categoryLabel: 'Scrambler', bodyStyle: 'bike', description: 'Classic steel-frame trail bike with smooth throttle feel.', unlockCost: 21000, bodyColor: '#A16207', accentColor: '#FDE047', stripeColor: '#FEF9C3', speed: 88, climb: 84, stability: 70, fuel: 80 },
  { id: 'quad', name: 'Raptor ATV', category: 'bikes', categoryLabel: 'Sport Quad', bodyStyle: 'kart', description: 'Wide-stance four-wheel ATV blending agility and grip.', unlockCost: 29500, bodyColor: '#1D4ED8', accentColor: '#60A5FA', stripeColor: '#DBEAFE', speed: 86, climb: 88, stability: 84, fuel: 80 },
  { id: 'chopper', name: 'Street Stunt', category: 'bikes', categoryLabel: 'Custom Bike', bodyStyle: 'bike', description: 'Twin-exhaust stunt bike made for double-flip combos.', unlockCost: 48000, bodyColor: '#7E22CE', accentColor: '#F472B6', stripeColor: '#FAE8FF', speed: 94, climb: 86, stability: 68, fuel: 78 },

  // Monster & Heavy (5)
  { id: 'monster', name: 'Grizzly Monster', category: 'heavy', categoryLabel: 'Monster 4x4', bodyStyle: 'monster', description: 'Oversized 66-inch mud tires that flatten rough craters.', unlockCost: 26000, bodyColor: '#1E3A8A', accentColor: '#38BDF8', stripeColor: '#93C5FD', speed: 75, climb: 94, stability: 88, fuel: 84 },
  { id: 'crusher', name: 'Titan Crusher', category: 'heavy', categoryLabel: 'Monster 4x4', bodyStyle: 'monster', description: 'Supercharged V8 monster pickup with dual roll bars.', unlockCost: 39000, bodyColor: '#991B1B', accentColor: '#F97316', stripeColor: '#FDE047', speed: 78, climb: 96, stability: 90, fuel: 86 },
  { id: 'dozer', name: 'Glacier Hauler', category: 'heavy', categoryLabel: 'Arctic Rig', bodyStyle: 'monster', description: 'Insulated heavy polar climber with huge icy grip.', unlockCost: 54000, bodyColor: '#075985', accentColor: '#7DD3FC', stripeColor: '#F0F9FF', speed: 73, climb: 97, stability: 94, fuel: 92 },
  { id: 'quarry', name: 'Quarry Dumper', category: 'heavy', categoryLabel: 'Mining Truck', bodyStyle: 'truck', description: 'Heavy steel dump truck carrying a massive fuel cell.', unlockCost: 68000, bodyColor: '#B45309', accentColor: '#FACC15', stripeColor: '#1E293B', speed: 70, climb: 93, stability: 96, fuel: 98 },
  { id: 'logger', name: 'Timber Rig', category: 'heavy', categoryLabel: 'Heavy Rig', bodyStyle: 'monster', description: 'Six-lug forestry beast built for vertical mountain runs.', unlockCost: 82000, bodyColor: '#14532D', accentColor: '#4ADE80', stripeColor: '#DCFCE7', speed: 76, climb: 98, stability: 92, fuel: 90 },

  // Speed & Street (4)
  { id: 'hatch', name: 'RS Turbo Hatch', category: 'speed', categoryLabel: 'Hot Hatch', bodyStyle: 'jeep', description: 'Rally-spec turbocharged hatchback with crisp cornering.', unlockCost: 9500, bodyColor: '#0E7490', accentColor: '#67E8F9', stripeColor: '#ECFEFF', speed: 88, climb: 80, stability: 84, fuel: 80 },
  { id: 'drift', name: 'Apex GT Coupe', category: 'speed', categoryLabel: 'Track GT', bodyStyle: 'formula', description: 'Low-slung widebody coupe with rear carbon wing.', unlockCost: 34000, bodyColor: '#BE185D', accentColor: '#F472B6', stripeColor: '#FFFFFF', speed: 96, climb: 78, stability: 86, fuel: 74 },
  { id: 'police', name: 'Interceptor V8', category: 'speed', categoryLabel: 'Pursuit Unit', bodyStyle: 'formula', description: 'Armored highway cruiser with roof light bar.', unlockCost: 58000, bodyColor: '#0F172A', accentColor: '#38BDF8', stripeColor: '#F8FAFC', speed: 96, climb: 86, stability: 88, fuel: 84 },
  { id: 'formula', name: 'Pikes Peak F1', category: 'speed', categoryLabel: 'Open Wheel', bodyStyle: 'formula', description: 'Aero hill-climb racer with front splitter & DRS wing.', unlockCost: 95000, bodyColor: '#DC2626', accentColor: '#FDE047', stripeColor: '#FFFFFF', speed: 99, climb: 86, stability: 90, fuel: 78 },

  // Sci-Fi & Special (4)
  { id: 'rainbow', name: 'Apex Kart Pro', category: 'scifi', categoryLabel: 'Racing Kart', bodyStyle: 'kart', description: 'Lightweight tubular sprint kart built for snappy flips.', unlockCost: 2400, bodyColor: '#E11D48', accentColor: '#FACC15', stripeColor: '#38BDF8', speed: 86, climb: 84, stability: 88, fuel: 82 },
  { id: 'rover', name: 'Apollo Rover', category: 'scifi', categoryLabel: 'Lunar EV', bodyStyle: 'rover', description: 'NASA-inspired articulated space rover with solar deck.', unlockCost: 46000, bodyColor: '#475569', accentColor: '#818CF8', stripeColor: '#E0E7FF', speed: 82, climb: 90, stability: 96, fuel: 98 },
  { id: 'cyber', name: 'Cyber Truck X', category: 'scifi', categoryLabel: 'Electric EV', bodyStyle: 'truck', description: 'Stainless exoskeleton pickup with brutal instant torque.', unlockCost: 88000, bodyColor: '#64748B', accentColor: '#22D3EE', stripeColor: '#F1F5F9', speed: 92, climb: 95, stability: 94, fuel: 94 },
  { id: 'mars', name: 'Exo Mars Rig', category: 'scifi', categoryLabel: 'Deep Space', bodyStyle: 'rover', description: 'Flagship planetary explorer engineered for low gravity.', unlockCost: 120000, bodyColor: '#C2410C', accentColor: '#FDE047', stripeColor: '#FFF7ED', speed: 89, climb: 94, stability: 96, fuel: 98 },
];

function buildVehicle(seed: VehicleSeed): VehicleSpec {
  const s = seed.bodyStyle;
  const wheelRadius =
    s === 'monster' ? 28 : s === 'rover' ? 22 : s === 'truck' ? 22 : s === 'bike' ? 19 : s === 'kart' ? 16 : 20;
  const wheelBase =
    s === 'rover' ? 98 : s === 'monster' ? 90 : s === 'truck' ? 88 : s === 'bike' ? 72 : s === 'kart' ? 66 : 80;
  const chassisLength =
    s === 'rover' ? 126 : s === 'monster' ? 118 : s === 'truck' ? 116 : s === 'bike' ? 92 : s === 'kart' ? 88 : 112;
  const chassisHeight =
    s === 'monster' ? 32 : s === 'truck' ? 30 : s === 'bike' ? 20 : s === 'kart' ? 18 : s === 'formula' ? 18 : 26;
  const mass =
    s === 'monster' ? 1.2 : s === 'truck' ? 1.12 : s === 'bike' ? 0.72 : s === 'kart' ? 0.78 : s === 'buggy' ? 0.85 : 0.96;

  return {
    id: seed.id,
    name: seed.name,
    category: seed.category,
    categoryLabel: seed.categoryLabel,
    bodyStyle: seed.bodyStyle,
    description: seed.description,
    unlockCost: seed.unlockCost,
    accentColor: seed.accentColor,
    bodyColor: seed.bodyColor,
    stripeColor: seed.stripeColor,
    wheelBase,
    wheelRadius,
    chassisLength,
    chassisHeight,
    restLength: s === 'monster' ? 34 : s === 'rover' ? 31 : 28,
    springK: s === 'monster' ? 58 : s === 'bike' ? 40 : 45,
    damping: s === 'monster' ? 7.8 : s === 'bike' ? 5.8 : 6.8,
    engineTorque: 950 + seed.climb * 3.5,
    maxSpeed: 395 + seed.speed * 1.9,
    // Strong responsive mid-air flip torque!
    airTorque: s === 'bike' ? 13.5 : s === 'buggy' || s === 'kart' ? 11.8 : s === 'formula' ? 10.6 : 9.6,
    fuelCapacity: 90 + Math.round(seed.fuel * 0.65),
    fuelDrainRate: Math.max(1.8, 3.1 - seed.fuel * 0.011),
    boostForce: 490 + seed.speed * 1.85,
    mass,
    driverOffsetX: s === 'rover' ? 2 : s === 'bike' ? -2 : -4,
    driverOffsetY: s === 'monster' ? -26 : s === 'bike' ? -24 : -21,
    headRadius: 10,
    ratings: {
      speed: seed.speed,
      climb: seed.climb,
      stability: seed.stability,
      fuel: seed.fuel,
    },
  };
}

export const VEHICLE_LIST: VehicleSpec[] = SEEDS.map(buildVehicle);

export const VEHICLES: Record<VehicleId, VehicleSpec> = VEHICLE_LIST.reduce(
  (acc, v) => {
    acc[v.id] = v;
    return acc;
  },
  {} as Record<VehicleId, VehicleSpec>
);

export const VEHICLE_CATEGORIES: Array<{ id: VehicleCategory | 'all'; label: string }> = [
  { id: 'all', label: 'All (28)' },
  { id: 'offroad', label: '4x4' },
  { id: 'rally', label: 'Rally' },
  { id: 'bikes', label: 'Bikes' },
  { id: 'heavy', label: 'Heavy' },
  { id: 'speed', label: 'Speed' },
  { id: 'scifi', label: 'Special' },
];

export const MAX_UPGRADE_LEVEL = 5;

export function getUpgradeCost(currentLevel: number): number {
  const table = [400, 1200, 2800, 6000, 12000];
  return table[Math.min(currentLevel, table.length - 1)] ?? 12000;
}

export function getEffectiveVehicle(base: VehicleSpec, upgrades?: UpgradeLevels): VehicleSpec {
  const u = upgrades ?? { engine: 1, suspension: 1, tires: 1, fuel: 1 };
  return {
    ...base,
    engineTorque: base.engineTorque * (1 + (u.engine - 1) * 0.14),
    maxSpeed: base.maxSpeed * (1 + (u.engine - 1) * 0.08),
    springK: base.springK * (1 + (u.suspension - 1) * 0.08),
    damping: base.damping * (1 + (u.suspension - 1) * 0.09),
    airTorque: base.airTorque * (1 + (u.tires - 1) * 0.08),
    fuelCapacity: Math.round(base.fuelCapacity * (1 + (u.fuel - 1) * 0.18)),
    fuelDrainRate: base.fuelDrainRate * Math.max(0.68, 1 - (u.fuel - 1) * 0.06),
  };
}
