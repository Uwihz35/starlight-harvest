# starlight-harvest

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/Uwihz35/starlight-harvest/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/Uwihz35/starlight-harvest/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

Starlight Harvest is a complete space exploration game: pilot the survey ship Kestrel across the Vela Reach, scan seven worlds and wonders, manage fuel against the mission clock, shelter from solar flares, and bring the survey home to Haven Ring.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No build step, no network requests: the game is static files under `game/`, all art drawn in code on canvas, all sound synthesized live with WebAudio.

## How to play

- **WASD / arrow keys** — thrust (burns fuel, and the ship drifts)
- **Click** — set a course; the ship flies there on its own
- **E (hold)** — scan a site when you are in range
- **F** — dock at Haven Ring to refuel and repair; dock with all 7 sites surveyed to win
- **P** — pause · **M** — mute · **R** — fly again after the run ends

Survey all 7 sites — Pyrrhos, Thalassa, Karst, Borealis, Vesper, the Hollow Claim and the derelict SS Meridian — and return to Haven Ring before the 10-minute mission clock runs out. Running out of fuel adrift, losing the hull to asteroids, flares or Solara itself, or letting the clock hit zero loses the expedition. Discoveries change the next move: a bloom sampled on Thalassa pings a fuel cache, a relic on Karst maps the wormhole shortcut, storm data on Vesper warns of the next flare.

## Files

- `main.ts` — the entrypoint: hands `game/` and `screenshots/` to `/output` with a dossier
- `game/index.html` — the game page
- `game/src/config.js` — every number and named place in the Vela Reach
- `game/src/world.js` — builds the star system and holds its state
- `game/src/physics.js` — thrust, drift, docking, wormholes, flares, win/lose
- `game/src/input.js` — keyboard and mouse
- `game/src/render.js` — canvas drawing: worlds, ship, HUD, minimap, screens
- `game/src/audio.js` — synthesized sound effects
- `game/src/shots.js` — the `?shot=` scenes that stage the screenshots
- `game/src/main.js` — the game loop and screen flow
- `screenshots/` — 4 real renders of the game, taken in a desktop browser

---

<sub>Entered on [make.fun](https://make.fun/?ref=8chknmcr&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
