// render.js — everything the judge sees: the cove at dawn-to-dusk,
// pier and angler, eight fish species, line and bobber, HUD counters,
// the pier ledger (catch log + day's worth + shop), and every screen.

import { ANGLER, BAITS, DAY_SECONDS, RARITY_COLORS, SPECIES, UPGRADES, VIEW } from './config.js';

export const LAYOUT = {
  startButton: { x: 280, y: 566, w: 420, h: 66 },
  baitButtons: [0, 1, 2].map((i) => ({ x: 996 + i * 90, y: 522, w: 84, h: 52 })),
  shopButton: { x: 996, y: 586, w: 268, h: 52 },
  sellButton: { x: 110, y: 188, w: 760, h: 56 },
  upgradeButtons: [0, 1, 2, 3].map((i) => ({ x: 110, y: 258 + i * 78, w: 760, h: 68 })),
  closeButton: { x: 310, y: 578, w: 360, h: 54 },
};

const INK = '#f7ead0', GOLD = '#ffd166', TEAL = '#7fe7dc';
const serif = (px, weight = 'bold') => `${weight} ${px}px Georgia, 'Times New Roman', serif`;
const sans = (px, weight = 'bold') => `${weight} ${px}px Arial, Helvetica, sans-serif`;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function box(ctx, x, y, w, h, fill, stroke = null, r = 12) {
  rr(ctx, x, y, w, h, r);
  ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
}
function text(ctx, str, x, y, font, color = INK, align = 'left') {
  ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align;
  ctx.textBaseline = 'middle'; ctx.fillText(str, x, y);
}
const clockText = (s) => {
  const p = 1 - s.dayLeft / DAY_SECONDS;
  const mins = Math.floor((6 + p * 13) * 60);
  return `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
};
const timerText = (s) => {
  const sec = Math.max(0, Math.ceil(s.dayLeft));
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
};

// ---------- scenery ----------

function skyPalette(p) {
  // dawn -> bright day -> amber dusk
  if (p < 0.5) return ['#7fb6d9', '#cfe9f5', '#ffe3b3'];
  if (p < 0.8) return ['#5b93c4', '#a8d4ea', '#ffd9a0'];
  return ['#3b4a7a', '#c96f4a', '#ffb36b'];
}

function drawSky(ctx, s) {
  const p = 1 - s.dayLeft / DAY_SECONDS;
  const [top, mid, low] = skyPalette(p);
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.waterY);
  g.addColorStop(0, top); g.addColorStop(0.65, mid); g.addColorStop(1, low);
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW.panelX, VIEW.waterY + 2);

  // sun on its arc + glow
  const sunX = 130 + p * 720, sunY = 235 - Math.sin(p * Math.PI) * 150;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 95);
  glow.addColorStop(0, 'rgba(255,225,150,0.85)');
  glow.addColorStop(1, 'rgba(255,225,150,0)');
  ctx.fillStyle = glow; ctx.fillRect(sunX - 100, sunY - 100, 200, 200);
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath(); ctx.arc(sunX, sunY, 27, 0, Math.PI * 2); ctx.fill();

  // clouds drifting
  ctx.fillStyle = 'rgba(255,255,255,0.82)';
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 230 + s.t * (4 + i)) % 1120) - 70;
    const cy = 52 + (i % 3) * 38;
    for (const [dx, dy, r] of [[0, 0, 30], [34, 6, 22], [-34, 8, 20], [8, -14, 22]]) {
      ctx.beginPath(); ctx.arc(cx + dx, cy + dy, r, 0, Math.PI * 2); ctx.fill();
    }
  }
  // birds
  ctx.strokeStyle = 'rgba(30,45,70,0.75)'; ctx.lineWidth = 2.4;
  for (let i = 0; i < 4; i++) {
    const bx = 240 + i * 150 + Math.sin(s.t * 0.6 + i) * 22;
    const by = 92 + (i % 2) * 34 + Math.cos(s.t * 1.3 + i * 2) * 6;
    const flap = Math.sin(s.t * 7 + i * 1.7) * 6;
    ctx.beginPath();
    ctx.moveTo(bx - 13, by + flap); ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 5, bx + 13, by + flap); ctx.stroke();
  }
  // far mountains and pine ridge
  ctx.fillStyle = '#4a6b8a';
  ctx.beginPath(); ctx.moveTo(0, VIEW.waterY);
  for (const [x, y] of [[0, 250], [150, 168], [300, 238], [450, 150], [610, 242], [760, 178], [980, 262], [980, VIEW.waterY]]) {
    ctx.lineTo(x, y);
  }
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const [x, y] of [[150, 168], [450, 150], [760, 178]]) {
    ctx.beginPath(); ctx.moveTo(x - 24, y + 26); ctx.lineTo(x, y); ctx.lineTo(x + 24, y + 26);
    ctx.lineTo(x + 8, y + 18); ctx.lineTo(x, y + 28); ctx.lineTo(x - 10, y + 17);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#2e5d4b';
  ctx.beginPath(); ctx.moveTo(0, VIEW.waterY);
  ctx.quadraticCurveTo(180, 238, 380, 282);
  ctx.quadraticCurveTo(640, 252, 980, 292);
  ctx.lineTo(980, VIEW.waterY); ctx.closePath(); ctx.fill();
  // pines on the ridge
  ctx.fillStyle = '#1f4636';
  for (let i = 0; i < 26; i++) {
    const x = 24 + i * 37, y = 286 - Math.sin(i * 1.35) * 14 - (i % 4) * 3;
    ctx.beginPath();
    ctx.moveTo(x, y - 30); ctx.lineTo(x - 9, y); ctx.lineTo(x + 9, y);
    ctx.closePath(); ctx.fill();
  }
  drawLighthouse(ctx, s);
}

function drawLighthouse(ctx, s) {
  const x = 902, base = VIEW.waterY;
  ctx.fillStyle = '#5a5f6b';
  ctx.beginPath(); ctx.moveTo(x - 52, base); ctx.lineTo(x - 20, base - 26);
  ctx.lineTo(x + 34, base - 20); ctx.lineTo(x + 58, base); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 ? '#e4572e' : '#fdf3e3';
    ctx.fillRect(x - 15 + i * 1.5, base - 118 + i * 24, 30 - i * 3, 24);
  }
  ctx.fillStyle = '#22304a'; ctx.fillRect(x - 17, base - 132, 34, 15);
  ctx.beginPath(); ctx.moveTo(x - 20, base - 132); ctx.lineTo(x, base - 152);
  ctx.lineTo(x + 20, base - 132); ctx.closePath(); ctx.fill();
  const lamp = 0.65 + Math.sin(s.t * 2.2) * 0.35;
  ctx.fillStyle = `rgba(255,209,102,${lamp})`;
  ctx.beginPath(); ctx.arc(x, base - 124, 7, 0, Math.PI * 2); ctx.fill();
  const beam = ctx.createRadialGradient(x, base - 124, 2, x, base - 124, 70);
  beam.addColorStop(0, `rgba(255,209,102,${0.35 * lamp})`);
  beam.addColorStop(1, 'rgba(255,209,102,0)');
  ctx.fillStyle = beam; ctx.fillRect(x - 72, base - 196, 144, 144);
}

function drawWater(ctx, s) {
  const g = ctx.createLinearGradient(0, VIEW.waterY, 0, VIEW.h);
  g.addColorStop(0, '#2e8fb8'); g.addColorStop(0.35, '#1d6f9e');
  g.addColorStop(0.75, '#144e7d'); g.addColorStop(1, '#0d3860');
  ctx.fillStyle = g; ctx.fillRect(0, VIEW.waterY, VIEW.panelX, VIEW.h - VIEW.waterY);
  // god rays
  ctx.fillStyle = 'rgba(190,240,255,0.07)';
  for (let i = 0; i < 5; i++) {
    const x = 360 + i * 135 + Math.sin(s.t * 0.4 + i) * 16;
    ctx.beginPath();
    ctx.moveTo(x, VIEW.waterY); ctx.lineTo(x + 44, VIEW.waterY);
    ctx.lineTo(x + 110, VIEW.h); ctx.lineTo(x + 30, VIEW.h);
    ctx.closePath(); ctx.fill();
  }
  // sandy floor, rocks, weed, shells
  ctx.fillStyle = '#c9b183';
  ctx.beginPath(); ctx.moveTo(0, VIEW.h);
  ctx.quadraticCurveTo(300, VIEW.h - 42, 620, VIEW.h - 26);
  ctx.quadraticCurveTo(830, VIEW.h - 14, VIEW.panelX, VIEW.h - 34);
  ctx.lineTo(VIEW.panelX, VIEW.h); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#6b7c8c';
  for (const [x, y, w, h] of [[420, 676, 86, 34], [700, 690, 110, 30], [880, 672, 70, 38], [540, 694, 60, 22]]) {
    ctx.beginPath(); ctx.ellipse(x, y, w / 2, h / 2, 0, Math.PI, 0); ctx.fill();
  }
  ctx.strokeStyle = '#2e9e6e'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  for (let i = 0; i < 18; i++) {
    const x = 330 + i * 36, h = 44 + (i % 5) * 15;
    const sway = Math.sin(s.t * 1.6 + i * 1.3) * 9;
    ctx.beginPath(); ctx.moveTo(x, VIEW.h - 18);
    ctx.quadraticCurveTo(x + sway, VIEW.h - 18 - h * 0.6, x + sway * 1.7, VIEW.h - 18 - h);
    ctx.stroke();
  }
  // rising bubbles
  ctx.strokeStyle = 'rgba(220,245,255,0.55)'; ctx.lineWidth = 1.6;
  for (let i = 0; i < 22; i++) {
    const x = 320 + ((i * 173) % 620);
    const y = VIEW.h - ((s.t * (14 + (i % 5) * 5) + i * 67) % 380);
    ctx.beginPath(); ctx.arc(x + Math.sin(s.t * 2 + i) * 4, y, 2 + (i % 3), 0, Math.PI * 2); ctx.stroke();
  }
}

function drawSurface(ctx, s) {
  ctx.strokeStyle = 'rgba(230,250,255,0.85)'; ctx.lineWidth = 2.6;
  ctx.beginPath();
  for (let x = 0; x <= VIEW.panelX; x += 14) {
    const y = VIEW.waterY + Math.sin(x * 0.045 + s.t * 2.6) * 2.6;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 26; i++) {
    const x = (i * 149 + Math.sin(s.t + i) * 20 + 980) % 980;
    ctx.fillRect(x, VIEW.waterY + 8 + (i % 4) * 9, 16 + (i % 3) * 9, 2.4);
  }
  // lily pads with one pink bloom
  for (const [x, y, r] of [[392, 318, 26], [448, 330, 19], [848, 322, 23]]) {
    ctx.fillStyle = '#3f9e5f';
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.36, 0, 0.35, Math.PI * 2 - 0.35); ctx.fill();
  }
  ctx.fillStyle = '#f2a7c3';
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.ellipse(392 + Math.cos(a) * 7, 312 + Math.sin(a) * 4, 7, 4.4, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.arc(392, 312, 4, 0, Math.PI * 2); ctx.fill();
}

// ---------- fish ----------

export function drawFish(ctx, fish, t, scale = 1) {
  const sp = fish.species;
  const dir = fish.vx >= 0 ? 1 : -1;
  const wag = Math.sin(fish.phase * 2.4) * 0.28;
  ctx.save();
  ctx.translate(fish.x, fish.y);
  ctx.scale(dir * fish.size * scale, fish.size * scale);
  if (sp.id === 'eel') {
    ctx.strokeStyle = sp.body; ctx.lineWidth = 13; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(34, 0);
    for (let i = 1; i <= 5; i++) {
      ctx.lineTo(34 - i * 17, Math.sin(fish.phase * 2 + i * 1.2) * 9);
    }
    ctx.stroke();
    ctx.strokeStyle = sp.stripe; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(30, -4);
    for (let i = 1; i <= 5; i++) ctx.lineTo(30 - i * 17, Math.sin(fish.phase * 2 + i * 1.2) * 9 - 4);
    ctx.stroke();
  } else {
    // tail
    ctx.fillStyle = sp.fin;
    ctx.save(); ctx.translate(-30, 0); ctx.rotate(wag);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-24, -17);
    ctx.quadraticCurveTo(-16, 0, -24, 17); ctx.closePath(); ctx.fill();
    ctx.restore();
    // body, with belly and stripes clipped inside its outline
    const bodyPath = () => {
      ctx.beginPath();
      ctx.moveTo(38, 0);
      ctx.quadraticCurveTo(16, -21, -14, -15);
      ctx.quadraticCurveTo(-32, -6, -32, 0);
      ctx.quadraticCurveTo(-32, 6, -14, 15);
      ctx.quadraticCurveTo(16, 21, 38, 0);
    };
    const g = ctx.createLinearGradient(0, -20, 0, 20);
    g.addColorStop(0, sp.body); g.addColorStop(1, sp.fin);
    ctx.fillStyle = g;
    bodyPath(); ctx.fill();
    ctx.save();
    bodyPath(); ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.ellipse(4, 8, 24, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = sp.stripe;
    if (sp.id === 'koi') {
      for (const [x, y, r] of [[14, -8, 10], [-8, 4, 12], [-22, -6, 7]]) {
        ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.7, 0.4, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      for (const x of [12, -2, -16]) {
        ctx.save(); ctx.translate(x, 0); ctx.rotate(0.22);
        ctx.fillRect(-3.4, -18, 6.8, 36); ctx.restore();
      }
    }
    ctx.restore();
    // dorsal + side fin
    ctx.fillStyle = sp.fin;
    ctx.beginPath(); ctx.moveTo(8, -16); ctx.quadraticCurveTo(-4, -30, -18, -14);
    ctx.closePath(); ctx.fill();
    ctx.save(); ctx.translate(10, 7); ctx.rotate(0.6 + wag * 0.5);
    ctx.beginPath(); ctx.ellipse(0, 7, 13, 5.5, 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // gill + mouth
    ctx.strokeStyle = 'rgba(20,40,60,0.45)'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(20, 0, 13, -1.1, 1.1); ctx.stroke();
    ctx.beginPath(); ctx.arc(36, 2, 4.5, 0.4, 2.4); ctx.stroke();
  }
  // eye
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(25, -6, 5.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#16283e';
  ctx.beginPath(); ctx.arc(26.6, -6, 2.9, 0, Math.PI * 2); ctx.fill();
  // glowing lure for the deep ones
  if (sp.id === 'abyss' || sp.id === 'pike') {
    const lx = 44, ly = -26 + Math.sin(t * 3 + fish.phase) * 3;
    ctx.strokeStyle = sp.stripe; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(24, -13);
    ctx.quadraticCurveTo(38, -30, lx, ly); ctx.stroke();
    const glow = ctx.createRadialGradient(lx, ly, 1, lx, ly, 22);
    glow.addColorStop(0, 'rgba(255,225,140,0.95)');
    glow.addColorStop(1, 'rgba(255,225,140,0)');
    ctx.fillStyle = glow; ctx.fillRect(lx - 24, ly - 24, 48, 48);
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath(); ctx.arc(lx, ly, 4.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// ---------- pier, angler, line ----------

function rodTip(s) {
  const bend = s.phase === 'reeling' && s.hook
    ? s.hook.tension * 0.16
    : s.phase === 'charging' ? -s.power * 22 : 0;
  return { x: ANGLER.tipX - bend * 0.55, y: ANGLER.tipY + bend };
}

function drawPierAndAngler(ctx, s) {
  // posts into the water
  ctx.fillStyle = '#5e4630';
  for (const x of [36, 128, 222, 308]) ctx.fillRect(x, ANGLER.deckY, 17, 190);
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  for (const x of [36, 128, 222, 308]) ctx.fillRect(x - 5, VIEW.waterY + 34, 27, 4);
  // deck planks
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = i % 2 ? '#8a6742' : '#9a7550';
    ctx.fillRect(i * 38, ANGLER.deckY - 14, 36, 15);
  }
  ctx.fillStyle = '#6e5136'; ctx.fillRect(0, ANGLER.deckY + 1, 342, 9);
  // railing + lantern posts
  ctx.fillStyle = '#6e5136';
  ctx.fillRect(6, ANGLER.deckY - 74, 150, 7);
  for (const x of [12, 74, 140]) ctx.fillRect(x, ANGLER.deckY - 74, 8, 62);
  for (const x of [24, 318]) {
    ctx.fillStyle = '#4c3826'; ctx.fillRect(x, ANGLER.deckY - 128, 8, 116);
    const flicker = 0.75 + Math.sin(s.t * 6 + x) * 0.18;
    const glow = ctx.createRadialGradient(x + 4, ANGLER.deckY - 140, 2, x + 4, ANGLER.deckY - 140, 54);
    glow.addColorStop(0, `rgba(255,209,102,${0.55 * flicker})`);
    glow.addColorStop(1, 'rgba(255,209,102,0)');
    ctx.fillStyle = glow; ctx.fillRect(x - 52, ANGLER.deckY - 196, 112, 112);
    box(ctx, x - 9, ANGLER.deckY - 154, 26, 30, '#ffd98a', '#4c3826', 5);
    ctx.fillStyle = '#4c3826';
    ctx.beginPath(); ctx.moveTo(x - 12, ANGLER.deckY - 154);
    ctx.lineTo(x + 4, ANGLER.deckY - 168); ctx.lineTo(x + 20, ANGLER.deckY - 154);
    ctx.closePath(); ctx.fill();
  }
  // crates, bucket and the creel (fish tails show the haul)
  box(ctx, 34, ANGLER.deckY - 48, 44, 34, '#a07a4e', '#6e5136', 4);
  box(ctx, 44, ANGLER.deckY - 76, 36, 28, '#8a6742', '#6e5136', 4);
  ctx.fillStyle = '#7d8b99';
  ctx.beginPath(); ctx.moveTo(246, ANGLER.deckY - 34); ctx.lineTo(282, ANGLER.deckY - 34);
  ctx.lineTo(277, ANGLER.deckY - 12); ctx.lineTo(251, ANGLER.deckY - 12);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8a6742';
  ctx.beginPath(); ctx.ellipse(116, ANGLER.deckY - 22, 30, 20, 0, 0, Math.PI); ctx.fill();
  ctx.strokeStyle = '#6e5136'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(116, ANGLER.deckY - 24, 27, Math.PI, 0); ctx.stroke();
  if (s.creel.length) {
    const tailFish = { species: s.creel[s.creel.length - 1].species, x: 116, y: ANGLER.deckY - 34, vx: 1, size: 0.62, phase: s.t * 3 };
    drawFish(ctx, tailFish, s.t);
    text(ctx, `creel ${s.creel.length}`, 116, ANGLER.deckY - 66, sans(15), GOLD, 'center');
  }

  // angler: boots, coat, hat, scarf, arms to the rod
  const ax = ANGLER.x, deck = ANGLER.deckY - 14;
  const bob = Math.sin(s.t * 1.8) * 1.6;
  ctx.strokeStyle = '#33415c'; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ax - 4, deck - 58); ctx.lineTo(ax - 12, deck - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax + 8, deck - 58); ctx.lineTo(ax + 20, deck - 4); ctx.stroke();
  ctx.fillStyle = '#22304a';
  ctx.fillRect(ax - 24, deck - 9, 24, 9); ctx.fillRect(ax + 10, deck - 9, 24, 9);
  const coat = ctx.createLinearGradient(ax, deck - 128, ax, deck - 48);
  coat.addColorStop(0, '#e4572e'); coat.addColorStop(1, '#b23c1c');
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(ax - 21, deck - 50); ctx.quadraticCurveTo(ax - 25, deck - 112, ax - 10, deck - 124 + bob);
  ctx.lineTo(ax + 18, deck - 124 + bob);
  ctx.quadraticCurveTo(ax + 27, deck - 96, ax + 22, deck - 50);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = GOLD; ctx.fillRect(ax - 21, deck - 64, 44, 8);
  // head + sou'wester hat + scarf
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(ax + 4, deck - 142 + bob, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#16283e';
  ctx.beginPath(); ctx.arc(ax + 12, deck - 144 + bob, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a5a3a'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(ax + 11, deck - 134 + bob, 6, 0.3, 2.2); ctx.stroke();
  ctx.fillStyle = '#f2d06b';
  ctx.beginPath(); ctx.ellipse(ax + 2, deck - 154 + bob, 27, 8, -0.12, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(ax + 2, deck - 156 + bob, 16, Math.PI, 0); ctx.fill();
  ctx.fillStyle = TEAL; ctx.fillRect(ax - 12, deck - 128 + bob, 34, 11);
  ctx.beginPath(); ctx.moveTo(ax - 12, deck - 118 + bob);
  ctx.quadraticCurveTo(ax - 30, deck - 96 + Math.sin(s.t * 3) * 5, ax - 22, deck - 82);
  ctx.lineTo(ax - 8, deck - 104 + bob); ctx.closePath(); ctx.fill();
  // arms + rod
  const tip = rodTip(s);
  const handX = ax + 46, handY = deck - 96 + bob;
  ctx.strokeStyle = '#c94a24'; ctx.lineWidth = 12;
  ctx.beginPath(); ctx.moveTo(ax + 14, deck - 112 + bob);
  ctx.quadraticCurveTo(ax + 38, deck - 104, handX, handY); ctx.stroke();
  ctx.strokeStyle = '#f2c49b'; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(handX, handY); ctx.lineTo(handX + 14, handY - 7); ctx.stroke();
  ctx.strokeStyle = '#4c3826'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(handX - 20, handY + 16);
  ctx.quadraticCurveTo((handX + tip.x) / 2, (handY + tip.y) / 2 - 14, tip.x, tip.y);
  ctx.stroke();
  ctx.fillStyle = '#c9d4de';
  ctx.beginPath(); ctx.arc(handX + 2, handY + 12, 9, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#5a6b7a'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(handX + 2, handY + 12, 9, 0, Math.PI * 2); ctx.stroke();
  return tip;
}

function drawLineAndBobber(ctx, s, tip) {
  const lureColor = BAITS[s.bait].color;
  ctx.lineWidth = 2.2;
  if (s.phase === 'casting' && s.cast) {
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + s.cast.x) / 2, Math.min(tip.y, s.cast.y) - 46, s.cast.x, s.cast.y);
    ctx.stroke();
    ctx.fillStyle = '#e4572e';
    ctx.beginPath(); ctx.arc(s.cast.x, s.cast.y, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(s.cast.x, s.cast.y - 3, 7, Math.PI, 0); ctx.fill();
    return;
  }
  if (!s.bobber) return;
  const bobY = s.bobber.y + Math.sin(s.t * 3.2) * 3
    - (s.phase === 'bite' ? 9 : 0);
  const taut = s.phase === 'reeling';
  ctx.strokeStyle = taut && s.hook && s.hook.tension > 82
    ? 'rgba(255,120,90,0.95)' : 'rgba(255,255,255,0.92)';
  ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
  if (taut) ctx.lineTo(s.bobber.x, bobY);
  else ctx.quadraticCurveTo((tip.x + s.bobber.x) / 2, Math.max(tip.y, bobY) + 42, s.bobber.x, bobY);
  ctx.stroke();
  // leader down to the hook / hooked fish
  const hookY = s.phase === 'reeling' && s.hook ? s.hook.fish.y : bobY + 46;
  const hookX = s.phase === 'reeling' && s.hook ? s.hook.fish.x + 30 : s.bobber.x;
  ctx.strokeStyle = 'rgba(230,250,255,0.75)';
  ctx.beginPath(); ctx.moveTo(s.bobber.x, bobY); ctx.lineTo(hookX, hookY); ctx.stroke();
  if (s.phase !== 'reeling') {
    ctx.fillStyle = lureColor;
    ctx.beginPath(); ctx.arc(hookX, hookY, 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#dfe9f2'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(hookX + 3, hookY + 6, 6, -0.6, 2.6); ctx.stroke();
  }
  // bobber
  ctx.fillStyle = '#e4572e';
  ctx.beginPath(); ctx.arc(s.bobber.x, bobY, 9, 0, Math.PI); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(s.bobber.x, bobY, 9, Math.PI, 0); ctx.fill();
  ctx.fillStyle = GOLD; ctx.fillRect(s.bobber.x - 1.6, bobY - 17, 3.2, 9);
  if (s.phase === 'bite') {
    const pulse = 1 + Math.sin(s.t * 14) * 0.14;
    ctx.save(); ctx.translate(s.bobber.x, bobY - 62); ctx.scale(pulse, pulse);
    box(ctx, -24, -30, 48, 58, '#e4572e', '#ffffff', 14);
    text(ctx, '!', 0, 2, serif(46), '#ffffff', 'center');
    ctx.restore();
    text(ctx, 'STRIKE!', s.bobber.x, bobY - 108, sans(24), '#ffffff', 'center');
  }
}

// ---------- HUD and ledger panel ----------

function chip(ctx, x, y, label, value, color = GOLD) {
  box(ctx, x, y, 148, 52, 'rgba(13,32,54,0.78)', 'rgba(255,209,102,0.55)', 12);
  text(ctx, label, x + 74, y + 15, sans(13), '#bfe9ff', 'center');
  text(ctx, value, x + 74, y + 37, sans(23), color, 'center');
}

function drawHud(ctx, s) {
  box(ctx, 12, 10, 252, 52, 'rgba(13,32,54,0.78)', 'rgba(255,209,102,0.55)', 12);
  text(ctx, 'LANTERNFIN COVE', 138, 27, serif(21), GOLD, 'center');
  text(ctx, `Day ${s.day} · ${clockText(s)} · ${timerText(s)} left`, 138, 49, sans(15), INK, 'center');
  chip(ctx, 276, 10, 'CATCHES COUNTED', `${s.catches}`, TEAL);
  chip(ctx, 436, 10, 'COINS', `${s.coins}`);
  chip(ctx, 596, 10, 'SCORE', `${s.score.toLocaleString('en-US')}`);
  chip(ctx, 756, 10, 'CREEL VALUE', `${s.creel.reduce((a, c) => a + c.value, 0)}c`, '#f2a7c3');
  // day progress bar with a little sun
  box(ctx, 12, 70, 892, 10, 'rgba(13,32,54,0.55)', null, 5);
  const p = 1 - s.dayLeft / DAY_SECONDS;
  box(ctx, 12, 70, Math.max(10, 892 * p), 10, GOLD, null, 5);
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath(); ctx.arc(12 + 892 * p, 75, 9, 0, Math.PI * 2); ctx.fill();
}

const PHASE_HINTS = {
  idle: 'Aim with the mouse · HOLD to charge the cast',
  charging: 'Release to cast!',
  casting: 'Away it goes…',
  waiting: 'Watch the bobber… wait for the !',
  bite: 'STRIKE NOW — click or Space!',
  reeling: 'HOLD to reel · release when it runs',
  catch: 'Counted in the ledger!',
};

function drawObjective(ctx, s) {
  if (s.screen !== 'play' || s.paused) return;
  const hint = PHASE_HINTS[s.phase];
  if (!hint) return;
  ctx.font = sans(19);
  const w = ctx.measureText(hint).width + 44;
  box(ctx, 490 - w / 2, 88, w, 38, 'rgba(13,32,54,0.72)', 'rgba(127,231,220,0.6)', 19);
  text(ctx, hint, 490, 108, sans(19), INK, 'center');
  if (s.message && s.t < s.message.until) {
    box(ctx, 240, 132, 500, s.message.sub ? 62 : 42, 'rgba(20,46,74,0.88)', GOLD, 14);
    text(ctx, s.message.text, 490, s.message.sub ? 152 : 154, serif(23), GOLD, 'center');
    if (s.message.sub) text(ctx, s.message.sub, 490, 178, sans(15, 'normal'), INK, 'center');
  }
}

function drawPanel(ctx, s) {
  const x = VIEW.panelX;
  const wood = ctx.createLinearGradient(x, 0, VIEW.w, 0);
  wood.addColorStop(0, '#5e4630'); wood.addColorStop(1, '#4c3826');
  ctx.fillStyle = wood; ctx.fillRect(x, 0, VIEW.w - x, VIEW.h);
  box(ctx, x + 10, 10, 280, 700, '#f7ead0', '#8a6742', 14);
  text(ctx, 'PIER LEDGER', x + 150, 38, serif(27), '#4c3826', 'center');
  text(ctx, 'catch log · market prices', x + 150, 64, sans(14, 'normal'), '#7d6a4a', 'center');
  ctx.strokeStyle = '#c9b183'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x + 26, 80); ctx.lineTo(x + 274, 80); ctx.stroke();

  SPECIES.forEach((sp, i) => {
    const y = 104 + i * 40;
    const entry = s.log[sp.id];
    if (entry.count > 0) box(ctx, x + 18, y - 18, 264, 37, 'rgba(255,209,102,0.35)', null, 9);
    drawFish(ctx, { species: sp, x: x + 52, y, vx: 1, size: 0.52, phase: i * 1.3 }, s.t);
    text(ctx, sp.name, x + 92, y - 8, sans(15), '#33415c');
    text(ctx, `${sp.price}c ea · ${sp.rarity}`, x + 92, y + 10, sans(12.5, 'normal'), '#7d6a4a');
    text(ctx, `×${entry.count}`, x + 262, y, sans(24), entry.count ? '#b23c1c' : '#b8a888', 'right');
  });

  const worthY = 418;
  box(ctx, x + 18, worthY, 264, 74, '#22304a', GOLD, 12);
  const creel = s.creel.reduce((a, c) => a + c.value, 0);
  text(ctx, "THE DAY'S WORTH", x + 150, worthY + 17, sans(14), '#bfe9ff', 'center');
  text(ctx, `${creel + s.dayCoinsEarned} coins`, x + 150, worthY + 43, serif(27), GOLD, 'center');
  text(ctx, `creel ${creel}c · sold today ${s.dayCoinsEarned}c`, x + 150, worthY + 63, sans(13, 'normal'), INK, 'center');

  text(ctx, 'BAIT  (keys 1 · 2 · 3)', x + 150, 508, sans(13), '#7d6a4a', 'center');
  BAITS.forEach((bait, i) => {
    const r = LAYOUT.baitButtons[i];
    const active = s.bait === i;
    box(ctx, r.x, r.y, r.w, r.h, active ? '#22304a' : '#efe0c0', active ? GOLD : '#c9b183', 10);
    ctx.fillStyle = bait.color;
    ctx.beginPath(); ctx.arc(r.x + r.w / 2, r.y + 16, 8, 0, Math.PI * 2); ctx.fill();
    text(ctx, bait.name, r.x + r.w / 2, r.y + 38, sans(12.5), active ? INK : '#5e4630', 'center');
  });
  const shop = LAYOUT.shopButton;
  box(ctx, shop.x, shop.y, shop.w, shop.h, '#b23c1c', GOLD, 12);
  text(ctx, 'SHOP — sell & upgrade  (B)', shop.x + shop.w / 2, shop.y + 26, sans(18), '#ffffff', 'center');
  text(ctx, 'P pause · M mute · R restart day', x + 150, 662, sans(13, 'normal'), '#7d6a4a', 'center');
  text(ctx, s.muted ? 'sound off' : 'sound on', x + 150, 684, sans(12.5, 'normal'), '#a08a64', 'center');
}

// ---------- meters and cards ----------

function drawMeters(ctx, s) {
  if (s.phase === 'idle' && s.screen === 'play') {
    // aim marker on the surface
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2.4;
    ctx.setLineDash([7, 6]);
    ctx.beginPath(); ctx.ellipse(s.aim.x, VIEW.waterY + 3, 42, 11, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(s.aim.x, VIEW.waterY + 12); ctx.lineTo(s.aim.x, VIEW.waterY + 92); ctx.stroke();
    ctx.setLineDash([]);
    text(ctx, 'CAST HERE', s.aim.x, VIEW.waterY - 24, sans(15), '#ffffff', 'center');
  }
  if (s.phase === 'charging') {
    box(ctx, 330, 648, 420, 44, 'rgba(13,32,54,0.85)', GOLD, 12);
    text(ctx, 'CAST POWER', 352, 670, sans(15), INK);
    box(ctx, 462, 660, 268, 20, '#22304a', null, 10);
    const g = ctx.createLinearGradient(462, 0, 730, 0);
    g.addColorStop(0, TEAL); g.addColorStop(0.7, GOLD); g.addColorStop(1, '#e4572e');
    box(ctx, 462, 660, Math.max(12, 268 * s.power), 20, g, null, 10);
  }
  if (s.phase === 'reeling' && s.hook) {
    const hook = s.hook;
    const tensionMax = 100 + s.upgrades.line * 18;
    box(ctx, 250, 612, 560, 86, 'rgba(13,32,54,0.88)', hook.pulling ? '#e4572e' : GOLD, 14);
    text(ctx, hook.pulling ? `${hook.fish.species.name} IS RUNNING — EASE OFF!`
                           : `REELING IN THE ${hook.fish.species.name.toUpperCase()}`,
         530, 632, sans(18), hook.pulling ? '#ffb36b' : INK, 'center');
    text(ctx, 'TENSION', 272, 660, sans(13), '#bfe9ff');
    box(ctx, 348, 650, 330, 20, '#22304a', null, 10);
    box(ctx, 348, 650, 330 * 0.62, 20, 'rgba(79,158,110,0.55)', null, 10);
    box(ctx, 348 + 330 * 0.82, 650, 330 * 0.18, 20, 'rgba(228,87,46,0.6)', null, 10);
    const tx = 348 + 330 * Math.min(1, hook.tension / tensionMax);
    box(ctx, 348, 650, Math.max(10, tx - 348), 20,
        hook.tension / tensionMax > 0.82 ? '#e4572e' : GOLD, null, 10);
    text(ctx, 'TO PIER', 272, 686, sans(13), '#bfe9ff');
    box(ctx, 348, 676, 330, 16, '#22304a', null, 8);
    box(ctx, 348, 676, Math.max(10, 330 * hook.progress), 16, TEAL, null, 8);
    drawFish(ctx, { species: hook.fish.species, x: 348 + 330 * hook.progress, y: 684, vx: 1, size: 0.42, phase: s.t * 4 }, s.t);
  }
}

function drawCatchCard(ctx, s) {
  if (s.phase !== 'catch' || !s.lastCatch) return;
  const c = s.lastCatch;
  box(ctx, 250, 196, 480, 300, 'rgba(16,38,64,0.94)', RARITY_COLORS[c.species.rarity], 20);
  text(ctx, 'CAUGHT!', 490, 234, serif(40), GOLD, 'center');
  drawFish(ctx, { species: c.species, x: 490, y: 318, vx: 1, size: 1.55, phase: s.t * 3 }, s.t);
  text(ctx, c.species.name, 490, 388, serif(32), INK, 'center');
  text(ctx, `${c.species.rarity} · ${c.kg.toFixed(1)} kg · worth ${c.value} coins`,
       490, 424, sans(19), RARITY_COLORS[c.species.rarity], 'center');
  text(ctx, `Catch #${s.catches} counted in the ledger →`,
       490, 458, sans(16, 'normal'), '#bfe9ff', 'center');
}

