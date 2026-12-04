// Starlight Harvest — input.js
// One job: read the keyboard and mouse and turn them into what the ship
// should do this step — thrust direction, scan held, dock pressed, waypoint.

export function createInput() {
  return {
    keys: new Set(),
    mouse: { x: 0, y: 0, down: false, clicked: false, worldX: 0, worldY: 0 },
    dockPressed: false,
    pausePressed: false,
    mutePressed: false,
    restartPressed: false,
    anyKey: false,
  };
}

/** Thrust vector from WASD / arrow keys: { x, y } each in -1..1. */
export function thrustFromKeys(input) {
  const k = input.keys;
  let x = 0;
  let y = 0;
  if (k.has('a') || k.has('arrowleft')) x -= 1;
  if (k.has('d') || k.has('arrowright')) x += 1;
  if (k.has('w') || k.has('arrowup')) y -= 1;
  if (k.has('s') || k.has('arrowdown')) y += 1;
  if (x !== 0 && y !== 0) { x *= Math.SQRT1_2; y *= Math.SQRT1_2; }
  return { x, y };
}

export function scanHeld(input) {
  return input.keys.has('e') || input.keys.has(' ') || input.mouse.down;
}

/** Wire DOM events onto the input object. Canvas gives screen coords. */
export function attachInput(input, canvas, callbacks) {
  const keyName = (e) => e.key.toLowerCase();
  window.addEventListener('keydown', (e) => {
    const k = keyName(e);
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (!e.repeat) {
      input.anyKey = true;
      if (k === 'f') input.dockPressed = true;
      if (k === 'p' || k === 'escape') input.pausePressed = true;
      if (k === 'm') input.mutePressed = true;
      if (k === 'r') input.restartPressed = true;
      if (k === 'enter') callbacks.onConfirm();
    }
    input.keys.add(k);
  });
  window.addEventListener('keyup', (e) => input.keys.delete(keyName(e)));
  window.addEventListener('blur', () => input.keys.clear());
  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = e.clientX - rect.left;
    input.mouse.y = e.clientY - rect.top;
  });
  canvas.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return;
    input.mouse.down = true;
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = e.clientX - rect.left;
    input.mouse.y = e.clientY - rect.top;
    input.mouse.clicked = true;
  });
  window.addEventListener('mouseup', () => { input.mouse.down = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
}

/** Clear one-shot presses after the step has read them. */
export function clearPresses(input) {
  input.dockPressed = false;
  input.pausePressed = false;
  input.mutePressed = false;
  input.restartPressed = false;
  input.mouse.clicked = false;
  input.anyKey = false;
}
