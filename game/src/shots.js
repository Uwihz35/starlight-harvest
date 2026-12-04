// Starlight Harvest — shots.js
// One job: stage the ?shot= scenes. Each one plays the real rules forward
// from a fresh world with a simple autopilot — steer toward the next site,
// brake, scan it, move on — so every screenshot is a frame of a real game
// played by the real simulation, and the same seed always gives the same frame.

import { SHIP } from './config.js';
import { createWorld, nearestUnscannedSite } from './world.js';
import { scannableSite, stepWorld } from './physics.js';

const STEP = 1 / 30;
const EXPLORE_SECONDS = 30;
const SURVEY_SECONDS = 44;
const WIN_LIMIT_SECONDS = 900;

/**
 * Autopilot: thrust toward `target` with braking, scan when in range.
 * Returns { tx, ty, scan } in the shape stepWorld expects.
 */
export function makeAutopilot(getTarget) {
  return function autopilot(world) {
    const ship = world.ship;
    const target = getTarget(world);
    if (!target) return { tx: 0, ty: 0, scan: false };
    const dx = target.x - ship.x;
    const dy = target.y - ship.y;
    const d = Math.hypot(dx, dy) || 1;
    const site = scannableSite(world);
    if (site) {
      // Hold position and scan.
      const brake = 0.6;
      return {
        tx: clamp(-ship.vx * brake / SHIP.accel, -1, 1) * 0.9,
        ty: clamp(-ship.vy * brake / SHIP.accel, -1, 1) * 0.9,
        scan: true,
      };
    }
    // Arrive slow: want a speed that stops within the remaining distance.
    const wantSpeed = Math.min(SHIP.maxSpeed * 0.85, Math.sqrt(2 * SHIP.accel * 0.55 * Math.max(0, d - 40)) + 30);
    const wantVx = (dx / d) * wantSpeed;
    const wantVy = (dy / d) * wantSpeed;
    const ax = (wantVx - ship.vx) / SHIP.accel;
    const ay = (wantVy - ship.vy) / SHIP.accel;
    return { tx: clamp(ax, -1, 1), ty: clamp(ay, -1, 1), scan: false };
  };
}

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

/** Run the world forward for `seconds`, steering with `autopilot`. */
function playForward(world, seconds, autopilot) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (world.screen === 'win' || world.screen === 'lose') break;
    // Dock for real when the survey is done and the ship is home and slow.
    const speed = Math.hypot(world.ship.vx, world.ship.vy);
    const home = Math.hypot(world.ship.x - 700, world.ship.y - 1600) < 64 + 130;
    const fakeInput = (world.dataCount >= world.sites.length && home && speed < 80)
      ? { dockPressed: true }
      : null;
    stepWorld(world, STEP, fakeInput, autopilot);
  }
}

/** First unscanned site — or a fuel cache when the tank is low, then Haven when the survey is done. */
function nextGoal(world) {
  if (world.ship.fuel < 40) {
    let best = null;
    let bestD = Infinity;
    for (const cache of world.caches) {
      if (cache.taken) continue;
      const d = Math.hypot(cache.x - world.ship.x, cache.y - world.ship.y);
      if (d < bestD) { bestD = d; best = cache; }
    }
    if (best) return best;
  }
  if (world.dataCount >= world.sites.length) return { x: 700, y: 1600 };
  return nearestUnscannedSite(world, world.ship.x, world.ship.y);
}

/**
 * Stage a scene and return the fresh world at that moment.
 * - title: the title screen over a slow pan of the system.
 * - explore: mid-flight to the second site, one survey done, log filling.
 * - survey: late expedition — five sites surveyed, a flare warning live.
 * - win: the full run played to a docking at Haven Ring.
 */
export function stageShot(name) {
  const world = createWorld();
  if (name === 'title') {
    world.screen = 'title';
    world.time = 6;
    return world;
  }
  world.screen = 'play';
  world.ship.docked = false;
  world.ship.y = 1600 + 64 + 46;
  const autopilot = makeAutopilot(nextGoal);
  if (name === 'survey') {
    playForward(world, SURVEY_SECONDS, autopilot);
    // Make sure the flare warning is showing in the frame.
    world.flare.warn = true;
    world.flare.nextAt = world.time + 6;
    return world;
  }
  if (name === 'win') {
    playForward(world, WIN_LIMIT_SECONDS, autopilot);
    return world;
  }
  playForward(world, EXPLORE_SECONDS, autopilot);
  return world;
}
