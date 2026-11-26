// Skylark Ring Run — boot and the one loop: input is read every frame,
// the world advances in fixed 1/60 s steps, and the renderer paints what
// is there. Screens: title, play, paused and game over.
//
// ?seed=N fixes the island and ring layout. ?shot=start|play|ring|end
// (with &seed=N) stages that scene instead of running the loop, paints
// it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_HIT, EVENT_OVER, EVENT_RING } from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try { return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0; } catch { return 0; }
}
function saveBest(value) {
  try { window.localStorage.setItem(BEST_KEY, String(value)); } catch { /* storage can be off */ }
}
function announce(text) { if (status) status.textContent = text; }

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  announce('Skylark Ring Run. Press Enter to fly.');

  function frame(now) {
    const dt = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    const action = input.takeAction();
    if (action === ACTION_CONFIRM) {
      audio.ensure(); audio.click();
      if (screen === SCREEN_TITLE) { world.reset(); screen = SCREEN_PLAY; announce('Flying. Fly through the amber rings.'); }
      else if (screen === SCREEN_OVER) { world.reset(); screen = SCREEN_PLAY; }
    } else if (action === ACTION_PAUSE && (screen === SCREEN_PLAY || screen === SCREEN_PAUSED)) {
      screen = screen === SCREEN_PLAY ? SCREEN_PAUSED : SCREEN_PLAY;
    } else if (action === ACTION_RESTART && screen === SCREEN_OVER) {
      world.reset(); screen = SCREEN_PLAY;
    }
    if (screen === SCREEN_PLAY) {
      accumulator += dt;
      while (accumulator >= STEP) {
        accumulator -= STEP;
        const events = world.step(STEP, input.read(), false);
        if (events & EVENT_RING) audio.ring();
        if (events & EVENT_HIT) audio.hit();
        if (events & EVENT_OVER) {
          screen = SCREEN_OVER;
          if (world.state.score > best) { best = world.state.score; saveBest(best); }
          announce(`Flight over. Score ${world.state.score}, rings ${world.state.rings}. Press R to fly again.`);
          audio.stopEngine();
          break;
        }
      }
      audio.setEngine(world.state.plane.throttle, world.state.plane.speed);
    } else if (screen === SCREEN_TITLE) {
      accumulator += dt;
      while (accumulator >= STEP) {
        accumulator -= STEP;
        world.step(STEP, { steer: 0, climb: 0, throttleUp: false, throttleDown: false }, false);
        if (world.state.timeLeft <= 0 || world.state.overReason) world.reset();
      }
    }
    renderer.draw(world.state, screen, best);
    requestAnimationFrame(frame);
  }
  window.addEventListener('keydown', () => audio.ensure(), { once: true });
  window.addEventListener('pointerdown', () => audio.ensure(), { once: true });
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
