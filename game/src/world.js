// Starlight Harvest — world.js
// One job: build the Vela Reach and hold everything in it — the ship, the
// sites, the asteroids, the caches, the log — and the rules that move it.

import {
  ASTEROID_COUNT, CACHES, HAVEN, MISSION, SHIP, SITES, STAR,
  STARFIELD_COUNT, WORMHOLE_A, WORMHOLE_B, WORLD,
} from './config.js';
import { mulberry32, range } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_WIN = 'win';
export const SCREEN_LOSE = 'lose';

export const SEED = 20261204;

/** Build a fresh world. Deterministic: the same seed, the same system. */
export function createWorld(seed = SEED) {
  const rng = mulberry32(seed);
  const stars = [];
  for (let i = 0; i < STARFIELD_COUNT; i += 1) {
    stars.push({
      x: rng() * WORLD.width,
      y: rng() * WORLD.height,
      r: range(rng, 0.5, 2.1),
      depth: range(rng, 0.25, 1),
      twinkle: range(rng, 0, Math.PI * 2),
    });
  }
  // Asteroids drift in a belt ring around Solara, plus a few strays.
  const asteroids = [];
  for (let i = 0; i < ASTEROID_COUNT; i += 1) {
    const angle = rng() * Math.PI * 2;
    const ring = 950 + rng() * 420;
    const x = STAR.x + Math.cos(angle) * ring;
    const y = STAR.y + Math.sin(angle) * ring * 0.82;
    asteroids.push({
      x, y,
      radius: range(rng, 12, 30),
      vx: range(rng, -9, 9),
      vy: range(rng, -9, 9),
      rot: rng() * Math.PI * 2,
      spin: range(rng, -0.4, 0.4),
      crags: [0.8, 1.15, 0.9, 1.2, 0.85, 1.1].map((m) => m * (0.9 + rng() * 0.2)),
    });
  }
  return {
    seed,
    time: 0,
    screen: SCREEN_TITLE,
    ship: {
      x: HAVEN.x, y: HAVEN.y + HAVEN.radius + 46,
      vx: 0, vy: 0, angle: -Math.PI / 2,
      fuel: SHIP.fuelMax, hull: SHIP.hullMax,
      docked: true, thrusting: false,
      invuln: 0, wormholeCooldown: 0,
    },
    credits: 0,
    dataCount: 0,
    sites: SITES.map((s) => ({ ...s, scanned: false, scanProgress: 0 })),
    caches: CACHES.map((c) => ({ ...c, taken: false })),
    asteroids,
    stars,
    flare: { nextAt: MISSION.flareFirstAt, warn: false, active: false, t: 0 },
    log: [
      { time: 0, text: 'Expedition launched. Survey all 7 sites, then dock at Haven Ring.' },
      { time: 0, text: 'Thrust: WASD / arrows. Scan: hold E near a site. Dock: F at Haven Ring.' },
    ],
    waypoint: null,
    message: null, // { text, until } banner shown centre-screen
    loseReason: '',
    scanTarget: null,
    stats: { scans: 0, caches: 0, bumps: 0, wormholes: 0 },
  };
}

/** Add a line to the discovery log (newest last, capped). */
export function addLog(world, text) {
  world.log.push({ time: world.time, text });
  if (world.log.length > 40) world.log.splice(0, world.log.length - 40);
}

/** Centre-screen banner for a few seconds. */
export function banner(world, text, seconds = 3.5) {
  world.message = { text, until: world.time + seconds };
}

/** Distance between two points. */
export function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

/** The nearest unscanned site to a point, or null when all are scanned. */
export function nearestUnscannedSite(world, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const site of world.sites) {
    if (site.scanned) continue;
    const d = dist(x, y, site.x, site.y);
    if (d < bestD) { bestD = d; best = site; }
  }
  return best;
}

/** Is the ship sheltered from a flare (close to a world or the station)? */
export function isSheltered(world) {
  const { x, y } = world.ship;
  if (dist(x, y, HAVEN.x, HAVEN.y) < HAVEN.radius + MISSION.shelterRange) return true;
  for (const site of world.sites) {
    if (dist(x, y, site.x, site.y) < site.radius + MISSION.shelterRange) return true;
  }
  return false;
}

/** Apply a site's discovery effect when its scan completes. */
export function applyDiscovery(world, site) {
  const ship = world.ship;
  switch (site.effect) {
    case 'hull':
      ship.hull = Math.min(SHIP.hullMax, ship.hull + 20);
      break;
    case 'fuel':
      ship.fuel = Math.min(SHIP.fuelMax, ship.fuel + MISSION.cacheFuel);
      break;
    case 'salvage':
      world.credits += MISSION.salvageCredit;
      break;
    case 'artifact':
      world.credits += MISSION.artifactCredit;
      break;
    case 'ping-cache':
      world.caches.forEach((c) => { c.pinged = true; });
      break;
    case 'ping-wormhole':
      world.wormholePinged = true;
      break;
    case 'flare-warning':
      world.flare.nextAt = Math.min(world.flare.nextAt, world.time + 20);
      break;
    default:
      break;
  }
  world.credits += MISSION.scanCredit;
  world.dataCount += 1;
  world.stats.scans += 1;
  addLog(world, `${site.name} surveyed — ${site.resource} secured. ${site.discovery}`);
  if (world.dataCount === world.sites.length) {
    banner(world, 'SURVEY COMPLETE — return to Haven Ring and dock (F) to win!', 5);
    addLog(world, 'All 7 sites surveyed. Bring the Kestrel home to Haven Ring.');
  }
}

/** Keep the ship inside the charted system. */
export function clampToWorld(ship) {
  const m = 30;
  if (ship.x < m) { ship.x = m; ship.vx = Math.abs(ship.vx) * 0.4; }
  if (ship.x > WORLD.width - m) { ship.x = WORLD.width - m; ship.vx = -Math.abs(ship.vx) * 0.4; }
  if (ship.y < m) { ship.y = m; ship.vy = Math.abs(ship.vy) * 0.4; }
  if (ship.y > WORLD.height - m) { ship.y = WORLD.height - m; ship.vy = -Math.abs(ship.vy) * 0.4; }
}
