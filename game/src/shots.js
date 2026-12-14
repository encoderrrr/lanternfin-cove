// shots.js — frozen ?shot= scenes for the screenshots: real game state,
// posed at the moments that show the whole loop (cover fight, menu,
// waiting bobber, day reckoning shop). No edits, no composites.

import { SPECIES, VIEW } from './config.js';

const byId = (id) => SPECIES.find((sp) => sp.id === id);

function spreadFish(state) {
  // Every species on show, spread across depths and the cove.
  const spots = [
    ['minnow', 430, 372, 1], ['perch', 610, 408, -1], ['trout', 800, 428, 1],
    ['carp', 520, 486, 1], ['koi', 760, 462, -1], ['pike', 660, 540, 1],
    ['eel', 470, 596, -1], ['abyss', 830, 632, -1], ['minnow', 880, 380, -1],
    ['perch', 380, 452, 1], ['carp', 880, 520, 1], ['trout', 420, 548, -1],
    ['minnow', 700, 366, 1], ['eel', 640, 648, 1], ['perch', 850, 470, -1],
  ];
  state.fish = spots.map(([id, x, y, dir], i) => ({
    species: byId(id), x, y, homeY: y,
    vx: dir * 22, size: byId(id).size * 1.05,
    phase: i * 1.37, state: 'swim', scared: 0,
  }));
}

function seedLedger(state, rows, creelRows) {
  for (const [id, count, value, bestKg] of rows) {
    state.log[id] = { count, value, bestKg };
  }
  state.creel = creelRows.map(([id, kg, value]) => ({
    species: byId(id), kg, value, size: byId(id).size,
  }));
}

function commonDay(state) {
  state.frozen = true;
  state.t = 42.5;
  state.day = 2;
  state.dayLeft = 74;
  state.coins = 86;
  state.coinsEarned = 188;
  state.dayCoinsEarned = 42;
  state.catches = 7;
  state.dayCatches = 7;
  state.best = { name: 'Glass Koi', kg: 2.8, value: 128 };
  state.score = 188 * 10 + 7 * 25 + 128 * 2;
  state.bait = 1;
  state.upgrades = { rod: 1, line: 1, lantern: 0, creel: 0 };
  seedLedger(state, [
    ['minnow', 2, 15, 0.4], ['perch', 2, 34, 1.3], ['carp', 1, 31, 2.9],
    ['trout', 1, 39, 2.2], ['koi', 1, 128, 2.8],
  ], [
    ['perch', 1.3, 19], ['carp', 2.9, 31], ['trout', 2.2, 39],
    ['minnow', 0.4, 8], ['koi', 2.8, 128],
  ]);
  spreadFish(state);
}

export function applyShot(state, name, api) {
  commonDay(state);
  if (name === 'menu') {
    state.screen = 'menu';
    state.phase = 'idle';
    return;
  }
  state.screen = 'play';
  if (name === 'cast') {
    state.phase = 'waiting';
    state.bait = 2;
    state.catches = 3; state.dayCatches = 3;
    state.dayCoinsEarned = 0; state.coinsEarned = 146; state.coins = 64;
    state.best = { name: 'Velvet Trout', kg: 2.2, value: 39 };
    state.score = 146 * 10 + 3 * 25 + 39 * 2;
    for (const sp of SPECIES) state.log[sp.id] = { count: 0, value: 0, bestKg: 0 };
    seedLedger(state, [
      ['minnow', 1, 8, 0.4], ['perch', 1, 19, 1.3], ['trout', 1, 39, 2.2],
    ], [
      ['minnow', 0.4, 8], ['perch', 1.3, 19], ['trout', 2.2, 39],
    ]);
    state.bobber = { x: 700, y: VIEW.waterY + 2 };
    const trout = state.fish.find((f) => f.species.id === 'trout');
    trout.x = 662; trout.y = VIEW.waterY + 52; trout.vx = 24; trout.state = 'nibble';
    state.biter = trout;
    state.ripples = [
      { x: 700, y: VIEW.waterY + 4, r: 26, maxR: 54, life: 0.8 },
      { x: 700, y: VIEW.waterY + 4, r: 48, maxR: 70, life: 0.45 },
    ];
    state.message = {
      text: 'Something is nibbling…',
      sub: 'Honey Corn in the water. Watch for the !',
      until: state.t + 99,
    };
    return;
  }
  if (name === 'shop') {
    state.screen = 'reckoning';
    state.phase = 'idle';
    state.dayLeft = 0;
    state.dayCatches = 9; state.catches = 12;
    state.dayCoinsEarned = 96; state.coinsEarned = 242; state.coins = 132;
    state.score = 242 * 10 + 12 * 25 + 128 * 2;
    state.upgrades = { rod: 1, line: 2, lantern: 1, creel: 0 };
    seedLedger(state, [
      ['minnow', 3, 22, 0.4], ['perch', 3, 51, 1.3], ['carp', 2, 58, 2.9],
      ['trout', 2, 74, 2.2], ['pike', 1, 88, 5.1], ['koi', 1, 128, 2.8],
    ], [
      ['perch', 1.3, 19], ['carp', 2.9, 31], ['trout', 2.2, 39],
      ['pike', 5.1, 88], ['koi', 2.8, 128], ['minnow', 0.4, 8],
    ]);
    state.shopNote = '';
    return;
  }
  // cover: the fight — a Lantern Pike on the line, splashing at the surface
  state.phase = 'reeling';
  const pike = state.fish.find((f) => f.species.id === 'pike');
  pike.x = 628; pike.y = VIEW.waterY + 40; pike.vx = -30;
  pike.size = 1.55; pike.state = 'hooked';
  state.biter = pike;
  state.bobber = { x: 628, y: VIEW.waterY + 2 };
  state.hook = {
    fish: pike, progress: 0.58, tension: 66,
    pullT: 0, pulling: true, pullDur: 0.8, strainT: 0, clickT: 0, splashT: 0,
  };
  state.held = false;
  api.splash(628, VIEW.waterY, 30, 1.25);
  for (const p of state.particles) p.life = Math.max(p.life, 0.55);
  state.ripples = [
    { x: 628, y: VIEW.waterY + 4, r: 34, maxR: 70, life: 0.85 },
    { x: 628, y: VIEW.waterY + 4, r: 58, maxR: 90, life: 0.5 },
  ];
  state.message = {
    text: 'Hooked — Lantern Pike!',
    sub: 'Hold to reel. Ease off when it runs!',
    until: state.t + 99,
  };
}
