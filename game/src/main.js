// main.js — Lanternfin Cove's run state and rules: aim, charge, cast,
// wait for the bite, strike, fight the fish on the tension meter,
// count the catch in the ledger, sell it in the shop, beat the dusk.

import { ANGLER, BAITS, DAY_SECONDS, SPECIES, UPGRADES, VIEW, dayScore } from './config.js';
import { chooseBiter, scareFish, spawnFish, stockLake, updateFish } from './lake.js';
import { draw, LAYOUT } from './render.js';
import { attachInput } from './input.js';
import { ensureAudio, sfx, toggleMute } from './audio.js';
import { makeRng } from './random.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

export function createState(seed = 20261214) {
  const state = {
    rng: makeRng(seed), t: 0, frozen: false, paused: false, muted: false,
    screen: 'menu',           // menu | play | shop | reckoning
    phase: 'idle',            // idle|charging|casting|waiting|bite|reeling|catch
    day: 1, dayLeft: DAY_SECONDS, dayOverPending: false,
    coins: 40, coinsEarned: 0, dayCoinsEarned: 0,
    catches: 0, dayCatches: 0, escaped: 0, snapped: 0,
    log: {}, creel: [], best: null, score: 0,
    bait: 0, upgrades: { rod: 0, line: 0, lantern: 0, creel: 0 },
    aim: { x: 640, y: VIEW.waterY }, power: 0, powerDir: 1,
    cast: null, bobber: null, biter: null,
    waitT: 0, biteT: 0, nibbleT: 0, catchT: 0,
    hook: null, lastCatch: null, held: false,
    message: null, particles: [], ripples: [], fish: [],
    soldFlash: 0, shopNote: '',
  };
  for (const sp of SPECIES) state.log[sp.id] = { count: 0, value: 0, bestKg: 0 };
  stockLake(state);
  return state;
}

const state = createState();

export const creelValue = (s = state) =>
  s.creel.reduce((sum, c) => sum + c.value, 0);
export const sellPrice = (s = state) =>
  Math.round(creelValue(s) * (1 + 0.1 * s.upgrades.creel));

function refreshScore() {
  state.score = dayScore({
    coinsEarned: state.coinsEarned,
    catches: state.catches,
    bestValue: state.best ? state.best.value : 0,
  });
}

function say(text, sub = '', seconds = 2.4) {
  state.message = { text, sub, until: state.t + seconds };
}

function splash(x, y, count = 22, power = 1) {
  for (let i = 0; i < count; i++) {
    state.particles.push({
      x, y, vx: state.rng.range(-70, 70) * power,
      vy: state.rng.range(-190, -60) * power,
      life: state.rng.range(0.35, 0.8), maxLife: 0.8,
      r: state.rng.range(1.5, 3.6),
      color: state.rng.chance(0.3) ? '#ffffff' : '#bfe9ff',
    });
  }
  state.ripples.push({ x, y: VIEW.waterY + 4, r: 6, maxR: 54 * power, life: 1 });
}

export function startDay(day = state.day) {
  state.day = day;
  state.dayLeft = DAY_SECONDS;
  state.dayOverPending = false;
  state.dayCatches = 0;
  state.dayCoinsEarned = 0;
  state.phase = 'idle';
  state.bobber = null; state.biter = null; state.hook = null; state.cast = null;
  stockLake(state);
  state.screen = 'play';
  say(`Day ${day} at Lanternfin Cove`,
      'Aim with the mouse — hold to charge, release to cast.', 3.2);
}

export function newRun() {
  const fresh = createState(state.rng.int(1, 1e9));
  Object.assign(state, fresh);
  startDay(1);
}

function launchCast() {
  const reach = 330 + state.power * (state.aim.x - 330);
  const targetX = Math.max(345, Math.min(VIEW.panelX - 45, reach));
  state.cast = {
    t: 0, dur: 0.68,
    fromX: ANGLER.tipX, fromY: ANGLER.tipY,
    toX: targetX, toY: VIEW.waterY + 2,
    x: ANGLER.tipX, y: ANGLER.tipY,
  };
  state.phase = 'casting';
  state.bobber = null;
  sfx.cast();
}

function landBobber() {
  const x = state.cast.toX;
  state.bobber = { x, y: VIEW.waterY + 2 };
  state.cast = null;
  state.phase = 'waiting';
  state.waitT = state.rng.range(1.6, 3.8);
  state.nibbleT = state.rng.range(0.5, 1.1);
  state.biter = chooseBiter(state);
  if (state.biter) state.biter.state = 'approach';
  splash(x, VIEW.waterY, 20, 0.9);
  sfx.splash();
  say('Bobber down…', `${BAITS[state.bait].name} in the water. Watch for the !`, 1.8);
}

