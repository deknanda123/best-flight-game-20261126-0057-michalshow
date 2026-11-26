// Skylark Ring Run — keyboard and mouse input. Arrows / WASD steer,
// Shift throttles up, Ctrl or S throttles down, mouse drag steers too,
// P pauses, Enter / Space starts, R restarts after a flight ends.
export const ACTION_CONFIRM = 'confirm';
export const ACTION_PAUSE = 'pause';
export const ACTION_RESTART = 'restart';

const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ShiftLeft: 'throttleUp', ShiftRight: 'throttleUp',
  ControlLeft: 'throttleDown', ControlRight: 'throttleDown',
};

export function createInput(canvas) {
  const held = new Set();
  const queue = [];
  let dragX = 0;
  let dragY = 0;
  let dragging = false;
  let lastX = 0;
  let lastY = 0;

  function onKeyDown(event) {
    if (event.code === 'Enter' || event.code === 'Space') { queue.push(ACTION_CONFIRM); event.preventDefault(); }
    else if (event.code === 'KeyP') queue.push(ACTION_PAUSE);
    else if (event.code === 'KeyR') queue.push(ACTION_RESTART);
    else if (KEYMAP[event.code]) { held.add(KEYMAP[event.code]); event.preventDefault(); }
  }
  function onKeyUp(event) { if (KEYMAP[event.code]) held.delete(KEYMAP[event.code]); }
  function onDown(event) { dragging = true; lastX = event.clientX; lastY = event.clientY; }
  function onMove(event) {
    if (!dragging) return;
    dragX += event.clientX - lastX;
    dragY += event.clientY - lastY;
    lastX = event.clientX; lastY = event.clientY;
  }
  function onUp() { dragging = false; dragX = 0; dragY = 0; }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);

  return {
    read() {
      const steer = (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0)
        + Math.max(-1, Math.min(1, dragX / 90));
      const climb = (held.has('up') ? 1 : 0) - (held.has('down') ? 1 : 0)
        + Math.max(-1, Math.min(1, -dragY / 90));
      dragX *= 0.82; dragY *= 0.82;
      return {
        steer: Math.max(-1, Math.min(1, steer)),
        climb: Math.max(-1, Math.min(1, climb)),
        throttleUp: held.has('throttleUp'),
        throttleDown: held.has('throttleDown'),
      };
    },
    takeAction() { return queue.shift() ?? null; },
    hasAction(name) { const i = queue.indexOf(name); if (i >= 0) { queue.splice(i, 1); return true; } return false; },
  };
}
