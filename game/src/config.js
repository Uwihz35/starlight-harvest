// Starlight Harvest — config.js
// One job: every tunable number and every named place in the Vela Reach.
// The game is "Starlight Harvest": pilot the survey ship Kestrel across one
// star system, scan seven sites, and bring the survey home before fuel,
// hull or the mission clock runs out.

export const WORLD = { width: 4600, height: 3200 };

export const SHIP = {
  accel: 300, // px per second squared while thrusting
  maxSpeed: 360,
  drag: 0.8, // velocity lost per second with no thrust — the ship coasts, but not forever
  radius: 14,
  fuelMax: 100,
  fuelBurn: 1.2, // per second of thrust — a full tank is ~80 seconds of burn
  hullMax: 100,
  scanRangeExtra: 95, // scan works within planet radius + this
  scanSeconds: 2.6,
  dockRange: 130,
};

export const MISSION = {
  timeLimit: 600, // seconds on the mission clock
  scanCredit: 40,
  artifactCredit: 120,
  salvageCredit: 60,
  cacheFuel: 30,
  flareFirstAt: 75, // seconds until the first solar flare warning
  flareEvery: 95, // seconds between flares
  flareWarnSeconds: 8,
  flareSeconds: 6,
  flareDamagePerSecond: 3.2, // only in open space, away from any world
  shelterRange: 280, // within this of a planet/station you are sheltered
  asteroidDamage: 9,
  asteroidInvulnSeconds: 1.0,
};

export const STAR = { x: 2300, y: 1600, radius: 150, name: 'Solara' };

// Haven Ring, the home station. Docking here refuels, repairs and — with a
// full survey — wins the expedition.
export const HAVEN = { x: 700, y: 1600, radius: 64, name: 'Haven Ring' };

// The two mouths of the wormhole. Flying into one drops you at the other.
export const WORMHOLE_A = { x: 4250, y: 2900, radius: 56, name: 'The Maw' };
export const WORMHOLE_B = { x: 520, y: 420, radius: 56, name: 'The Maw' };

// Each survey site: where it is, what it looks like, what scanning it finds,
// and the discovery that changes the next move.
export const SITES = [
  {
    id: 'pyrrhos', name: 'Pyrrhos', kind: 'planet',
    x: 1500, y: 880, radius: 72,
    color: '#e4572e', dark: '#7a2410', accent: '#ffb347',
    resource: 'Ferrite Ore', blurb: 'Lava rivers under a cracked crust.',
    discovery: 'Ferrite plating salvaged: hull patched +20.',
    effect: 'hull',
  },
  {
    id: 'thalassa', name: 'Thalassa', kind: 'planet',
    x: 3150, y: 780, radius: 88,
    color: '#2e86de', dark: '#0d3b66', accent: '#7fe7d2',
    resource: 'Xenobloom', blurb: 'A world ocean that glows at night.',
    discovery: 'Xenobloom sampled. Long-range ping: a fuel cache drifts near Borealis.',
    effect: 'ping-cache',
  },
  {
    id: 'karst', name: 'Karst', kind: 'planet',
    x: 3650, y: 2150, radius: 76,
    color: '#c98f2e', dark: '#6b4a12', accent: '#f5d67b',
    resource: 'Ancient Relic', blurb: 'Desert ruins older than any chart.',
    discovery: 'Relic translated: the wormhole pair is mapped. The Maw is a shortcut home.',
    effect: 'ping-wormhole',
  },
  {
    id: 'borealis', name: 'Borealis', kind: 'planet',
    x: 1250, y: 2450, radius: 82,
    color: '#a8d8ea', dark: '#3d6e8f', accent: '#ffffff',
    resource: 'Helium-3', blurb: 'Ice fields under pale auroras.',
    discovery: 'Helium-3 tapped: fuel +30. The coldest world pays the warmest dividend.',
    effect: 'fuel',
  },
  {
    id: 'vesper', name: 'Vesper', kind: 'planet',
    x: 2950, y: 2620, radius: 112,
    color: '#9b59b6', dark: '#4a235a', accent: '#e8b4ff',
    resource: 'Storm Data', blurb: 'A gas giant wearing a ring of storms.',
    discovery: 'Storm data captured. Warning: Solara is flaring — shelter near a world when it hits.',
    effect: 'flare-warning',
  },
  {
    id: 'hollow', name: 'Hollow Claim', kind: 'belt',
    x: 2300, y: 620, radius: 90,
    color: '#8d99ae', dark: '#4a5568', accent: '#ffd166',
    resource: 'Salvage', blurb: 'A rich asteroid cluster, unclaimed.',
    discovery: 'Salvage hauled aboard: +60 credits of rare metals.',
    effect: 'salvage',
  },
  {
    id: 'meridian', name: 'SS Meridian', kind: 'derelict',
    x: 3950, y: 1250, radius: 58,
    color: '#e0aaff', dark: '#5a189a', accent: '#ffdf6b',
    resource: 'Meridian Core', blurb: 'A silent colony ship, lights still on.',
    discovery: 'Meridian Core recovered: +120 credits. Her crew logged seven wonders here.',
    effect: 'artifact',
  },
];

// Fuel caches drifting in open space. Fly through one to refuel.
export const CACHES = [
  { id: 'cache-1', x: 1080, y: 2080, radius: 26 },
  { id: 'cache-2', x: 2620, y: 2280, radius: 26 },
  { id: 'cache-3', x: 2300, y: 480, radius: 26 },
];

export const ASTEROID_COUNT = 26;
export const STARFIELD_COUNT = 420;

export const COLORS = {
  spaceTop: '#050914',
  spaceBottom: '#0b1030',
  hudPanel: 'rgba(6, 14, 30, 0.78)',
  hudBorder: 'rgba(127, 231, 210, 0.45)',
  hudText: '#dff6ef',
  hudDim: '#8fb8ad',
  hudAccent: '#7fe7d2',
  hudWarn: '#ffb347',
  hudBad: '#ff6b6b',
  hudGold: '#ffd166',
};