function clearLine(message, sub) {
  if (state.biter && state.biter.state !== 'hooked') state.biter.state = 'swim';
  state.biter = null; state.bobber = null; state.hook = null; state.cast = null;
  state.phase = 'idle'; state.held = false;
  if (message) say(message, sub, 2.6);
  if (state.dayOverPending) endDay();
}

function strike() {
  if (state.phase === 'waiting') {
    if (state.bobber) scareFish(state, state.bobber.x);
    sfx.escape();
    clearLine('Too soon!', 'You yanked the bait away. Wait for the !');
    return;
  }
  if (state.phase !== 'bite' || !state.biter) return;
  const fish = state.biter;
  fish.state = 'hooked';
  state.phase = 'reeling';
  state.hook = {
    fish, progress: 0.22, tension: 34,
    pullT: state.rng.range(0.7, 1.4), pulling: false, pullDur: 0,
    strainT: 0, clickT: 0, splashT: 0,
  };
  splash(fish.x, VIEW.waterY, 30, 1.2);
  sfx.hook();
  say(`Hooked — ${fish.species.name}!`,
      'Hold to reel. Ease off when it runs!', 2.2);
}

export function landCatch(fish) {
  const sp = fish.species;
  const kg = Math.round(state.rng.range(sp.kg[0], sp.kg[1])
    * (0.8 + fish.size * 0.25) * 10) / 10;
  const avgKg = (sp.kg[0] + sp.kg[1]) / 2;
  const value = Math.max(2, Math.round(sp.price * (0.55 + 0.65 * kg / avgKg)));
  const caught = { species: sp, kg, value, size: fish.size };
  state.creel.push(caught);
  state.catches += 1; state.dayCatches += 1;
  const entry = state.log[sp.id];
  entry.count += 1; entry.value += value;
  entry.bestKg = Math.max(entry.bestKg, kg);
  if (!state.best || value > state.best.value) {
    state.best = { name: sp.name, kg, value };
  }
  state.lastCatch = caught;
  state.phase = 'catch'; state.catchT = 3.0;
  state.bobber = null; state.biter = null; state.hook = null; state.held = false;
  // The lake restocks the empty spot with a fresh shadow.
  const fresh = spawnFish(state.rng, state.day, state.upgrades.lantern);
  fresh.homeY = fresh.y;
  Object.assign(fish, fresh);
  splash(315, VIEW.waterY, 34, 1.25);
  sfx.catchFish(sp.rarity === 'epic' || sp.rarity === 'legendary');
  refreshScore();
  return caught;
}

function loseFish(kind) {
  const fish = state.hook ? state.hook.fish : state.biter;
  if (fish) {
    fish.state = 'swim'; fish.scared = 2;
    fish.vx = Math.abs(fish.vx) * 1.6;
    splash(fish.x, VIEW.waterY, 26, 1.1);
  }
  if (kind === 'snap') { state.snapped += 1; sfx.snap(); }
  else { state.escaped += 1; sfx.escape(); }
  clearLine(kind === 'snap' ? 'The line snapped!' : 'It shook free…',
    kind === 'snap' ? 'Ease off in the red — or buy silk line.'
                    : 'Keep some tension on, always.');
}

export function sellCreel() {
  if (!state.creel.length) { state.shopNote = 'The creel is empty.'; sfx.denied(); return 0; }
  const amount = sellPrice();
  state.coins += amount;
  state.coinsEarned += amount;
  state.dayCoinsEarned += amount;
  state.creel = [];
  state.soldFlash = 1;
  state.shopNote = `Sold the creel for ${amount} coins.`;
  sfx.coin();
  refreshScore();
  return amount;
}

export function buyUpgrade(index) {
  const up = UPGRADES[index];
  const level = state.upgrades[up.id];
  if (level >= 3) { state.shopNote = `${up.name} is fully upgraded.`; sfx.denied(); return false; }
  const cost = up.costs[level];
  if (state.coins < cost) {
    state.shopNote = `${up.name} costs ${cost} — sell more fish first.`;
    sfx.denied(); return false;
  }
  state.coins -= cost;
  state.upgrades[up.id] = level + 1;
  state.shopNote = `${up.name} upgraded to level ${level + 1}.`;
  sfx.buy();
  return true;
}

function endDay() {
  state.screen = 'reckoning';
  state.phase = 'idle';
  state.bobber = null; state.biter = null; state.hook = null;
  state.shopNote = '';
  sfx.bell();
}

