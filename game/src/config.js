// STARFALL FRONTIER — tuning numbers and colours in one place.
// The game is a 3D space exploration game: one ship crosses a 12-world system on gravity
// slingshots, scanning and landing on worlds to chart 40 relics before the solar storm arrives.
// Fuel is spent only on course corrections; the planets do the travelling.

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display rate. */
export const STEP = 1 / 60;

/** The logical play area the HUD is laid out for; the renderer scales to the window. */
export const VIEW = { width: 1280, height: 720 };

/** The public title, with the content numbers the way the winners state them. */
export const TITLE = 'STARFALL FRONTIER — 12 Worlds, 40 Relics, 18 Anomalies';

/** Seconds from launch until the solar storm front reaches the system. */
export const STORM_START_SECONDS = 720;

/** How close a ship must be to a world to scan it, in world units. */
export const SCAN_RANGE = 95;
/** Seconds a scan takes once started. */
export const SCAN_SECONDS = 2.5;
/** Seconds charting one relic takes while landed. */
export const CHART_SECONDS = 1.5;
/** Seconds a harvest takes while landed. */
export const HARVEST_SECONDS = 1.2;

/** How many relics charted wins the game outright, and how many the beacon needs. */
export const RELICS_TO_WIN = 40;
export const RELICS_TO_DOCK_WIN = 40;

/** Gravity strength: a planet pulls inside its gravity radius, strongest at its surface. */
export const GRAVITY_K = 900;
/** Gravity acceleration is capped here, so retro thrust can always beat it near a surface. */
export const GRAVITY_MAX = 18;
/** A planet's gravity reaches this many of its own radii out. */
export const GRAVITY_REACH = 7;

/** The ship's flight numbers. Thrust is the only thing that burns fuel. */
export const SHIP = {
  thrust: 30,
  turnRate: 2.9,
  brake: 22,
  maxSpeed: 95,
  radius: 2.4,
  fuelBurn: 2.4,
  fuelMax: 100,
  hullMax: 100,
  oxygenMax: 100,
  oxygenDrain: 0.055,
  /** Speed below which a landing is gentle enough to attempt. */
  landSpeed: 14,
  /** Distance, in planet radii, inside which landing or docking is offered. */
  landReach: 1.9,
  /** Hull lost on a hard planet strike, before plating. */
  crashDamage: 22,
  /** Seconds of no fuel and near-zero speed before the ship is declared adrift. */
  adriftSeconds: 10,
};

/** Storm behaviour once the timer hits zero. */
export const STORM = {
  /** Hull lost per second while the storm rages and the ship is exposed. */
  hullDrain: 1.6,
  /** How fast the visible storm front closes in, world units per second. */
  frontSpeed: 26,
  /** The storm front starts this far out from the star. */
  frontStart: 560,
};

/** The star at the middle of the system. */
export const STAR = { radius: 26, name: 'Helion' };

/** Hotbar slots: what they do, what they start with, what they cost at the beacon. */
export const HOTBAR = [
  { id: 'probe', name: 'Survey Probe', key: '1', start: 3, cost: 40, desc: 'Reveals one uncharted relic on the nearest unscanned world' },
  { id: 'repair', name: 'Repair Kit', key: '2', start: 2, cost: 60, desc: 'Restores 30 hull at once' },
  { id: 'fuelcell', name: 'Fuel Cell', key: '3', start: 2, cost: 50, desc: 'Restores 35 fuel at once' },
  { id: 'oxygen', name: 'O2 Canister', key: '4', start: 2, cost: 30, desc: 'Restores 45 oxygen at once' },
];

/** Starting credits. */
export const START_CREDITS = 120;

/** Where the best chart count is kept between visits (this browser only). */
export const BEST_KEY = 'starfall-frontier.best';

/** The fiction's palette: deep space blues, amber warning, cyan interface. */
export const PALETTE = {
  space: '#04060f',
  panel: 'rgba(10, 18, 34, 0.82)',
  panelBorder: 'rgba(94, 234, 255, 0.35)',
  text: '#e8f4ff',
  muted: '#8fa8c4',
  cyan: '#5eeaff',
  amber: '#ffb454',
  red: '#ff5d5d',
  green: '#7dff9e',
  gold: '#ffd76a',
  storm: '#ff7a3c',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
export const MONO_FONT = '"SF Mono", "Cascadia Code", Consolas, monospace';
