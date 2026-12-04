// Starlight Harvest — physics.js
// One job: move the ship. Thrust, drift, docking, wormholes, fuel caches,
// asteroid bumps, solar flares and the mission clock — and when the run ends.

import { HAVEN, MISSION, SHIP, STAR, WORMHOLE_A, WORMHOLE_B } from './config.js';
import { addLog, applyDiscovery, banner, clampToWorld, dist, isSheltered } from './world.js';
import { scanHeld, thrustFromKeys } from './input.js';

/** The site the ship can scan right now, or null. */
export function scannableSite(world) {
  const { x, y } = world.ship;
  for (const site of world.sites) {
    if (site.scanned) continue;
    if (dist(x, y, site.x, site.y) < site.radius + SHIP.scanRangeExtra) return site;
  }
  return null;
}

/** Is the ship close enough to Haven Ring to dock? */
export function nearHaven(world) {
  return dist(world.ship.x, world.ship.y, HAVEN.x, HAVEN.y) < HAVEN.radius + SHIP.dockRange;
}

/**
 * One fixed step of the simulation. `input` may be null (autopilot drives
 * instead) — the screenshot scenes use that. Returns an event string or ''.
 */
export function stepWorld(world, dt, input, autopilot) {
  const ship = world.ship;
  world.time += dt;

  // --- mission clock ---
  const timeLeft = MISSION.timeLimit - world.time;
  if (timeLeft <= 0 && world.screen === 'play') {
    world.screen = 'lose';
    world.loseReason = 'The mission clock ran out with the survey unfinished.';
    return 'lose';
  }

  // --- solar flares ---
  const flare = world.flare;
  if (!flare.active && !flare.warn && world.time >= flare.nextAt - MISSION.flareWarnSeconds) {
    flare.warn = true;
    banner(world, 'SOLAR FLARE INCOMING — shelter near a world!', MISSION.flareWarnSeconds);
    addLog(world, 'Flare warning: Solara is about to erupt. Shelter near a world.');
  }
  if (flare.warn && world.time >= flare.nextAt) {
    flare.warn = false;
    flare.active = true;
    flare.t = MISSION.flareSeconds;
  }
  if (flare.active) {
    flare.t -= dt;
    if (!isSheltered(world)) {
      ship.hull -= MISSION.flareDamagePerSecond * dt;
      if (ship.hull <= 0) {
        ship.hull = 0;
        world.screen = 'lose';
        world.loseReason = 'The Kestrel burned in open space during a solar flare.';
        return 'lose';
      }
    }
    if (flare.t <= 0) {
      flare.active = false;
      flare.nextAt = world.time + MISSION.flareEvery;
      addLog(world, 'Flare passed. Hull held — for now.');
    }
  }

  // --- steering: keys, waypoint autopilot, or a staged autopilot ---
  let tx = 0;
  let ty = 0;
  let scanning = false;
  if (autopilot) {
    const out = autopilot(world, dt);
    tx = out.tx; ty = out.ty; scanning = out.scan;
  } else if (input) {
    const t = thrustFromKeys(input);
    tx = t.x; ty = t.y;
    scanning = scanHeld(input);
    if (input.mouse.clicked && world.screen === 'play') {
      world.waypoint = { x: input.mouse.worldX, y: input.mouse.worldY };
    }
    // Click-to-fly: gentle thrust toward the waypoint when no keys are held.
    if ((tx === 0 && ty === 0) && world.waypoint) {
      const d = dist(ship.x, ship.y, world.waypoint.x, world.waypoint.y);
      const speed = Math.hypot(ship.vx, ship.vy);
      if (d < 30 || (d < 140 && speed < 40)) {
        world.waypoint = null;
      } else {
        tx = (world.waypoint.x - ship.x) / d;
        ty = (world.waypoint.y - ship.y) / d;
        // Ease off as we arrive so the ship settles on the point.
        const want = Math.min(1, d / 220);
        tx *= want; ty *= want;
      }
    }
  }

  // --- thrust & drift ---
  ship.thrusting = false;
  if (!ship.docked && (tx !== 0 || ty !== 0) && ship.fuel > 0) {
    const mag = Math.min(1, Math.hypot(tx, ty));
    ship.vx += tx * SHIP.accel * dt;
    ship.vy += ty * SHIP.accel * dt;
    ship.fuel = Math.max(0, ship.fuel - SHIP.fuelBurn * mag * dt);
    ship.thrusting = true;
    if (mag > 0.05) ship.angle = Math.atan2(ty, tx);
  }
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  const dragF = Math.max(0, 1 - SHIP.drag * dt);
  ship.vx *= dragF;
  ship.vy *= dragF;
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  clampToWorld(ship);
  if (ship.invuln > 0) ship.invuln -= dt;
  if (ship.wormholeCooldown > 0) ship.wormholeCooldown -= dt;

  // --- star heat: flying too close to Solara cooks the hull ---
  if (dist(ship.x, ship.y, STAR.x, STAR.y) < STAR.radius + 60) {
    ship.hull -= 6 * dt;
    if (ship.hull <= 0) {
      ship.hull = 0;
      world.screen = 'lose';
      world.loseReason = 'The Kestrel flew into Solara and burned.';
      return 'lose';
    }
  }

  // --- asteroids: drift, spin, bump ---
  for (const a of world.asteroids) {
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.rot += a.spin * dt;
    const dx = a.x - STAR.x;
    const dy = a.y - STAR.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d < 950 || d > 1420) { // keep the belt a belt
      a.vx -= (dx / d) * 6 * dt * Math.sign(d - 1185 || 1);
      a.vy -= (dy / d) * 6 * dt * Math.sign(d - 1185 || 1);
    }
    if (!ship.docked && ship.invuln <= 0 && dist(ship.x, ship.y, a.x, a.y) < a.radius + SHIP.radius) {
      ship.hull -= MISSION.asteroidDamage;
      ship.invuln = MISSION.asteroidInvulnSeconds;
      world.stats.bumps += 1;
      const nx = (ship.x - a.x) / (dist(ship.x, ship.y, a.x, a.y) || 1);
      const ny = (ship.y - a.y) / (dist(ship.x, ship.y, a.x, a.y) || 1);
      ship.vx = nx * 220;
      ship.vy = ny * 220;
      addLog(world, `Asteroid strike! Hull ${Math.max(0, Math.round(ship.hull))}.`);
      if (ship.hull <= 0) {
        ship.hull = 0;
        world.screen = 'lose';
        world.loseReason = 'The Kestrel broke apart in the asteroid belt.';
        return 'lose';
      }
    }
  }

  // --- fuel caches ---
  for (const cache of world.caches) {
    if (cache.taken) continue;
    if (dist(ship.x, ship.y, cache.x, cache.y) < cache.radius + SHIP.radius + 8) {
      cache.taken = true;
      ship.fuel = Math.min(SHIP.fuelMax, ship.fuel + MISSION.cacheFuel);
      world.stats.caches += 1;
      addLog(world, `Fuel cache recovered: +${MISSION.cacheFuel} fuel.`);
      banner(world, `FUEL CACHE +${MISSION.cacheFuel}`, 2.5);
    }
  }

  // --- wormholes ---
  if (ship.wormholeCooldown <= 0) {
    const inA = dist(ship.x, ship.y, WORMHOLE_A.x, WORMHOLE_A.y) < WORMHOLE_A.radius;
    const inB = dist(ship.x, ship.y, WORMHOLE_B.x, WORMHOLE_B.y) < WORMHOLE_B.radius;
    if (inA || inB) {
      const exit = inA ? WORMHOLE_B : WORMHOLE_A;
      ship.x = exit.x;
      ship.y = exit.y;
      ship.vx *= 0.4;
      ship.vy *= 0.4;
      ship.wormholeCooldown = 4;
      world.stats.wormholes += 1;
      addLog(world, 'Wormhole transit complete. The Maw spits the Kestrel out across the Reach.');
      banner(world, 'WORMHOLE TRANSIT', 2.5);
    }
  }

  // --- scanning ---
  const target = scannableSite(world);
  world.scanTarget = target;
  if (target && scanning && !ship.docked) {
    target.scanProgress += dt / SHIP.scanSeconds;
    if (target.scanProgress >= 1) {
      target.scanned = true;
      target.scanProgress = 0;
      applyDiscovery(world, target);
      banner(world, `${target.name.toUpperCase()} SURVEYED — ${target.resource.toUpperCase()}`, 3);
      return 'scanned';
    }
  } else if (target) {
    target.scanProgress = Math.max(0, target.scanProgress - dt * 0.6);
  }

  // --- docking (F) / undocking ---
  if (input && input.dockPressed) {
    if (ship.docked) {
      ship.docked = false;
      ship.y = HAVEN.y + HAVEN.radius + 46;
      addLog(world, 'Undocked from Haven Ring. The Reach is waiting.');
    } else if (nearHaven(world)) {
      ship.docked = true;
      ship.vx = 0;
      ship.vy = 0;
      ship.fuel = SHIP.fuelMax;
      ship.hull = SHIP.hullMax;
      addLog(world, 'Docked at Haven Ring. Fuel and hull restored.');
      if (world.dataCount === world.sites.length) {
        world.screen = 'win';
        return 'win';
      }
    }
  }
  if (ship.docked) {
    ship.fuel = Math.min(SHIP.fuelMax, ship.fuel + 20 * dt);
    ship.hull = Math.min(SHIP.hullMax, ship.hull + 8 * dt);
  }

  // --- stranded: out of fuel, adrift, nowhere to dock ---
  if (ship.fuel <= 0 && !ship.docked) {
    const spd = Math.hypot(ship.vx, ship.vy);
    if (spd < 6) {
      world.screen = 'lose';
      world.loseReason = 'Out of fuel, adrift in the dark between worlds.';
      return 'lose';
    }
  }
  return '';
}