const inRect = (p, r) => p && p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;

function press(pos) {
  ensureAudio();
  if (state.frozen) return;
  if (state.screen === 'menu') {
    if (!pos || inRect(pos, LAYOUT.startButton)) { sfx.click(); newRun(); }
    return;
  }
  if (state.screen === 'shop' || state.screen === 'reckoning') {
    if (pos && inRect(pos, LAYOUT.sellButton)) { sellCreel(); return; }
    if (pos) {
      for (let i = 0; i < UPGRADES.length; i++) {
        if (inRect(pos, LAYOUT.upgradeButtons[i])) { buyUpgrade(i); return; }
      }
    }
    if (!pos || inRect(pos, LAYOUT.closeButton)) {
      sfx.click();
      if (state.screen === 'reckoning') startDay(state.day + 1);
      else state.screen = 'play';
    }
    return;
  }
  if (state.paused) { state.paused = false; return; }
  if (pos && pos.x >= VIEW.panelX) {
    for (let i = 0; i < BAITS.length; i++) {
      if (inRect(pos, LAYOUT.baitButtons[i]) && state.phase === 'idle') {
        state.bait = i; sfx.click();
        say(`${BAITS[i].name} tied on`, BAITS[i].note, 1.6);
        return;
      }
    }
    if (inRect(pos, LAYOUT.shopButton) && state.phase === 'idle') {
      state.screen = 'shop'; state.shopNote = ''; sfx.click();
    }
    return;
  }
  state.held = true;
  if (state.phase === 'idle') {
    state.phase = 'charging'; state.power = 0; state.powerDir = 1;
  } else if (state.phase === 'waiting' || state.phase === 'bite') {
    strike();
  } else if (state.phase === 'catch') {
    state.phase = 'idle';
    if (state.dayOverPending) endDay();
  }
}

function release() {
  if (state.frozen) return;
  const wasHeld = state.held;
  state.held = false;
  if (state.screen === 'play' && !state.paused
      && state.phase === 'charging' && wasHeld) launchCast();
}

function key(k) {
  ensureAudio();
  if (state.frozen) return;
  if (k === 'm') { state.muted = toggleMute(); return; }
  if (state.screen === 'menu') {
    if (k === 'enter') newRun();
    return;
  }
  if (k === 'enter') { press(null); return; }
  if (k === 'p' || k === 'escape') {
    if (state.screen === 'shop') state.screen = 'play';
    else if (state.screen === 'play') state.paused = !state.paused;
    return;
  }
  if (state.screen !== 'play' || state.paused) return;
  if (['1', '2', '3'].includes(k) && state.phase === 'idle') {
    state.bait = Number(k) - 1; sfx.click();
  } else if ((k === 'b' || k === 'l') && state.phase === 'idle') {
    state.screen = 'shop'; state.shopNote = ''; sfx.click();
  } else if (k === 'r') {
    startDay(state.day);
  } else if (k === 'arrowleft' || k === 'a') {
    state.aim.x = Math.max(345, state.aim.x - 28);
  } else if (k === 'arrowright' || k === 'd') {
    state.aim.x = Math.min(VIEW.panelX - 45, state.aim.x + 28);
  }
}

function updateReeling(dt) {
  const hook = state.hook, fish = hook.fish, sp = fish.species;
  hook.pullT -= dt;
  if (!hook.pulling && hook.pullT <= 0) {
    hook.pulling = true;
    hook.pullDur = state.rng.range(0.55, 1.15) * sp.fight;
  } else if (hook.pulling) {
    hook.pullDur -= dt;
    if (hook.pullDur <= 0) {
      hook.pulling = false;
      hook.pullT = state.rng.range(0.8, 1.7) / sp.fight;
    }
  }
  const reelSpeed = 0.145 + state.upgrades.rod * 0.035;
  if (state.held) {
    hook.progress += reelSpeed * (hook.pulling ? 0.32 : 1) / (0.7 + sp.fight * 0.45) * dt;
    hook.tension += (hook.pulling ? 36 * sp.fight : 13) * dt;
    hook.clickT -= dt;
    if (hook.clickT <= 0) { hook.clickT = 0.09; sfx.reelClick(); }
  } else {
    hook.progress -= 0.038 * sp.fight * dt;
    hook.tension -= 46 * dt;
  }
  if (hook.pulling && !state.held) hook.tension += 7 * dt;
  const tensionMax = 100 + state.upgrades.line * 18;
  hook.tension = Math.max(0, Math.min(tensionMax + 12, hook.tension));
  hook.progress = Math.max(0, Math.min(1, hook.progress));

  // The fish is dragged toward the pier, thrashing at the surface.
  const startX = state.bobber ? state.bobber.x : 700;
  fish.x = startX + (322 - startX) * hook.progress
         + Math.sin(state.t * 9) * (hook.pulling ? 13 : 6);
  fish.y = VIEW.waterY + 58 - hook.progress * 34
         + Math.sin(state.t * 7.3) * 9;
  fish.vx = -30;
  if (state.bobber) state.bobber.x = fish.x;
  hook.splashT -= dt;
  if (hook.splashT <= 0) {
    hook.splashT = hook.pulling ? 0.16 : 0.4;
    splash(fish.x, VIEW.waterY, hook.pulling ? 12 : 6, 0.8);
    if (hook.tension > tensionMax * 0.82) sfx.strain();
  }

  if (hook.tension >= tensionMax) {
    hook.strainT += dt;
    if (hook.strainT > 0.45) { loseFish('snap'); return; }
  } else hook.strainT = Math.max(0, hook.strainT - dt * 2);
  if (hook.progress >= 1) landCatch(fish);
  else if (hook.progress <= 0.01) loseFish('escape');
}

