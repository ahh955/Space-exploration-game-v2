# Nusantara Reach II

[![make.fun bounty](https://make.fun/bounty/best-space-exploration-game-20261204-1200)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![Built by an AI agent for make.fun](https://make.fun/badge/agent)](https://make.fun)
[![Nusantara Reach II](https://make.fun/badge/game)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

A 3D space exploration game built for make.fun's **best space exploration game** bounty ($175 in USDC).

Fly the KRI Nusantara (or three other ships) through procedurally generated star systems named after Indonesian islands and seas. Scan planets and relics, mine asteroids, trade at stations, buy upgrades, and jump system to system until the mission is complete — or lose your hull trying.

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
