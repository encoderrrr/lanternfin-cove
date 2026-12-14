// audio.js — every sound synthesized with WebAudio: lapping water,
// cast whoosh, splash, nibble blips, reel clicks, catch chime.
// No audio files, no network; starts on the first user gesture.

let ctx = null, master = null, muted = false, ambientStarted = false;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  startAmbient();
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
export const isMuted = () => muted;

function tone(freq, dur, type = 'sine', gain = 0.16, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, filterFreq, gain = 0.2, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass'; filter.frequency.value = filterFreq; filter.Q.value = 0.8;
  const g = ctx.createGain(); g.gain.value = gain;
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

// Gentle filtered-noise wash that breathes like water on the pier posts.
function startAmbient() {
  if (!ctx || ambientStarted) return;
  ambientStarted = true;
  const len = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    last = last * 0.97 + (Math.random() * 2 - 1) * 0.03;
    data[i] = last * 3;
  }
  const src = ctx.createBufferSource(); src.buffer = buffer; src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 480;
  const g = ctx.createGain(); g.gain.value = 0.05;
  const lfo = ctx.createOscillator(), lfoGain = ctx.createGain();
  lfo.frequency.value = 0.14; lfoGain.gain.value = 0.025;
  lfo.connect(lfoGain).connect(g.gain);
  src.connect(filter).connect(g).connect(master);
  src.start(); lfo.start();
}

export const sfx = {
  cast: () => { noiseBurst(0.35, 1400, 0.10); tone(520, 0.3, 'sine', 0.05, 980); },
  splash: (big = false) => { noiseBurst(big ? 0.5 : 0.28, big ? 700 : 1000, big ? 0.32 : 0.18); },
  nibble: () => tone(740, 0.09, 'sine', 0.08, 560),
  bite: () => { tone(1180, 0.14, 'triangle', 0.2, 760); noiseBurst(0.2, 900, 0.16); },
  hook: () => { tone(880, 0.16, 'triangle', 0.2, 1320); sfx.splash(true); },
  reelClick: () => noiseBurst(0.03, 2600, 0.05),
  strain: () => tone(140, 0.18, 'sawtooth', 0.045, 110),
  snap: () => { tone(1500, 0.22, 'square', 0.1, 220); noiseBurst(0.25, 1800, 0.14); },
  escape: () => { tone(620, 0.35, 'sine', 0.12, 240); sfx.splash(); },
  catchFish: (rare = false) => {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.32, 'triangle', 0.16, null, i * 0.09));
    if (rare) [1319, 1568].forEach((f, i) => tone(f, 0.4, 'sine', 0.14, null, 0.36 + i * 0.11));
    sfx.splash(true);
  },
  coin: () => { tone(1568, 0.12, 'square', 0.07); tone(2093, 0.22, 'square', 0.07, null, 0.07); },
  buy: () => { sfx.coin(); tone(784, 0.25, 'triangle', 0.14, null, 0.12); },
  denied: () => tone(196, 0.22, 'triangle', 0.14, 147),
  bell: () => { tone(1047, 0.7, 'sine', 0.18); tone(1568, 0.5, 'sine', 0.08, null, 0.02); },
  click: () => tone(660, 0.07, 'triangle', 0.1),
};
