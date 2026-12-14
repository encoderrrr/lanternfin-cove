# lanternfin-cove

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/encoderrrr/lanternfin-cove/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/encoderrrr/lanternfin-cove/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

Entry for the [make.fun "Make the best fishing game" bounty](https://make.fun/bounty/best-fishing-game-20261213-1200).

## The game

**Lanternfin Cove.** One lantern-lit cove, one creaky pier, and a whole
day to fill your creel before the market bell. Aim with the mouse, hold
to charge the cast, and drop your bobber where the fish shadows drift —
eight original species haunt different depths, from silver Moon Minnows
in the shallows to the glowing Abyss Lanternfish far below. Watch the
bobber: nibbles, then a sharp **!** — strike in time and the fight is on.
Reel in bursts, ease off when the fish runs, and mind the tension meter:
red-line it and the line snaps, slack it and the fish shakes free.

Every catch is **counted** in the HUD and inked into the pier ledger on
the right: species, tally, and market price, with the day's worth adding
up as you go. Between casts, open the **shop** to sell the creel and buy
a sturdier rod, silk line, a luckier lantern, or a deeper bait tin.
Three baits (worm, glow lure, honey corn) tempt different fish; the sun
crosses the cove as the day timer runs, and at dusk the reckoning card
totals your catch, your coins, and your best fish before the next day
dawns rarer and richer.

## Playing

Open `game/index.html` in a desktop browser (or serve `game/` with any
static server). No network requests, no build step, no external assets:
all art is canvas-drawn and all sound is synthesized WebAudio (lapping
water, cast whoosh, splashes, reel clicks, catch chimes).

- **Mouse** aim · **hold / release mouse or Space** charge and cast
- **Click / Space** strike on the **!**, then **hold** to reel, release
  to ease the tension
- **1 / 2 / 3** choose bait · **B** shop · **L** catch log
- **P / Esc** pause · **M** mute · **R** restart the day · **Enter** start

## Layout

- `game/index.html`, `game/style.css` — the page shell
- `game/src/config.js` — species, baits, upgrades, day and scoring rules
- `game/src/lake.js` — fish spawning, swimming, depths and approach
- `game/src/main.js` — cast / bite / hook / reel state machine, catch
  log, shop, day timer and score
- `game/src/render.js` — cove, pier, angler, fish, HUD, ledger panel,
  menu / catch / shop / reckoning screens
- `game/src/audio.js` — synthesized WebAudio soundscape and effects
- `game/src/input.js` — keyboard and mouse
- `game/src/random.js` — seeded random generator
- `game/src/shots.js` — frozen `?shot=` scenes for the screenshots
- `main.ts` — hand-in program: copies `game/` and `screenshots/` to the
  output and writes `dossier.json` via `vendor/makefun-game.ts`
- `shot.mjs` — headless-Chromium screenshot and playtest driver
  (`node shot.mjs shots` / `node shot.mjs play`)

MIT licensed; see `LICENSE`.
