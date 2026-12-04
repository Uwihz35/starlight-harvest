// Starlight Harvest — render.js
// One job: draw everything — the star system, the ship, and the whole HUD
// (resources, objectives, discovery log, minimap) — on one canvas, so every
// screenshot shows the game at its most complete and readable.

import { CACHES, COLORS, HAVEN, MISSION, SHIP, STAR, WORMHOLE_A, WORMHOLE_B, WORLD } from './config.js';
import { dist } from './world.js';

export const VIEW = { width: 1280, height: 720 };

/** Camera: follows the ship, clamped so the view never leaves the chart. */
export function cameraFor(world, time) {
  if (world.screen === 'title') {
    const cx = WORLD.width / 2 + Math.cos(time * 0.05) * 500;
    const cy = WORLD.height / 2 + Math.sin(time * 0.04) * 300;
    return { x: cx - VIEW.width / 2, y: cy - VIEW.height / 2 };
  }
  const s = world.ship;
  return {
    x: clamp(s.x - VIEW.width / 2, 0, WORLD.width - VIEW.width),
    y: clamp(s.y - VIEW.height / 2, 0, WORLD.height - VIEW.height),
  };
}

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

function fmtTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function bar(ctx, x, y, w, h, frac, fill, label, text) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x + 1, y + 1, Math.max(0, (w - 2) * clamp(frac, 0, 1)), h - 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px ui-monospace, Menlo, monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 6, y + h / 2 + 0.5);
  ctx.textAlign = 'right';
  ctx.fillText(text, x + w - 6, y + h / 2 + 0.5);
}

