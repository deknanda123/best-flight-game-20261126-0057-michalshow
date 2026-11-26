# Skylark Ring Run

An original flight game for the make.fun "Make the best flight game" bounty.
Fly the propeller plane **Skylark SKY-7** in chase view over a tropical
sea — green islands with beaches, palms and a runway, snow-capped peaks,
hot-air balloons, white clouds and a low sun — and thread the glowing
amber target rings.

## How to play

- **Goal:** fly through as many amber rings as you can in 120 seconds.
  Each ring is **+100 points, +3 seconds and +6% fuel**. Every 5 rings
  you level up and the Skylark flies faster.
- **Hazards:** mountain peaks and hot-air balloons. A hit costs a life
  (3 lives) and fuel. Run out of lives, fuel or time and the flight ends.
- **Fuel** drains as you fly; rings are the only way to top it up, so a
  sortie is a real decision: chase a far ring, or play safe and save fuel.

## Controls

| Key | Action |
| --- | --- |
| Arrow keys / WASD | Pitch and bank / turn |
| Shift | Throttle up |
| Ctrl (or S) | Throttle down |
| Mouse drag | Steer |
| Enter / Space | Start |
| P | Pause |
| R | Fly again after game over |

## Instruments

The HUD shows altitude (ft), speed (knots), heading (degrees, with a
compass strip), score, rings, timer, lives, fuel and throttle. The lit
panel at the bottom has an artificial-horizon ball, an altimeter tape,
an airspeed tape, fuel and throttle bars, the level, and a course strip
showing the next rings ahead.

## Deterministic screenshots

`?seed=N` fixes the world. `?shot=start|play|ring|end` (with `&seed=N`)
stages that scene from the real rules with an autopilot, paints twice
and sets `window.__shotReady = true`. See `shots.json` (all seed 7).

## Run it

```sh
node serve.ts        # game/ on http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # hand-in check
```

## Files

- `game/index.html` — the page, canvas 1280×720
- `game/src/config.js` — tuning numbers
- `game/src/random.js` — seeded random (mulberry32)
- `game/src/world.js` — flight rules, rings, hazards, fuel, scoring
- `game/src/input.js` — keyboard + mouse drag
- `game/src/audio.js` — WebAudio synth: engine hum, ring chime, hit thud
- `game/src/render.js` — pseudo-3D chase view, terrain, plane, HUD, panel
- `game/src/shots.js` — staged screenshot scenes + autopilot
- `game/src/main.js` — boot, fixed-step loop, screens
- `main.ts` — copies game/ + screenshots/ to /output, writes dossier.json
- `serve.ts` — tiny local static server for game/
- `screenshots/` — 4 real renders of the game (1280×720 JPEG)

No network requests, no vendored libraries, Canvas 2D only, sounds are
synthesised in the browser. Original art, names and sounds throughout.
