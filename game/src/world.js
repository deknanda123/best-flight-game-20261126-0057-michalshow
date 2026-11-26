// Skylark Ring Run — the flight world: the plane, the ring course, the
// islands and runway, mountain peaks and hot-air balloons, fuel, lives,
// timer, level and scoring. Pure rules, no drawing.
import {
  GAME_TIME, LEVEL_EVERY_RINGS, MAX_ALT, MAX_THROTTLE, MIN_ALT, MIN_THROTTLE,
  RING_FUEL_BONUS, RING_RADIUS, RING_SCORE, RING_TIME_BONUS, SPAWN_DIST,
  START_LIVES, WORLD_HALF_WIDTH,
} from './config.js';

export const EVENT_RING = 1;
export const EVENT_HIT = 2;
export const EVENT_OVER = 4;
export const EVENT_LEVEL = 8;

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

export function createWorld(random) {
  const state = {
    plane: { x: 0, alt: 420, heading: 0, bank: 0, pitch: 0, throttle: 0.72, speed: 195 },
    score: 0, rings: 0, lives: START_LIVES, fuel: 100, timeLeft: GAME_TIME,
    level: 1, distance: 0, invuln: 0, message: '', messageT: 0, overReason: '',
    ringsList: [], peaks: [], balloons: [], islands: [], clouds: [], elapsed: 0,
  };

  function makeIsland(dist, main) {
    return {
      x: main ? 0 : random.range(-420, 420),
      dist,
      radius: main ? 300 : random.range(90, 190),
      height: main ? 150 : random.range(40, 120),
      main: !!main,
      palms: random.int(2, 6),
    };
  }
  function makeRing(dist) {
    return {
      x: clamp(state.plane.x + random.range(-260, 260), -WORLD_HALF_WIDTH, WORLD_HALF_WIDTH),
      alt: random.range(220, 700), dist, passed: false, collected: false,
    };
  }
  function makePeak(dist) {
    return { x: random.range(-460, 460), dist, height: random.range(220, 430) };
  }
  function makeBalloon(dist) {
    return {
      x: random.range(-420, 420), alt: random.range(260, 640), dist,
      hue: random.pick(['#e25555', '#f2a541', '#5aa9e6', '#7bc96f', '#b678d8']),
    };
  }
  function makeCloud() {
    return { x: random.range(-600, 600), y: random.range(30, 210), size: random.range(50, 130), speed: random.range(4, 14) };
  }

  function reset() {
    state.plane = { x: 0, alt: 420, heading: 0, bank: 0, pitch: 0, throttle: 0.72, speed: 195 };
    state.score = 0; state.rings = 0; state.lives = START_LIVES; state.fuel = 100;
    state.timeLeft = GAME_TIME; state.level = 1; state.distance = 0;
    state.invuln = 0; state.message = ''; state.messageT = 0; state.overReason = ''; state.elapsed = 0;
    state.islands = [makeIsland(760, true), makeIsland(1150, false), makeIsland(300, false)];
    state.ringsList = [makeRing(520), makeRing(880), makeRing(1240)];
    state.peaks = [makePeak(980), makePeak(1350)];
    state.balloons = [makeBalloon(760), makeBalloon(1180)];
    state.clouds = [];
    for (let i = 0; i < 9; i += 1) state.clouds.push(makeCloud());
  }

  function spawnAhead(list, make, minDist) {
    const far = list.reduce((m, o) => Math.max(m, o.dist), 0);
    if (far < minDist) list.push(make(SPAWN_DIST + random.range(0, 200)));
  }

  function step(dt, cmd, autopilot) {
    const p = state.plane;
    const events = 0;
    let out = 0;
    state.elapsed += dt;
    if (state.messageT > 0) state.messageT -= dt;
    if (state.invuln > 0) state.invuln -= dt;

    // Steering: bank follows the stick, heading follows the bank, the
    // plane slides sideways with its heading and climbs with pitch.
    const targetBank = clamp(cmd.steer, -1, 1) * 34;
    p.bank += (targetBank - p.bank) * Math.min(1, dt * 6);
    p.heading = (p.heading + p.bank * dt * 0.55 + 360) % 360;
    p.pitch = clamp(cmd.climb, -1, 1) * 11;
    p.alt = clamp(p.alt + cmd.climb * 150 * dt, MIN_ALT, MAX_ALT);
    p.throttle = clamp(p.throttle + (cmd.throttleUp ? dt * 0.35 : 0) - (cmd.throttleDown ? dt * 0.35 : 0), MIN_THROTTLE, MAX_THROTTLE);
    p.speed = 138 + p.throttle * 92 + (state.level - 1) * 9;
    const forward = p.speed * dt * 2.4;
    p.x = clamp(p.x + Math.sin((p.heading * Math.PI) / 180) * forward * 0.9 + cmd.steer * dt * 55, -WORLD_HALF_WIDTH, WORLD_HALF_WIDTH);
    state.distance += forward;
    state.fuel = Math.max(0, state.fuel - dt * (0.22 + p.throttle * 0.24));
    state.timeLeft = Math.max(0, state.timeLeft - dt);

    for (const c of state.clouds) { c.x -= c.speed * dt; if (c.x < -700) c.x = 700; }

    const move = (o) => { o.dist -= forward; };
    for (const o of state.ringsList) move(o);
    for (const o of state.peaks) move(o);
    for (const o of state.balloons) move(o);
    for (const o of state.islands) move(o);

    // Rings: flying through the centre collects it.
    for (const ring of state.ringsList) {
      if (!ring.collected && ring.dist <= 0 && ring.dist > -90) {
        const dx = ring.x - p.x;
        const dy = ring.alt - p.alt;
        if (Math.hypot(dx, dy) < RING_RADIUS) {
          ring.collected = true;
          state.rings += 1;
          state.score += RING_SCORE;
          state.timeLeft = Math.min(GAME_TIME, state.timeLeft + RING_TIME_BONUS);
          state.fuel = Math.min(100, state.fuel + RING_FUEL_BONUS);
          state.message = `+${RING_SCORE}  RING ${state.rings}!`;
          state.messageT = 1.6;
          out |= EVENT_RING;
          if (state.rings % LEVEL_EVERY_RINGS === 0) {
            state.level += 1;
            state.message = `LEVEL ${state.level} — FASTER!`;
            out |= EVENT_LEVEL;
          }
        } else { ring.passed = true; }
      }
    }
    state.ringsList = state.ringsList.filter((r) => r.dist > -120);
    spawnAhead(state.ringsList, makeRing, 900);

    // Hazards: peaks and balloons only hurt when the plane is low / close.
    if (state.invuln <= 0) {
      for (const peak of state.peaks) {
        if (peak.dist <= 0 && peak.dist > -70 && Math.abs(peak.x - p.x) < 46 && p.alt < peak.height + 30) {
          state.lives -= 1; state.invuln = 2.2; state.fuel = Math.max(0, state.fuel - 8);
          state.message = 'MOUNTAIN HIT!'; state.messageT = 1.6; out |= EVENT_HIT; break;
        }
      }
      if (!(out & EVENT_HIT)) {
        for (const b of state.balloons) {
          if (b.dist <= 0 && b.dist > -70 && Math.abs(b.x - p.x) < 52 && Math.abs(b.alt - p.alt) < 58) {
            state.lives -= 1; state.invuln = 2.2; state.fuel = Math.max(0, state.fuel - 6);
            state.message = 'BALLOON HIT!'; state.messageT = 1.6; out |= EVENT_HIT; break;
          }
        }
      }
    }
    state.peaks = state.peaks.filter((o) => o.dist > -140);
    state.balloons = state.balloons.filter((o) => o.dist > -140);
    state.islands = state.islands.filter((o) => o.dist > -420);
    spawnAhead(state.peaks, makePeak, 1000);
    spawnAhead(state.balloons, makeBalloon, 1000);
    if (state.islands.length < 3) state.islands.push(makeIsland(SPAWN_DIST, false));

    if (state.lives <= 0) state.overReason = 'OUT OF LIVES';
    else if (state.fuel <= 0) state.overReason = 'OUT OF FUEL';
    else if (state.timeLeft <= 0) state.overReason = 'TIME UP — COURSE COMPLETE';
    if (state.overReason) out |= EVENT_OVER;
    return out | events;
  }

  reset();
  return { state, reset, step };
}