/** Draw the whole frame. */
export function draw(ctx, world, camera, paused) {
  const { width: W, height: H } = VIEW;
  // Deep-space backdrop.
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, COLORS.spaceTop);
  bg.addColorStop(1, COLORS.spaceBottom);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Parallax starfield.
  for (const star of world.stars) {
    const sx = star.x - camera.x * star.depth;
    const sy = star.y - camera.y * star.depth;
    if (sx < -4 || sx > W + 4 || sy < -4 || sy > H + 4) continue;
    const tw = 0.55 + 0.45 * Math.sin(world.time * 2 + star.twinkle);
    ctx.globalAlpha = tw;
    ctx.fillStyle = '#cfe8ff';
    ctx.beginPath();
    ctx.arc(sx, sy, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Nebula washes, fixed to the world.
  drawNebula(ctx, camera, 900, 700, 420, 'rgba(80, 40, 140, 0.20)');
  drawNebula(ctx, camera, 3600, 2400, 460, 'rgba(20, 90, 110, 0.18)');
  drawNebula(ctx, camera, 2300, 1600, 600, 'rgba(180, 90, 20, 0.10)');

  drawStar(ctx, camera, world);
  drawHaven(ctx, camera);
  drawWormhole(ctx, camera, WORMHOLE_A, world);
  drawWormhole(ctx, camera, WORMHOLE_B, world);
  for (const site of world.sites) drawSite(ctx, camera, world, site);
  for (const cache of world.caches) drawCache(ctx, camera, cache, world);
  for (const a of world.asteroids) drawAsteroid(ctx, camera, a);
  drawShip(ctx, camera, world);
  drawWaypoint(ctx, camera, world);

  if (world.screen === 'play' || world.screen === 'win' || world.screen === 'lose') {
    drawHud(ctx, world, paused);
  }
  if (world.screen === 'title') drawTitle(ctx, world);
  if (world.screen === 'win') drawEnd(ctx, world, true);
  if (world.screen === 'lose') drawEnd(ctx, world, false);
  if (paused && world.screen === 'play') drawPaused(ctx);
}

function drawNebula(ctx, camera, x, y, r, color) {
  const sx = x - camera.x;
  const sy = y - camera.y;
  if (sx < -r || sx > VIEW.width + r || sy < -r || sy > VIEW.height + r) return;
  const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(sx, sy, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawStar(ctx, camera, world) {
  const sx = STAR.x - camera.x;
  const sy = STAR.y - camera.y;
  const pulse = 1 + 0.03 * Math.sin(world.time * 1.5);
  const g = ctx.createRadialGradient(sx, sy, STAR.radius * 0.3, sx, sy, STAR.radius * 2.4 * pulse);
  g.addColorStop(0, 'rgba(255, 236, 170, 0.95)');
  g.addColorStop(0.35, 'rgba(255, 170, 60, 0.55)');
  g.addColorStop(1, 'rgba(255, 120, 20, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(sx, sy, STAR.radius * 2.4 * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd97a';
  ctx.beginPath();
  ctx.arc(sx, sy, STAR.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(sx, sy, STAR.radius * 0.72, 0, Math.PI * 2);
  ctx.fill();
  label(ctx, sx, sy - STAR.radius - 16, 'SOLARA  ·  keep clear — hot', '#ffd97a');
}

function drawHaven(ctx, camera) {
  const sx = HAVEN.x - camera.x;
  const sy = HAVEN.y - camera.y;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.strokeStyle = '#7fe7d2';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(0, 0, HAVEN.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(127,231,210,0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, HAVEN.radius - 12, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#0e2a33';
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd166';
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * HAVEN.radius, Math.sin(a) * HAVEN.radius, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  label(ctx, sx, sy - HAVEN.radius - 16, 'HAVEN RING  ·  dock (F) to refuel & repair', '#7fe7d2');
}

function drawWormhole(ctx, camera, hole, world) {
  const sx = hole.x - camera.x;
  const sy = hole.y - camera.y;
  const spin = world.time * 1.2;
  ctx.save();
  ctx.translate(sx, sy);
  for (let i = 0; i < 3; i += 1) {
    ctx.strokeStyle = i === 0 ? '#e8b4ff' : i === 1 ? '#9b59b6' : '#5a189a';
    ctx.lineWidth = 5 - i;
    ctx.beginPath();
    for (let a = 0; a < Math.PI * 4; a += 0.25) {
      const r = hole.radius * (1 - a / (Math.PI * 5));
      const px = Math.cos(a + spin + i) * r;
      const py = Math.sin(a + spin + i) * r;
      if (a === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  ctx.restore();
  if (world.wormholePinged) label(ctx, sx, sy - hole.radius - 14, 'THE MAW  ·  wormhole — a shortcut across the Reach', '#e8b4ff');
  else label(ctx, sx, sy - hole.radius - 14, '???  ·  something bends the starlight here', '#b9a7d6');
}

function drawSite(ctx, camera, world, site) {
  const sx = site.x - camera.x;
  const sy = site.y - camera.y;
  const r = site.radius;
  ctx.save();
  ctx.translate(sx, sy);
  // Atmosphere glow.
  const glow = ctx.createRadialGradient(0, 0, r * 0.8, 0, 0, r * 1.35);
  glow.addColorStop(0, site.color + '44');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.35, 0, Math.PI * 2);
  ctx.fill();
  // Body.
  ctx.fillStyle = site.color;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = site.dark;
  if (site.kind === 'planet') {
    // Craters / seas / dunes: deterministic blobs.
    const blobs = site.id === 'thalassa'
      ? [[-r * 0.4, -r * 0.2, r * 0.5], [r * 0.35, r * 0.3, r * 0.42], [r * 0.1, -r * 0.55, r * 0.3]]
      : [[-r * 0.35, -r * 0.25, r * 0.28], [r * 0.3, r * 0.15, r * 0.34], [0, r * 0.45, r * 0.22], [r * 0.45, -r * 0.4, r * 0.2]];
    for (const [bx, by, br] of blobs) {
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    }
    if (site.id === 'pyrrhos') {
      ctx.strokeStyle = site.accent;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-r * 0.6, r * 0.1);
      ctx.quadraticCurveTo(0, -r * 0.2, r * 0.6, r * 0.3);
      ctx.stroke();
    }
    if (site.id === 'borealis') {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.arc(0, -r * 0.82, r * 0.5, 0, Math.PI);
      ctx.fill();
      ctx.strokeStyle = site.accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.08, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
    if (site.id === 'karst') {
      ctx.fillStyle = 'rgba(245, 214, 123, 0.7)';
      for (let i = 0; i < 5; i += 1) {
        ctx.fillRect(-r * 0.5 + i * r * 0.22, -r * 0.1 + (i % 2) * 6, 8, 8);
      }
    }
  }
  if (site.id === 'vesper') {
    // Storm bands + ring.
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    for (let i = -2; i <= 2; i += 1) {
      ctx.fillRect(-r, i * r * 0.32, r * 2, r * 0.13);
    }
    ctx.strokeStyle = site.accent;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.45, r * 0.32, -0.25, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ff8fa3';
    ctx.beginPath();
    ctx.arc(r * 0.35, r * 0.25, r * 0.16, 0, Math.PI * 2);
    ctx.fill();
  }
  if (site.kind === 'belt') {
    ctx.fillStyle = site.accent;
    for (let i = 0; i < 9; i += 1) {
      const a = (i / 9) * Math.PI * 2 + world.time * 0.05;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (site.kind === 'derelict') {
    ctx.fillStyle = '#2b2d42';
    ctx.fillRect(-r * 0.9, -10, r * 1.8, 20);
    ctx.fillStyle = site.accent;
    for (let i = 0; i < 6; i += 1) ctx.fillRect(-r * 0.7 + i * 16, -4, 8, 8);
  }
  // Scan ring: progress + range hint.
  ctx.strokeStyle = site.scanned ? 'rgba(127,231,210,0.9)' : 'rgba(255,255,255,0.35)';
  ctx.lineWidth = site.scanned ? 3 : 1.5;
  ctx.setLineDash(site.scanned ? [] : [6, 6]);
  ctx.beginPath();
  ctx.arc(0, 0, r + SHIP.scanRangeExtra * 0.55, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  if (site.scanProgress > 0 && !site.scanned) {
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, r + 12, -Math.PI / 2, -Math.PI / 2 + site.scanProgress * Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
  const status = site.scanned ? '✓ SURVEYED' : `${site.resource} — hold E in range to scan`;
  label(ctx, sx, sy - r - 30, `${site.name.toUpperCase()}  ·  ${status}`, site.scanned ? '#7fe7d2' : '#ffffff');
}

function drawCache(ctx, camera, cache, world) {
  if (cache.taken) return;
  const sx = cache.x - camera.x;
  const sy = cache.y - camera.y;
  const pulse = 1 + 0.15 * Math.sin(world.time * 3);
  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(-9, -13, 18, 26);
  ctx.fillStyle = '#0b1030';
  ctx.font = 'bold 13px ui-monospace, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('F', 0, 1);
  ctx.strokeStyle = 'rgba(255,209,102,0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  if (cache.pinged) label(ctx, sx, sy - 34, 'FUEL CACHE  ·  fly through to refuel +30', '#ffd166');
}

function drawAsteroid(ctx, camera, a) {
  const sx = a.x - camera.x;
  const sy = a.y - camera.y;
  if (sx < -40 || sx > VIEW.width + 40 || sy < -40 || sy > VIEW.height + 40) return;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(a.rot);
  ctx.fillStyle = '#6c757d';
  ctx.beginPath();
  for (let i = 0; i < a.crags.length; i += 1) {
    const ang = (i / a.crags.length) * Math.PI * 2;
    const rr = a.radius * a.crags[i];
    if (i === 0) ctx.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
    else ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#495057';
  ctx.beginPath();
  ctx.arc(-a.radius * 0.25, -a.radius * 0.2, a.radius * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawShip(ctx, camera, world) {
  const ship = world.ship;
  const sx = ship.x - camera.x;
  const sy = ship.y - camera.y;
  ctx.save();
  ctx.translate(sx, sy);
  if (ship.invuln > 0 && Math.floor(world.time * 12) % 2 === 0) ctx.globalAlpha = 0.35;
  ctx.rotate(ship.angle + Math.PI / 2);
  // Thrust flame.
  if (ship.thrusting) {
    const flick = 14 + Math.random() * 10;
    ctx.fillStyle = '#ff9f1c';
    ctx.beginPath();
    ctx.moveTo(-7, 12);
    ctx.lineTo(0, 12 + flick + 12);
    ctx.lineTo(7, 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffe66d';
    ctx.beginPath();
    ctx.moveTo(-4, 12);
    ctx.lineTo(0, 12 + flick);
    ctx.lineTo(4, 12);
    ctx.closePath();
    ctx.fill();
  }
  // Hull: a dart the player can read at a glance.
  ctx.fillStyle = '#e8f1f2';
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(11, 12);
  ctx.lineTo(0, 6);
  ctx.lineTo(-11, 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2ec4b6';
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(6, 8);
  ctx.lineTo(-6, 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#0b1030';
  ctx.beginPath();
  ctx.arc(0, -6, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.globalAlpha = 1;
  label(ctx, sx, sy + 30, 'KESTREL', '#dff6ef');
}

function drawWaypoint(ctx, camera, world) {
  if (!world.waypoint) return;
  const sx = world.waypoint.x - camera.x;
  const sy = world.waypoint.y - camera.y;
  ctx.strokeStyle = 'rgba(127,231,210,0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(sx, sy, 10, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(sx - 16, sy);
  ctx.lineTo(sx - 6, sy);
  ctx.moveTo(sx + 6, sy);
  ctx.lineTo(sx + 16, sy);
  ctx.moveTo(sx, sy - 16);
  ctx.lineTo(sx, sy - 6);
  ctx.moveTo(sx, sy + 6);
  ctx.lineTo(sx, sy + 16);
  ctx.stroke();
}

/** Small floating name tag under a world object. Skipped off-screen. */
function label(ctx, x, y, text, color) {
  ctx.font = 'bold 12px ui-monospace, Menlo, monospace';
  const w = ctx.measureText(text).width + 12;
  if (x + w / 2 < 0 || x - w / 2 > VIEW.width || y < -20 || y > VIEW.height + 20) return;
  ctx.fillStyle = 'rgba(4, 8, 18, 0.66)';
  ctx.fillRect(x - w / 2, y - 9, w, 18);
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 0.5);
}

// ---- HUD ----

function drawHud(ctx, world, paused) {
  const ship = world.ship;
  const timeLeft = MISSION.timeLimit - world.time;
  // Top bar.
  ctx.fillStyle = COLORS.hudPanel;
  ctx.fillRect(0, 0, VIEW.width, 52);
  ctx.strokeStyle = COLORS.hudBorder;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 52.5);
  ctx.lineTo(VIEW.width, 52.5);
  ctx.stroke();
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 15px ui-monospace, Menlo, monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('STARLIGHT HARVEST', 14, 17);
  ctx.font = '12px ui-monospace, Menlo, monospace';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('survey ship KESTREL · Vela Reach', 14, 36);

  bar(ctx, 300, 10, 170, 16, ship.fuel / SHIP.fuelMax,
    ship.fuel < 25 ? COLORS.hudBad : '#2ec4b6', 'FUEL', `${Math.round(ship.fuel)}`);
  bar(ctx, 300, 30, 170, 16, ship.hull / SHIP.hullMax,
    ship.hull < 30 ? COLORS.hudBad : '#7fe7d2', 'HULL', `${Math.round(ship.hull)}`);
  bar(ctx, 490, 10, 170, 16, world.dataCount / world.sites.length, '#ffd166',
    'DATA', `${world.dataCount}/${world.sites.length}`);
  bar(ctx, 490, 30, 170, 16, 1, '#9b59b6', 'CREDITS', `${world.credits}`);
  ctx.fillStyle = timeLeft < 90 ? COLORS.hudBad : COLORS.hudText;
  ctx.font = 'bold 20px ui-monospace, Menlo, monospace';
  ctx.textAlign = 'right';
  ctx.fillText(`⏱ ${fmtTime(timeLeft)}`, VIEW.width - 16, 26);
  ctx.textAlign = 'left';

  drawObjectives(ctx, world);
  drawLog(ctx, world);
  drawMinimap(ctx, world);
  drawHints(ctx, world);

  if (world.screen !== 'play') return;

  // Flare banner.
  if (world.flare.warn || world.flare.active) {
    const text = world.flare.active ? '☀ SOLAR FLARE — SHELTER NEAR A WORLD!' : '⚠ SOLAR FLARE INCOMING — FIND SHELTER';
    ctx.font = 'bold 17px ui-monospace, Menlo, monospace';
    const w = ctx.measureText(text).width + 28;
    ctx.fillStyle = world.flare.active ? 'rgba(180, 30, 30, 0.85)' : 'rgba(180, 120, 10, 0.85)';
    ctx.fillRect((VIEW.width - w) / 2, 64, w, 30);
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.fillText(text, VIEW.width / 2, 80);
    ctx.textAlign = 'left';
  }

  // Centre banner.
  if (world.message && world.time < world.message.until) {
    ctx.font = 'bold 18px ui-monospace, Menlo, monospace';
    const w = ctx.measureText(world.message.text).width + 30;
    ctx.fillStyle = 'rgba(4, 10, 22, 0.85)';
    ctx.fillRect((VIEW.width - w) / 2, 108, w, 34);
    ctx.strokeStyle = COLORS.hudBorder;
    ctx.strokeRect((VIEW.width - w) / 2 + 0.5, 108.5, w, 34);
    ctx.fillStyle = COLORS.hudGold;
    ctx.textAlign = 'center';
    ctx.fillText(world.message.text, VIEW.width / 2, 126);
    ctx.textAlign = 'left';
  }

  // Scan prompt.
  if (world.scanTarget && world.screen === 'play') {
    const t = world.scanTarget;
    const pct = Math.round(t.scanProgress * 100);
    const text = `HOLD E — SCANNING ${t.name.toUpperCase()} ${pct}%`;
    ctx.font = 'bold 16px ui-monospace, Menlo, monospace';
    const w = ctx.measureText(text).width + 26;
    ctx.fillStyle = 'rgba(4, 10, 22, 0.85)';
    ctx.fillRect((VIEW.width - w) / 2, VIEW.height - 96, w, 32);
    ctx.strokeStyle = '#ffd166';
    ctx.strokeRect((VIEW.width - w) / 2 + 0.5, VIEW.height - 95.5, w, 32);
    ctx.fillStyle = '#ffd166';
    ctx.textAlign = 'center';
    ctx.fillText(text, VIEW.width / 2, VIEW.height - 79);
    ctx.textAlign = 'left';
  }

  // Dock prompt.
  if (world.screen === 'play' && !ship.docked && dist(ship.x, ship.y, HAVEN.x, HAVEN.y) < HAVEN.radius + SHIP.dockRange) {
    const text = world.dataCount === world.sites.length
      ? 'PRESS F TO DOCK — SURVEY COMPLETE!'
      : 'PRESS F TO DOCK AT HAVEN RING';
    ctx.font = 'bold 15px ui-monospace, Menlo, monospace';
    const w = ctx.measureText(text).width + 26;
    ctx.fillStyle = 'rgba(4, 10, 22, 0.85)';
    ctx.fillRect((VIEW.width - w) / 2, VIEW.height - 140, w, 30);
    ctx.fillStyle = '#7fe7d2';
    ctx.textAlign = 'center';
    ctx.fillText(text, VIEW.width / 2, VIEW.height - 124);
    ctx.textAlign = 'left';
  }
  if (ship.docked && world.screen === 'play') {
    ctx.font = 'bold 15px ui-monospace, Menlo, monospace';
    ctx.fillStyle = '#7fe7d2';
    ctx.textAlign = 'center';
    ctx.fillText('DOCKED AT HAVEN RING — refuelled & repaired · press F to launch', VIEW.width / 2, VIEW.height - 124);
    ctx.textAlign = 'left';
  }
}

function drawObjectives(ctx, world) {
  const x = 14;
  const y = 64;
  const w = 264;
  const h = 34 + world.sites.length * 21 + 24;
  panel(ctx, x, y, w, h);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 13px ui-monospace, Menlo, monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('◈ SURVEY OBJECTIVES', x + 12, y + 16);
  world.sites.forEach((site, i) => {
    const yy = y + 34 + i * 21;
    ctx.fillStyle = site.scanned ? '#7fe7d2' : COLORS.hudDim;
    ctx.font = '12px ui-monospace, Menlo, monospace';
    ctx.fillText(`${site.scanned ? '✓' : '○'} ${site.name} — ${site.resource}`, x + 12, yy);
  });
  ctx.fillStyle = world.dataCount === world.sites.length ? '#7fe7d2' : COLORS.hudDim;
  ctx.font = 'bold 12px ui-monospace, Menlo, monospace';
  ctx.fillText(world.dataCount === world.sites.length
    ? '→ Return to Haven Ring & dock (F)'
    : `→ ${world.sites.length - world.dataCount} site${world.sites.length - world.dataCount === 1 ? '' : 's'} left to survey`,
  x + 12, y + h - 14);
}

function drawLog(ctx, world) {
  const w = 330;
  const entries = world.log.slice(-4);
  // Word-wrap each entry to the panel width, at most two lines each.
  const lines = [];
  for (const entry of entries) {
    const wrapped = wrapLogLines(entry.text, 44);
    wrapped.forEach((line, i) => lines.push({ text: line, last: i === wrapped.length - 1 && entry === entries[entries.length - 1] }));
  }
  const shown = lines.slice(-10);
  const h = 34 + shown.length * 19;
  const x = VIEW.width - w - 14;
  const y = 64;
  panel(ctx, x, y, w, h);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 13px ui-monospace, Menlo, monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('▤ DISCOVERY LOG', x + 12, y + 16);
  ctx.font = '12px ui-monospace, Menlo, monospace';
  shown.forEach((line, i) => {
    const yy = y + 34 + i * 19;
    ctx.fillStyle = i >= shown.length - 2 ? COLORS.hudText : COLORS.hudDim;
    ctx.fillText(line.text, x + 12, yy);
  });
}

/** Word-wrap text to at most `maxChars` per line, two lines max. */
function wrapLogLines(text, maxChars) {
  const words = text.split(' ');
  const lines = [''];
  for (const word of words) {
    const cur = lines[lines.length - 1];
    if ((cur + ' ' + word).trim().length > maxChars && cur !== '') {
      if (lines.length >= 2) break;
      lines.push(word);
    } else {
      lines[lines.length - 1] = (cur + ' ' + word).trim();
    }
  }
  if (lines.length === 2) {
    const rest = words.join(' ');
    if (rest.length > lines[0].length + lines[1].length + 1) lines[1] += ' …';
  }
  return lines;
}

function drawMinimap(ctx, world) {
  const w = 220;
  const h = 154;
  const x = VIEW.width - w - 14;
  const y = VIEW.height - h - 14;
  panel(ctx, x, y, w, h);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 12px ui-monospace, Menlo, monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('MAP · VELA REACH', x + 10, y + 13);
  const mx = x + 8;
  const my = y + 24;
  const mw = w - 16;
  const mh = h - 32;
  const sx = (v) => mx + (v / WORLD.width) * mw;
  const sy = (v) => my + (v / WORLD.height) * mh;
  ctx.fillStyle = '#0b1030';
  ctx.fillRect(mx, my, mw, mh);
  ctx.fillStyle = '#ffd97a';
  ctx.beginPath();
  ctx.arc(sx(STAR.x), sy(STAR.y), 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7fe7d2';
  ctx.fillRect(sx(HAVEN.x) - 3, sy(HAVEN.y) - 3, 6, 6);
  for (const site of world.sites) {
    ctx.fillStyle = site.scanned ? '#7fe7d2' : site.color;
    ctx.beginPath();
    ctx.arc(sx(site.x), sy(site.y), site.scanned ? 3 : 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const cache of world.caches) {
    if (cache.taken) continue;
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(sx(cache.x) - 2, sy(cache.y) - 2, 4, 4);
  }
  // Viewport rectangle + ship.
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1;
  ctx.strokeRect(sx(Math.max(0, Math.min(WORLD.width - VIEW.width, world.ship.x - VIEW.width / 2))),
    sy(Math.max(0, Math.min(WORLD.height - VIEW.height, world.ship.y - VIEW.height / 2))),
    (VIEW.width / WORLD.width) * mw, (VIEW.height / WORLD.height) * mh);
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(sx(world.ship.x), sy(world.ship.y), 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.beginPath();
  ctx.arc(sx(world.ship.x), sy(world.ship.y), 6, 0, Math.PI * 2);
  ctx.stroke();
}

function drawHints(ctx, world) {
  ctx.font = '12px ui-monospace, Menlo, monospace';
  ctx.fillStyle = 'rgba(223, 246, 239, 0.75)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('WASD / arrows thrust · click to set course · E scan · F dock · P pause · M mute', VIEW.width / 2, VIEW.height - 18);
  ctx.textAlign = 'left';
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = COLORS.hudPanel;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = COLORS.hudBorder;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
}

// ---- Screens ----

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(3, 6, 16, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 54px ui-monospace, Menlo, monospace';
  ctx.fillText('STARLIGHT HARVEST', VIEW.width / 2, 150);
  ctx.fillStyle = '#7fe7d2';
  ctx.font = 'bold 20px ui-monospace, Menlo, monospace';
  ctx.fillText('— THE VELA REACH EXPEDITION —', VIEW.width / 2, 190);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '16px ui-monospace, Menlo, monospace';
  const lines = [
    'Seven worlds. One ship. Ten minutes of fuel, nerve and starlight.',
    'Survey every site in the Vela Reach — lava seas, living oceans,',
    'a silent colony ship — then bring the Kestrel home to Haven Ring.',
    'Watch your fuel. Shelter from solar flares. Mind the asteroids.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, 240 + i * 26));
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 18px ui-monospace, Menlo, monospace';
  const blink = Math.floor(world.time * 2) % 2 === 0;
  if (blink) ctx.fillText('▶  PRESS ENTER OR CLICK TO LAUNCH  ◀', VIEW.width / 2, 400);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '14px ui-monospace, Menlo, monospace';
  ctx.fillText('WASD / arrows — thrust    ·    CLICK — set course    ·    E — scan    ·    F — dock    ·    P — pause', VIEW.width / 2, 450);
  ctx.fillText('Survey 7 sites to win. Hull 0, stranded, or the clock at 0:00 loses the expedition.', VIEW.width / 2, 478);
  ctx.textAlign = 'left';
}

function drawEnd(ctx, world, won) {
  ctx.fillStyle = 'rgba(3, 6, 16, 0.78)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#7fe7d2' : '#ff6b6b';
  ctx.font = 'bold 46px ui-monospace, Menlo, monospace';
  ctx.fillText(won ? 'SURVEY COMPLETE!' : 'EXPEDITION LOST', VIEW.width / 2, 180);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '17px ui-monospace, Menlo, monospace';
  const lines = won
    ? [
        'The Kestrel docks at Haven Ring with a full survey of the Vela Reach.',
        'Seven wonders charted. The crew of the Meridian would be proud.',
      ]
    : [world.loseReason, 'The Reach keeps its secrets — for now.'];
  lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, 232 + i * 28));
  const stats = [
    `Sites surveyed: ${world.dataCount} / ${world.sites.length}`,
    `Credits earned: ${world.credits}`,
    `Fuel caches: ${world.stats.caches} · Wormhole transits: ${world.stats.wormholes} · Asteroid strikes: ${world.stats.bumps}`,
    `Mission time: ${fmtTime(world.time)}`,
  ];
  ctx.font = '15px ui-monospace, Menlo, monospace';
  ctx.fillStyle = COLORS.hudGold;
  stats.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, 320 + i * 26));
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '14px ui-monospace, Menlo, monospace';
  ctx.fillText('Press R to fly again', VIEW.width / 2, 470);
  ctx.textAlign = 'left';
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(3, 6, 16, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 34px ui-monospace, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('PAUSED', VIEW.width / 2, VIEW.height / 2);
  ctx.font = '15px ui-monospace, Menlo, monospace';
  ctx.fillText('Press P to resume', VIEW.width / 2, VIEW.height / 2 + 36);
  ctx.textAlign = 'left';
}
