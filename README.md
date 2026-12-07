# AURORA DERBY: 7v7 MOMENTUM SOCCER — 90-MINUTE MATCHES, 3 FORMATIONS

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/egisiqotuje08/best-soccer-game-20261207-1600-r2148/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/egisiqotuje08/best-soccer-game-20261207-1600-r2148/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

A complete, original 7v7 soccer game for the desktop browser. Ember FC against Harbor City in the Aurora Derby: shape passing triangles to build **Momentum**, then spend it on a rising power shot — and win the ball back to build **Counter**, because turnovers arm a counterattack that pays double. Pressing traps, stamina, three formations, a commentator who remembers the scorers, and a match that ends at full time with a rematch.

## Play

Open `game/index.html` in Chrome (or run `node serve.ts` and open http://localhost:8080). No network, no build step.

- **Move** WASD / arrows · **Sprint** Shift (drains stamina)
- **Pass** J or mouse click (aim with the mouse; teammates shape live passing lanes)
- **Shoot** hold K or Space to charge, release to strike — at 70% Momentum the shot becomes a rising power shot
- **Switch player** Q · **Tackle** J when defending
- **Menu:** F cycles formation (2-3-1 / 3-2-1 / 2-2-2), P cycles pressing (LOW / MEDIUM / HIGH), Enter kicks off. R rematches at full time.

Matches run two halves on a 90-minute clock. Goals bring the crowd to its feet; the commentator remembers who scored last time.

## Structure

The game's own source is split into one-job files under `game/js/`:

- `config.js` — pitch geometry, kits, formations, match timing
- `rng.js` — seeded randomness for reproducible scenes
- `state.js` — match state, kickoff resets, clock, goals, full time
- `players.js` — movement, `buildLivePassingLanes`, `shapePassingTriangle`, `staminaDrain`
- `ball.js` — `passBallTravel`, `shotTrajectory`, `integrateMomentumShotArc`, goal and restart logic
- `ai.js` — `applyPressingTrap`, marking, goalkeeper, Harbor attack decisions
- `momentum.js` — momentum earned by shaped passes, power-shot spending
- `commentary.js` — commentator with scorer memory
- `input.js` — keyboard and mouse control
- `pitch-view.js` — marked pitch with aurora center motif, white-post goals
- `crowd-view.js` — aurora ribbons, tiered stands, cheer wave, confetti, flags
- `lanes-view.js` — passing lanes, pressing zone, trap split, run arrow, cut lane, shot aim
- `players-view.js` — kits, stamina bars, tackle slide, ball
- `hud-view.js` — broadcast scoreboard and clock, momentum and counter meters, banners, panels
- `render.js` — frame orchestrator drawing the views back to front in named layers
- `match-tests.js` — headless match-flow tests: pass travel, trap-split momentum, stamina, Harbor counterattack, lane-cut counterattacks, six varied full matches, full time
- `game-loop.js` — match clock, phases, event orchestration, sound
- `main.js` — initialization and deterministic screenshot scenes

## Hand-in

`node main.ts` copies `game/` and `screenshots/` to `/output` (or `MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` with the kit's `buildDossier`. Logic tests: `node test-chain.mjs`.

Original names, art, and code throughout; no commercial game assets.