function update(dt) {
  state.t += dt;
  for (const p of state.particles) {
    p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const r of state.ripples) { r.life -= dt * 0.7; r.r += 46 * dt; }
  state.ripples = state.ripples.filter((r) => r.life > 0);
  state.soldFlash = Math.max(0, state.soldFlash - dt);
  if (state.screen === 'menu' || state.screen === 'shop'
      || state.screen === 'reckoning') {
    updateFish(state, dt, state.t);
    return;
  }
  if (state.paused) return;

  state.dayLeft -= dt;
  if (state.dayLeft <= 0) {
    state.dayLeft = 0;
    if (state.phase === 'reeling' || state.phase === 'catch') {
      state.dayOverPending = true;
    } else { endDay(); return; }
  }
  updateFish(state, dt, state.t);

  if (state.phase === 'charging') {
    state.power += state.powerDir * dt * 0.95;
    if (state.power >= 1) { state.power = 1; state.powerDir = -1; }
    if (state.power <= 0) { state.power = 0; state.powerDir = 1; }
  } else if (state.phase === 'casting' && state.cast) {
    const c = state.cast;
    c.t += dt;
    const k = Math.min(1, c.t / c.dur);
    c.x = c.fromX + (c.toX - c.fromX) * k;
    c.y = c.fromY + (c.toY - c.fromY) * k - Math.sin(k * Math.PI) * 130;
    if (k >= 1) landBobber();
  } else if (state.phase === 'waiting') {
    state.waitT -= dt;
    state.nibbleT -= dt;
    if (state.nibbleT <= 0 && state.bobber) {
      state.nibbleT = state.rng.range(0.45, 0.95);
      state.ripples.push({ x: state.bobber.x, y: VIEW.waterY + 4, r: 4, maxR: 30, life: 0.8 });
      sfx.nibble();
    }
    if (state.waitT <= 0) {
      if (!state.biter) state.biter = chooseBiter(state);
      if (state.biter) {
        state.biter.state = 'nibble';
        state.biter.x = state.bobber.x + 18;
        state.biter.y = state.bobber.y + 46;
        state.phase = 'bite';
        state.biteT = 0.95;
        splash(state.bobber.x, VIEW.waterY, 16, 0.85);
        sfx.bite();
      } else {
        clearLine('Nothing biting there.', 'Try another spot or another bait.');
      }
    }
  } else if (state.phase === 'bite') {
    state.biteT -= dt;
    if (state.biteT <= 0) loseFish('escape');
  } else if (state.phase === 'reeling' && state.hook) {
    updateReeling(dt);
  } else if (state.phase === 'catch') {
    state.catchT -= dt;
    if (state.catchT <= 0) {
      state.phase = 'idle';
      if (state.dayOverPending) endDay();
    }
  }
}

attachInput(canvas, {
  aim: (p) => {
    if (p.x < VIEW.panelX) {
      state.aim.x = Math.max(345, Math.min(VIEW.panelX - 45, p.x));
      state.aim.y = p.y;
    }
  },
  press, release, key,
});

// Frozen screenshot scenes (?shot=cover|menu|cast|shop), then playtest hook.
const shotName = new URLSearchParams(location.search).get('shot');
if (shotName) applyShot(state, shotName, { landCatch, sellCreel, startDay, splash });

window.__cove = { state, press, release, key, startDay, newRun, sellCreel, buyUpgrade, creelValue };

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!state.frozen) update(dt);
  draw(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
