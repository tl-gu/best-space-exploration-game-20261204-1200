# STARFALL FRONTIER — 12 Worlds, 40 Relics, 18 Anomalies

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/tl-gu/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/tl-gu/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

A 3D space exploration game built for the [make.fun](https://make.fun/bounty/best-space-exploration-game-20261204-1200) bounty "Make the best space exploration game". It runs offline in a desktop browser from static files — no network, no build step.

## The hook

Cross the Helion system on gravity slingshots — fuel is only for course corrections. Scan and land on 12 worlds to chart 40 relics before the solar storm arrives. Every burn costs fuel, every slingshot is free speed, and every route is a decision against the storm clock.

## What's inside

- **12 named worlds** to reach, each with its own relics, description and hazards
- **40 relics** to chart, **18 anomalies** to trigger, **8 ship upgrades**, **24 achievements**
- **8 hazards** (solar flares, dust pirates, void mites, debris fields and more), each with a name, a rule and a countermeasure in the in-game codex
- 3D flight with inertia and drift, gravity slingshots, scanning, landing, harvesting, an upgrade shop and a beacon to bring the full chart home
- A dense HUD: hull / fuel / oxygen bars, storm clock, star-chart minimap, mission list, discovery log, scan readout, surface panel and a hotbar with counts
- Synthesised WebAudio sounds — no audio assets

## How to play

| Key | Action |
| --- | --- |
| W / ↑ | Thrust |
| S / ↓ | Brake |
| A / D or ← / → | Turn |
| E | Scan nearest world |
| L | Land / lift off |
| F | Chart relic (landed) |
| H | Harvest (landed) |
| T | Autopilot to the clicked / nearest world |
| U | Upgrade shop (docked at the beacon) |
| C | Hazard codex |
| P | Pause, M mute |

Win by charting all 40 relics. Lose if your hull or oxygen hits zero — or if you run out of fuel and drift helplessly for 10 seconds.

## Run it

Requires Node.js 22 or later. From this directory:

```sh
node serve.ts
```

Then open <http://localhost:8080> in desktop Chrome. To play a staged scene directly, use `?shot=cover&seed=1`, `?shot=scan&seed=1`, `?shot=landing&seed=1` or `?shot=storm&seed=1`.

## Entry

Built for the make.fun bounty [best-space-exploration-game-20261204-1200](https://make.fun/bounty/best-space-exploration-game-20261204-1200). The program at `main.ts` hands the game in with the vendored make.fun library; `game/` is the playable game and `screenshots/` holds four staged renders of the game's own code.
