// shot.mjs — headless-Chromium driver for Lanternfin Cove.
//   node shot.mjs shots   capture the four frozen ?shot= scenes, 1280x720
//   node shot.mjs play    scripted playtest: menu, cast, bite, hook,
//                         reel the fish in, catch counted, shop sale
// Node standard library only; talks CDP to the local Chromium build.

import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { extname, join } from 'node:path';

const CHROME = process.env.HOME + '/.cache/ms-playwright/chromium-1252/chrome-linux/chrome';
const PORT = 9362;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function serveGame() {
  const root = new URL('./game/', import.meta.url).pathname;
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
  const server = createServer((req, res) => {
    const path = req.url.split('?')[0];
    const file = join(root, path === '/' ? 'index.html' : path);
    try {
      const body = readFileSync(file);
      res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream' });
      res.end(body);
    } catch { res.writeHead(404); res.end('not found'); }
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

async function launch() {
  const chrome = spawn(CHROME, [
    '--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
    '--disable-dev-shm-usage', '--user-data-dir=/tmp/lanternfin-chrome-profile',
    `--remote-debugging-port=${PORT}`, '--window-size=1280,760',
    '--force-device-scale-factor=1', '--autoplay-policy=no-user-gesture-required', 'about:blank',
  ], { stdio: 'ignore' });
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      if (res.ok) return chrome;
    } catch { /* not up yet */ }
    await sleep(200);
  }
  throw new Error('chromium did not start');
}

async function connect() {
  const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
  const page = list.find((t) => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
  let id = 0;
  const pending = new Map();
  const errors = [];
  ws.onmessage = (msg) => {
    const data = JSON.parse(msg.data);
    if (data.id && pending.has(data.id)) { pending.get(data.id)(data); pending.delete(data.id); }
    if (data.method === 'Runtime.exceptionThrown') {
      errors.push('exception: ' + JSON.stringify(data.params.exceptionDetails).slice(0, 300));
    }
    if (data.method === 'Runtime.consoleAPICalled' && data.params.type === 'error') {
      errors.push('console: ' + JSON.stringify(data.params.args).slice(0, 300));
    }
    if (data.method === 'Network.loadingFailed') {
      errors.push('network: ' + JSON.stringify(data.params).slice(0, 200));
    }
  };
  const send = (method, params = {}) => new Promise((resolve) => {
    const msgId = ++id;
    pending.set(msgId, resolve);
    ws.send(JSON.stringify({ id: msgId, method, params }));
  });
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Network.enable');
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1280, height: 720, deviceScaleFactor: 1, mobile: false,
  });
  const evaluate = async (expression) => {
    const res = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (res.result && res.result.exceptionDetails) {
      throw new Error('evaluate failed: ' + JSON.stringify(res.result.exceptionDetails).slice(0, 400));
    }
    return res.result.result.value;
  };
  const goto = async (url) => { await send('Page.navigate', { url }); await sleep(1300); };
  const key = async (keyName, code) => {
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: keyName, code });
    await sleep(60);
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: keyName, code });
  };
  const mouse = async (type, x, y) => {
    await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
  };
  const click = async (x, y) => {
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
    await mouse('mousePressed', x, y);
    await mouse('mouseReleased', x, y);
  };
  const screenshot = async () => {
    const res = await send('Page.captureScreenshot', { format: 'jpeg', quality: 87 });
    return Buffer.from(res.result.data, 'base64');
  };
  return { send, evaluate, goto, key, mouse, click, screenshot, errors, close: () => ws.close() };
}

async function takeShots(base) {
  const page = await connect();
  mkdirSync(new URL('./screenshots/', import.meta.url).pathname, { recursive: true });
  const scenes = [
    ['cover', '1-cover.jpg'],
    ['menu', '2-menu.jpg'],
    ['cast', '3-cast-waiting.jpg'],
    ['shop', '4-shop-reckoning.jpg'],
  ];
  for (const [scene, file] of scenes) {
    await page.goto(`${base}/?shot=${scene}`);
    const state = await page.evaluate(
      'window.__cove.state.screen + "/" + window.__cove.state.phase'
      + ' + " catches " + window.__cove.state.catches');
    const bytes = await page.screenshot();
    writeFileSync(new URL(`./screenshots/${file}`, import.meta.url).pathname, bytes);
    console.log(file, bytes.length, 'bytes, state', state);
  }
  console.log('errors:', page.errors.length ? page.errors : 'none');
  page.close();
}