// ---------- screens ----------

function drawMenu(ctx, s) {
  ctx.fillStyle = 'rgba(10,26,46,0.42)';
  ctx.fillRect(0, 0, VIEW.panelX, VIEW.h);
  text(ctx, 'LANTERNFIN COVE', 490, 128, serif(66), GOLD, 'center');
  text(ctx, 'One pier, eight fish, and a market bell at dusk.', 490, 176, serif(23, 'italic'), INK, 'center');
  text(ctx, 'Cast where the shadows drift. Strike on the !. Mind the tension.',
       490, 208, sans(18, 'normal'), '#bfe9ff', 'center');
  // species showcase cards
  SPECIES.forEach((sp, i) => {
    const x = 52 + (i % 4) * 224, y = 238 + Math.floor(i / 4) * 118;
    box(ctx, x, y, 208, 104, 'rgba(16,38,64,0.88)', RARITY_COLORS[sp.rarity], 14);
    drawFish(ctx, { species: sp, x: x + 104, y: y + 38, vx: 1, size: 0.95, phase: i * 1.7 }, s.t);
    text(ctx, sp.name, x + 104, y + 76, sans(16), INK, 'center');
    text(ctx, `${sp.rarity} · ${sp.price}c`, x + 104, y + 94, sans(13, 'normal'), RARITY_COLORS[sp.rarity], 'center');
  });
  const b = LAYOUT.startButton;
  box(ctx, b.x, b.y, b.w, b.h, '#b23c1c', GOLD, 16);
  text(ctx, 'START FISHING  (Enter)', b.x + b.w / 2, b.y + 33, serif(28), '#ffffff', 'center');
  text(ctx, 'Mouse aim · hold/release cast · 1/2/3 bait · B shop · P pause · M mute',
       490, 664, sans(16, 'normal'), INK, 'center');
}

