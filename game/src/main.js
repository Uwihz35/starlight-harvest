// Starlight Harvest — main.js
// One job: run the game. Owns the loop, the screens (title / play / win /
// lose), pause and restart, and wires input, audio and the ?shot= scenes.

import { VIEW, cameraFor, draw } from './render.js';
import { createWorld, SCREEN_LOSE, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './world.js';
import { attachInput, clearPresses, createInput } from './input.js';
import { stepWorld } from './physics.js';
import { alarm, blip, chime, createAudio, ensureAudio, setThrustHum } from './audio.js';
import { stageShot } from './shots.js';

const STEP = 1 / 60;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const audio = createAudio();
const input = createInput();

let world;
let paused = false;
let lastEvent = '';
let accumulator = 0;
let lastTime = 0;

function resizeCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

/** Convert the mouse position into world coordinates for click-to-fly. */
function updateMouseWorld(camera) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = VIEW.width / rect.width;
  const scaleY = VIEW.height / rect.height;
  input.mouse.worldX = camera.x + input.mouse.x * scaleX;
  input.mouse.worldY = camera.y + input.mouse.y * scaleY;
}

/** Launch from the title screen into a fresh expedition. */
function launch() {
  ensureAudio(audio);
  world = createWorld();
  world.screen = SCREEN_PLAY;
  world.ship.docked = false;
  world.ship.y = 1600 + 64 + 46;
  paused = false;
  blip(audio, 520, 0.15, 'sine', 0.12);
}

function restart() {
  launch();
}

attachInput(input, canvas, {
  onConfirm: () => {
    if (world && world.screen === SCREEN_TITLE) launch();
  },
});
canvas.addEventListener('mousedown', () => {
  ensureAudio(audio);
  if (world && world.screen === SCREEN_TITLE) launch();
});

if (shotName) {
  // A staged scene for screenshots: the real simulation, played forward.
  world = stageShot(shotName);
} else {
  world = createWorld();
}

function announceStatus() {
  if (!statusEl) return;
  const ship = world.ship;
  statusEl.textContent = world.screen === SCREEN_PLAY
    ? `Playing. Data ${world.dataCount} of ${world.sites.length}. Fuel ${Math.round(ship.fuel)}, hull ${Math.round(ship.hull)}.`
    : world.screen === SCREEN_WIN
      ? 'Survey complete. You won.'
      : world.screen === SCREEN_LOSE
        ? `Expedition lost. ${world.loseReason}`
        : 'Starlight Harvest. Press Enter to launch.';
}

function frame(time) {
  requestAnimationFrame(frame);
  if (!lastTime) lastTime = time;
  const dt = Math.min(0.1, (time - lastTime) / 1000);
  lastTime = time;

  const camera = cameraFor(world, world.time);
  updateMouseWorld(camera);

  if (input.mutePressed) {
    audio.muted = !audio.muted;
    if (audio.muted) setThrustHum(audio, false);
  }
  if (input.pausePressed && world.screen === SCREEN_PLAY) paused = !paused;
  if (input.restartPressed && (world.screen === SCREEN_WIN || world.screen === SCREEN_LOSE)) restart();
  if (input.anyKey) ensureAudio(audio);

  if (!paused && world.screen === SCREEN_PLAY && !shotName) {
    accumulator += dt;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      const event = stepWorld(world, STEP, input, null);
      if (event === 'scanned') chime(audio);
      if (event === 'lose') { alarm(audio); setThrustHum(audio, false); }
      if (event === 'win') { chime(audio); setThrustHum(audio, false); }
      lastEvent = event;
    }
  }
  // A staged scene is frozen at its moment: the frame is the screenshot.
  if (!shotName) {
    setThrustHum(audio, world.screen === SCREEN_PLAY && world.ship.thrusting && !paused);
  }
  if (world.flare.warn && !world._flareAlarmed) {
    world._flareAlarmed = true;
    alarm(audio);
  }
  if (!world.flare.warn) world._flareAlarmed = false;

  draw(ctx, world, camera, paused);
  announceStatus();
  clearPresses(input);
}

requestAnimationFrame(frame);
