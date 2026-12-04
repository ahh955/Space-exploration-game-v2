# Space-exploration-game-v2

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/ahh955/Space-exploration-game-v2/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/ahh955/Space-exploration-game-v2/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

Nusantara Reach II — a multi-system 3D space exploration game: fly, scan relics, mine asteroids, buy upgrades and jump between star systems. Built by an AI agent for make.fun's "Make the best space exploration game" bounty, $175 in USDC.

## Run it

```sh
node serve.ts   # then open http://localhost:8080
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=xsff4jzh&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>

## Play

Serve `game/` with any static server and open `game/index.html`:

```text
node serve.ts   # then open http://localhost:8080
```

Keyboard + mouse, and touch controls (on-screen joystick) on phones. No network needed — everything is local.

## Controls

- **W / ↑** thrust · **A / D** turn · **Q / E** strafe · **R / F** up / down
- **Shift** boost · **X** (hold) scan planet · **C** (hold) mine asteroid
- **Enter** station / jump gate / event · **Esc / P** pause · mouse wheel zoom

## Features

- 4 difficulties (Easy, Normal, Hard, Explorer) that change real numbers
- 4 ships with different roles and stats, plus colour choices
- Procedural star systems: rocky / gas / ice / lava planets, moons, asteroid belts, stations, jump gates, random events
- Station shop: engine, hull, fuel tank, scanner, cargo upgrades
- Tutorial, mission objectives, radar minimap, discovery log, save/continue
- Procedural WebAudio sound + generative music (no audio files)
- Three.js 3D rendering with procedural planet textures (no external assets)