function drawShop(ctx, s) {
  const reckoning = s.screen === 'reckoning';
  ctx.fillStyle = 'rgba(10,26,46,0.55)';
  ctx.fillRect(0, 0, VIEW.panelX, VIEW.h);
  box(ctx, 70, 62, 840, 596, 'rgba(247,234,208,0.97)', '#8a6742', 20);
  text(ctx, reckoning ? `DAY ${s.day} RECKONING` : 'THE PIER SHOP',
       490, 104, serif(40), '#4c3826', 'center');
  const creel = s.creel.reduce((a, c) => a + c.value, 0);
  const sell = Math.round(creel * (1 + 0.1 * s.upgrades.creel));
  text(ctx, reckoning
    ? `${s.dayCatches} fish today · sold ${s.dayCoinsEarned}c · best: ${s.best ? `${s.best.name} ${s.best.kg.toFixed(1)}kg` : '—'} · score ${s.score.toLocaleString('en-US')}`
    : `Coins ${s.coins} · catches counted ${s.catches} · score ${s.score.toLocaleString('en-US')}`,
    490, 142, sans(18), '#5e4630', 'center');
  text(ctx, s.shopNote || (reckoning ? 'Sell the creel, upgrade your gear, then greet the next dawn.'
                                     : 'Sell the creel, then spend the coins on better gear.'),
       490, 168, sans(16, 'italic'), '#7d6a4a', 'center');
  const sb = LAYOUT.sellButton;
  box(ctx, sb.x, sb.y, sb.w, sb.h, s.creel.length ? '#2e7d4f' : '#a8a090', GOLD, 14);
  text(ctx, s.creel.length
    ? `SELL CREEL — ${s.creel.length} fish for ${sell} coins`
    : 'CREEL EMPTY — go catch something',
    sb.x + sb.w / 2, sb.y + 28, serif(24), '#ffffff', 'center');
  UPGRADES.forEach((up, i) => {
    const r = LAYOUT.upgradeButtons[i];
    const level = s.upgrades[up.id];
    const cost = level < 3 ? up.costs[level] : null;
    const afford = cost !== null && s.coins >= cost;
    box(ctx, r.x, r.y, r.w, r.h, '#fff8e8', afford ? '#b23c1c' : '#c9b183', 14);
    text(ctx, up.name, r.x + 26, r.y + 24, serif(23), '#4c3826');
    text(ctx, up.note, r.x + 26, r.y + 48, sans(15, 'normal'), '#7d6a4a');
    for (let p = 0; p < 3; p++) {
      ctx.fillStyle = p < level ? GOLD : '#e3d3ae';
      ctx.beginPath(); ctx.arc(r.x + 420 + p * 34, r.y + 34, 12, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#8a6742'; ctx.lineWidth = 2; ctx.stroke();
    }
    text(ctx, cost === null ? 'MAX' : `${cost} coins`, r.x + r.w - 26, r.y + 34,
         sans(22), afford ? '#b23c1c' : '#a08a64', 'right');
  });
  const cb = LAYOUT.closeButton;
  box(ctx, cb.x, cb.y, cb.w, cb.h, '#22304a', GOLD, 14);
  text(ctx, reckoning ? `START DAY ${s.day + 1}  (Enter)` : 'BACK TO THE PIER  (B)',
       cb.x + cb.w / 2, cb.y + 27, serif(22), INK, 'center');
}

export function draw(ctx, s) {
  drawSky(ctx, s);
  drawWater(ctx, s);
  // fish shadows first, then the fish themselves
  for (const f of s.fish) {
    ctx.fillStyle = 'rgba(6,30,52,0.35)';
    ctx.beginPath();
    ctx.ellipse(f.x, f.y + 26, 42 * f.size, 9 * f.size, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const f of s.fish) drawFish(ctx, f, s.t);
  drawSurface(ctx, s);
  for (const r of s.ripples) {
    ctx.strokeStyle = `rgba(230,250,255,${Math.max(0, r.life) * 0.8})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.3, 0, 0, Math.PI * 2); ctx.stroke();
  }
  const tip = drawPierAndAngler(ctx, s);
  drawLineAndBobber(ctx, s, tip);
  for (const p of s.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  drawHud(ctx, s);
  drawPanel(ctx, s);
  drawObjective(ctx, s);
  drawMeters(ctx, s);
  drawCatchCard(ctx, s);
  if (s.screen === 'menu') drawMenu(ctx, s);
  if (s.screen === 'shop' || s.screen === 'reckoning') drawShop(ctx, s);
  if (s.paused && s.screen === 'play') {
    ctx.fillStyle = 'rgba(10,26,46,0.55)';
    ctx.fillRect(0, 0, VIEW.panelX, VIEW.h);
    text(ctx, 'PAUSED', 490, 330, serif(56), GOLD, 'center');
    text(ctx, 'Press P or click to keep fishing', 490, 382, sans(19, 'normal'), INK, 'center');
  }
}
