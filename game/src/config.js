// config.js — the cove's rulebook: species, baits, shop upgrades,
// day length and scoring. Pure data; main.js runs it, render.js draws it.

export const VIEW = { w: 1280, h: 720, panelX: 980, waterY: 302 };
export const ANGLER = { x: 188, deckY: 340, tipX: 296, tipY: 204 };
export const DAY_SECONDS = 180;          // one market day, dawn to dusk
export const FISH_IN_WATER = 15;

// Eight original species. depth: 0 shallows .. 1 the deep dark.
// bait: which baits tempt it (0 worm, 1 glow lure, 2 honey corn).
export const SPECIES = [
  { id: 'minnow',  name: 'Moon Minnow',       depth: 0.10, size: 0.55, kg: [0.1, 0.4],  price: 6,   rarity: 'common',    body: '#cfe6f2', fin: '#7fb6d9', stripe: '#5b93b8', bait: [0, 2],    fight: 0.35 },
  { id: 'perch',   name: 'Ember Perch',       depth: 0.28, size: 0.8,  kg: [0.4, 1.4],  price: 14,  rarity: 'common',    body: '#f2a65a', fin: '#c96f2e', stripe: '#8a4a1d', bait: [0, 2],    fight: 0.55 },
  { id: 'carp',    name: 'Brine Carp',        depth: 0.45, size: 1.05, kg: [1.2, 3.6],  price: 26,  rarity: 'uncommon',  body: '#b8a15e', fin: '#7d6a35', stripe: '#5e4f24', bait: [2, 0],    fight: 0.75 },
  { id: 'trout',   name: 'Velvet Trout',      depth: 0.38, size: 0.95, kg: [0.8, 2.6],  price: 34,  rarity: 'uncommon',  body: '#8fd0c2', fin: '#e58bb1', stripe: '#2e7d6b', bait: [1, 0],    fight: 0.85 },
  { id: 'eel',     name: 'Dusk Eel',          depth: 0.68, size: 1.15, kg: [0.9, 3.0],  price: 48,  rarity: 'rare',      body: '#5b5f9e', fin: '#34386b', stripe: '#a8b2ff', bait: [1],       fight: 1.0 },
  { id: 'pike',    name: 'Lantern Pike',      depth: 0.55, size: 1.35, kg: [2.0, 6.5],  price: 72,  rarity: 'rare',      body: '#4f9e6e', fin: '#f2d06b', stripe: '#1f5c3a', bait: [1, 2],    fight: 1.25 },
  { id: 'koi',     name: 'Glass Koi',         depth: 0.32, size: 1.0,  kg: [1.0, 3.2],  price: 110, rarity: 'epic',      body: '#fdf3e3', fin: '#e4572e', stripe: '#e4572e', bait: [2],       fight: 1.1 },
  { id: 'abyss',   name: 'Abyss Lanternfish', depth: 0.9,  size: 1.25, kg: [1.6, 5.2],  price: 190, rarity: 'legendary', body: '#2b3a67', fin: '#ffd166', stripe: '#7fe7dc', bait: [1],       fight: 1.5 },
];

export const BAITS = [
  { name: 'Worm',       note: 'shallows love it',   color: '#e58bb1' },
  { name: 'Glow Lure',  note: 'calls the deep',     color: '#7fe7dc' },
  { name: 'Honey Corn', note: 'sweet-tooth fish',   color: '#ffd166' },
];

// Shop upgrades: three levels each, bought with coins from sold fish.
export const UPGRADES = [
  { id: 'rod',     name: 'Sturdy Rod',    note: '+reel speed',       costs: [60, 140, 280] },
  { id: 'line',    name: 'Silk Line',     note: '+tension room',     costs: [50, 120, 240] },
  { id: 'lantern', name: 'Lucky Lantern', note: '+rare fish',        costs: [80, 180, 360] },
  { id: 'creel',   name: 'Deep Creel',    note: '+10% sale price',   costs: [70, 160, 320] },
];

export const RARITY_COLORS = {
  common: '#cfe6f2', uncommon: '#8fd0c2', rare: '#7fb6ff',
  epic: '#e58bb1', legendary: '#ffd166',
};

// Score: coins earned, catches landed, and a bonus for the best fish.
export function dayScore({ coinsEarned, catches, bestValue }) {
  return coinsEarned * 10 + catches * 25 + bestValue * 2;
}
