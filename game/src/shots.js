// Skylark Ring Run — screenshot scenes behind ?shot=start|play|ring|end.
// Each one plays the real rules forward from a fresh world for a fixed
// number of steps, steered by a simple autopilot that chases the next
// ring and sidesteps peaks and balloons, so the frame is what a short
// game really looks like and the same seed always gives the same frame.
import { STEP } from './config.js';
import { EVENT_OVER, EVENT_RING } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const SAMPLE = STEP;

/** Steer toward the nearest ring, dodging a hazard that is close ahead. */
export function autopilot(state, reckless) {
  const ring = state.ringsList.find((r) => r.dist > 0 && !r.collected) || null;
  let targetX = ring ? ring.x : 0;
  let targetAlt = ring ? ring.alt : 420;
  if (!reckless) {
    for (const peak of state.peaks) {
      if (peak.dist > 0 && peak.dist < 320 && Math.abs(peak.x - state.plane.x) < 90) {
        targetX = peak.x > state.plane.x ? state.plane.x - 160 : state.plane.x + 160;
      }
    }
    for (const b of state.balloons) {
      if (b.dist > 0 && b.dist < 320 && Math.abs(b.x - state.plane.x) < 90 && Math.abs(b.alt - state.plane.alt) < 90) {
        targetX = b.x > state.plane.x ? state.plane.x - 150 : state.plane.x + 150;
        targetAlt = b.alt > state.plane.alt ? state.plane.alt - 120 : state.plane.alt + 120;
      }
    }
  }
  const steer = Math.max(-1, Math.min(1, (targetX - state.plane.x) / 130));
  const climb = Math.max(-1, Math.min(1, (targetAlt - state.plane.alt) / 160));
  return { steer, climb, throttleUp: true, throttleDown: false };
}

function stepFor(world, seconds, reckless) {
  let events = 0;
  for (let i = 0; i < seconds / SAMPLE; i += 1) {
    events = world.step(SAMPLE, autopilot(world.state, reckless), false);
    if (events & EVENT_OVER) break;
  }
  return events;
}

/**
 * Set `world` to the named scene and return the screen to draw over it
 * and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'ring') {
    let events = 0;
    for (let i = 0; i < 40 / SAMPLE; i += 1) {
      events = world.step(SAMPLE, autopilot(world.state, false), false);
      if (events & EVENT_RING) break;
      if (events & EVENT_OVER) break;
    }
    for (let i = 0; i < 0.6 / SAMPLE; i += 1) world.step(SAMPLE, { steer: 0, climb: 0, throttleUp: false, throttleDown: false }, false);
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'play') {
    stepFor(world, 26, false);
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'end') {
    world.state.timeLeft = 7;
    stepFor(world, 30, true);
    // The flight is over either way: show the finished flight, timer at 0.
    world.state.timeLeft = 0;
    if (!world.state.overReason) world.state.overReason = 'TIME UP — COURSE COMPLETE';
    return { screen: SCREEN_OVER, best: world.state.score };
  }
  // Title scene: scroll the scenery toward the plane without playing the
  // rules, so the cover shows a clean world — score 0, 3 lives, a ring
  // and the runway island ahead, no hit banner.
  for (const list of [world.state.islands, world.state.ringsList, world.state.peaks, world.state.balloons]) {
    for (const o of list) o.dist -= 320;
  }
  for (const c of world.state.clouds) c.x -= 60;
  return { screen: SCREEN_TITLE, best: 0 };
}
