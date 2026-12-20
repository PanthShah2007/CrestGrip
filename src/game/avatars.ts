import type { AvatarId, AvatarSpec } from '../types/game.ts';

export const AVATAR_LIST: AvatarSpec[] = [
  {
    id: 'rally',
    name: 'Apex Driver',
    role: 'Trail Specialist',
    image: '/src/assets/images/avatar_rally_red_1797755658978.jpg',
    accent: '#EA580C',
  },
  {
    id: 'desert',
    name: 'Dune Runner',
    role: 'Sand & Jump Pilot',
    image: '/src/assets/images/avatar_desert_ace_1797755659328.jpg',
    accent: '#D97706',
  },
  {
    id: 'arctic',
    name: 'Ridge Climber',
    role: 'Glacier Tactician',
    image: '/src/assets/images/avatar_arctic_pro_1797755658718.jpg',
    accent: '#0284C7',
  },
  {
    id: 'lunar',
    name: 'Orbit Pilot',
    role: 'Low-Gravity Ace',
    image: '/src/assets/images/avatar_lunar_pilot_1797755660932.jpg',
    accent: '#6366F1',
  },
  {
    id: 'neon',
    name: 'Neon Drifter',
    role: 'Night Drift Pro',
    image: '/src/assets/images/avatar_neon_drifter_1797759870741.jpg',
    accent: '#8B5CF6',
  },
  {
    id: 'moto',
    name: 'Moto Stunt',
    role: 'Backflip Specialist',
    image: '/src/assets/images/avatar_moto_pro_1797759889554.jpg',
    accent: '#65A30D',
  },
  {
    id: 'jungle',
    name: 'Trail Scout',
    role: 'Expedition Driver',
    image: '/src/assets/images/avatar_jungle_scout_1797759871616.jpg',
    accent: '#15803D',
  },
  {
    id: 'solar',
    name: 'Formula Ace',
    role: 'Aero Speed King',
    image: '/src/assets/images/avatar_solar_racer_1797759872000.jpg',
    accent: '#DC2626',
  },
  {
    id: 'volcano',
    name: 'Lava Legend',
    role: 'Heavy Truck Boss',
    image: '/src/assets/images/avatar_volcano_boss_1797759871429.jpg',
    accent: '#F97316',
  },
  {
    id: 'synth',
    name: 'Synth Pilot',
    role: 'Retro Turbo Racer',
    image: '/src/assets/images/avatar_cyber_synth_1797759872865.jpg',
    accent: '#EC4899',
  },
];

export const AVATARS: Record<AvatarId, AvatarSpec> = AVATAR_LIST.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<AvatarId, AvatarSpec>
);
