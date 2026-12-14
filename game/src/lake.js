// lake.js — who lives in the water: spawning by depth and rarity,
// lazy swimming, and the curious approach to a bobber.

import { SPECIES, FISH_IN_WATER, VIEW } from './config.js';

const LEFT = 285, RIGHT = VIEW.panelX - 25;
export const depthY = (d) => VIEW.waterY + 55 + d * (VIEW.h - VIEW.waterY - 105);

// Weighted species roll: rarity gates the deep, the lantern lifts it,
// later days grow richer. Bait preference is applied when a fish bites.
export function rollSpecies(rng, day, lanternLevel) {
  const weights = SPECIES.map((sp, i) => {
    const base = [30, 26, 18, 15, 8, 6, 3.2, 1.4][i];
    const rareBoost = i >= 4 ? 1 + lanternLevel * 0.45 + (day - 1) * 0.18 : 1;
    return base * rareBoost;
  });
  let roll = rng.next() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < SPECIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return SPECIES[i];
  }
  return SPECIES[0];
}

export function spawnFish(rng, day, lanternLevel, anywhere = false) {
  const species = rollSpecies(rng, day, lanternLevel);
  const dir = rng.chance(0.5) ? 1 : -1;
  return {
    species,
    x: anywhere ? rng.range(LEFT + 40, RIGHT - 40)
                : (dir > 0 ? LEFT - 60 : RIGHT + 60),
    y: depthY(species.depth) + rng.range(-26, 26),
    homeY: 0, // set below once y is known
    vx: dir * rng.range(14, 34) * (1.25 - species.size * 0.25),
    size: species.size * rng.range(0.85, 1.2),
    phase: rng.range(0, Math.PI * 2),
    state: 'swim',       // swim | approach | nibble | hooked | flee
    scared: 0,
  };
}

export function stockLake(state) {
  state.fish = [];
  for (let i = 0; i < FISH_IN_WATER; i++) {
    const f = spawnFish(state.rng, state.day, state.upgrades.lantern, true);
    f.homeY = f.y;
    state.fish.push(f);
  }
}

// One frame of fish behaviour. The bobber (when cast) draws the nearest
// tempted fish in; main.js decides when curiosity becomes a bite.
export function updateFish(state, dt, t) {
  const bob = state.bobber;
  for (const f of state.fish) {
    f.phase += dt * (2.2 + Math.abs(f.vx) * 0.05);
    if (f.state === 'hooked') continue; // main.js drags the hooked fish
    if (f.state === 'approach' && bob) {
      const tx = bob.x, ty = bob.y + 46;
      const dx = tx - f.x, dy = ty - f.y;
      const dist = Math.hypot(dx, dy) || 1;
      const speed = 95;
      f.x += (dx / dist) * speed * dt;
      f.y += (dy / dist) * speed * dt;
      f.vx = dx >= 0 ? Math.abs(f.vx) : -Math.abs(f.vx);
      if (dist < 26) f.state = 'nibble';
      continue;
    }
    if (f.state === 'nibble' && bob) {
      f.x = bob.x + Math.sin(t * 3.1 + f.phase) * 22;
      f.y = bob.y + 46 + Math.cos(t * 4.3 + f.phase) * 7;
      f.vx = Math.cos(t * 3.1 + f.phase) >= 0 ? 20 : -20;
      continue;
    }
    if (f.scared > 0) f.scared -= dt;
    const speedScale = f.scared > 0 ? 3.2 : 1;
    f.x += f.vx * speedScale * dt;
    f.y += Math.sin(t * 1.4 + f.phase) * 7 * dt
         + (f.homeY - f.y) * 0.25 * dt;
    if (f.x < LEFT - 90 || f.x > RIGHT + 90) {
      const fresh = spawnFish(state.rng, state.day, state.upgrades.lantern);
      fresh.homeY = fresh.y;
      Object.assign(f, fresh);
    }
  }
}

// Pick who takes the bait: tempted by it, near the bobber, and — on a
// lucky lantern day — occasionally something much rarer than expected.
export function chooseBiter(state) {
  const bob = state.bobber;
  if (!bob) return null;
  const tempted = state.fish.filter(
    (f) => f.state === 'swim' && f.species.bait.includes(state.bait));
  const pool = tempted.length ? tempted : state.fish.filter((f) => f.state === 'swim');
  if (!pool.length) return null;
  pool.sort((a, b) =>
    (Math.abs(a.x - bob.x) + Math.abs(a.y - bob.y) * 0.6)
    - (Math.abs(b.x - bob.x) + Math.abs(b.y - bob.y) * 0.6));
  // Usually the nearest tempted fish; sometimes the second or third,
  // which keeps casts from feeling rigged to one shadow.
  const idx = Math.min(pool.length - 1,
    state.rng.chance(0.68) ? 0 : state.rng.int(1, Math.min(2, pool.length - 1)));
  return pool[idx];
}

export function scareFish(state, x, radius = 150) {
  for (const f of state.fish) {
    if (f.state === 'swim' && Math.abs(f.x - x) < radius) {
      f.scared = 1.6;
      f.vx = (f.x < x ? -1 : 1) * Math.abs(f.vx) * 1.4;
    }
  }
}