async function playtest(base) {
  const page = await connect();
  const ev = page.evaluate;
  await page.goto(`${base}/`);
  console.log('menu screen:', await ev('window.__cove.state.screen'),
    'fish:', await ev('window.__cove.state.fish.length'));
  await page.click(490, 599); // START FISHING
  await sleep(400);
  console.log('after start:', await ev('window.__cove.state.screen'),
    await ev('window.__cove.state.phase'),
    'dayLeft:', await ev('Math.round(window.__cove.state.dayLeft)'));
  // Aim far, hold to charge, release to cast.
  await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 760, y: 320 });
  await page.mouse('mousePressed', 760, 320);
  await sleep(750);
  console.log('charging power:', await ev('window.__cove.state.power.toFixed(2)'));
  await page.mouse('mouseReleased', 760, 320);
  await sleep(1100);
  console.log('after cast:', await ev('window.__cove.state.phase'),
    'bobber x:', await ev('window.__cove.state.bobber && Math.round(window.__cove.state.bobber.x)'),
    'biter:', await ev('window.__cove.state.biter && window.__cove.state.biter.species.name'));
  // Wait for the bite, then strike.
  for (let i = 0; i < 40; i++) {
    if (await ev('window.__cove.state.phase') === 'bite') break;
    await sleep(200);
  }
  console.log('phase before strike:', await ev('window.__cove.state.phase'));
  await page.click(760, 320);
  await sleep(300);
  console.log('after strike:', await ev('window.__cove.state.phase'),
    'hooked:', await ev('window.__cove.state.hook && window.__cove.state.hook.fish.species.name'));
  // Reel in bursts: hold while calm, release while it runs / tension high.
  for (let i = 0; i < 90; i++) {
    const phase = await ev('window.__cove.state.phase');
    if (phase !== 'reeling') break;
    const tension = await ev('window.__cove.state.hook.tension');
    const pulling = await ev('window.__cove.state.hook.pulling');
    if (pulling || tension > 72) {
      await page.mouse('mouseReleased', 760, 320);
      await sleep(420);
    } else {
      await page.mouse('mousePressed', 760, 320);
      await sleep(520);
      await page.mouse('mouseReleased', 760, 320);
      await sleep(160);
    }
  }
  console.log('after fight:', await ev('window.__cove.state.phase'),
    'catches:', await ev('window.__cove.state.catches'),
    'lastCatch:', await ev('window.__cove.state.lastCatch && (window.__cove.state.lastCatch.species.name + " " + window.__cove.state.lastCatch.kg + "kg " + window.__cove.state.lastCatch.value + "c")'),
    'creel:', await ev('window.__cove.state.creel.length'),
    'log total:', await ev('Object.values(window.__cove.state.log).reduce((a,e)=>a+e.count,0)'));
  await page.click(600, 400); // dismiss catch card if shown
  await sleep(300);
  await page.key('b', 'KeyB');
  await sleep(300);
  console.log('shop screen:', await ev('window.__cove.state.screen'),
    'coins before sale:', await ev('window.__cove.state.coins'));
  await page.click(490, 216); // SELL CREEL
  await sleep(300);
  console.log('after sale: coins', await ev('window.__cove.state.coins'),
    'creel', await ev('window.__cove.state.creel.length'),
    'note:', await ev('window.__cove.state.shopNote'));
  await page.click(490, 605); // BACK TO THE PIER
  await sleep(300);
  await page.key('p', 'KeyP');
  await sleep(200);
  console.log('paused:', await ev('window.__cove.state.paused'),
    'screen:', await ev('window.__cove.state.screen'));
  await page.key('p', 'KeyP');
  console.log('errors:', page.errors.length ? page.errors : 'none');
  page.close();
}

const server = await serveGame();
const base = `http://127.0.0.1:${server.address().port}`;
const chrome = await launch();
try {
  if (process.argv[2] === 'play') await playtest(base);
  else await takeShots(base);
} finally {
  chrome.kill();
  server.close();
}
