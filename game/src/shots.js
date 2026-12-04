// The screenshot scenes behind ?shot=cover|scan|landing|storm (with &seed=N).
// Each one plays the real rules forward from a fresh world with the autopilot for a fixed
// number of steps, then frames the shot by hand: fixed stats, a fixed camera side, a full
// discovery log and the right HUD state. The same seed always gives the same frame.

import { STEP } from './config.js';
import { addLog, createWorld, resetWorld, stepWorld } from './world.js';
import { createRandom } from './random.js';
import { SCREEN_PLAY } from './render.js';

/** Seconds of autopilot flight each scene plays forward before it is framed. */
const FLY_SECONDS = 26;

/** Fill the discovery log with staged entries, stamped across the mission clock. */
function seedLog(state, lines) {
  lines.forEach((line, i) => {
    state.log.push({ t: 42 + i * 37, text: line.text, kind: line.kind });
  });
}

/** Set the ship's staged numbers: the frame shows a game mid-flight, not a fresh launch. */
function stageStats(state, { fuel, hull, oxygen, credits, relics }) {
  const ship = state.ship;
  if (fuel !== undefined) ship.fuel = fuel;
  if (hull !== undefined) ship.hull = hull;
  if (oxygen !== undefined) ship.oxygen = oxygen;
  if (credits !== undefined) state.credits = credits;
  if (relics !== undefined) state.relicsCharted = relics;
}

/** Fly the autopilot at one world for a fixed time, from a fresh seeded system. */
function flyTo(world, targetIndex, seconds) {
  const state = world.state;
  state.autopilot = targetIndex;
  const input = { thrust: 0, turn: 0, actions: 0 };
  for (let i = 0; i < seconds / STEP; i += 1) {
    stepWorld(world, STEP, input);
    if (state.over) break;
  }
}

/** Place the ship on a staged approach to `planet`: fixed offset, fixed heading, fixed speed. */
function placeOnApproach(state, planet, offsetAngle, distance, speed) {
  const ship = state.ship;
  ship.landed = -1;
  ship.docked = false;
  ship.x = planet.x + Math.cos(offsetAngle) * distance;
  ship.z = planet.z + Math.sin(offsetAngle) * distance;
  ship.heading = Math.atan2(planet.z - ship.z, planet.x - ship.x) + 0.35;
  ship.vx = Math.cos(ship.heading) * speed;
  ship.vz = Math.sin(ship.heading) * speed;
  ship.speed = speed;
  ship.thrusting = true;
}

/**
 * Set `world` to the named scene (cover, scan, landing or storm; anything else is cover)
 * and return the screen to draw over it and the best chart count to show.
 */
export function stageShot(name, world, seed) {
  resetWorld(world, createRandom(seed));
  const state = world.state;
  state.log = [];
  const scene = name === 'scan' || name === 'landing' || name === 'storm' ? name : 'cover';

  if (scene === 'cover') {
    // The ringed giant Halcyon Deep, the ship slingshotting past it, storm on the horizon.
    const planet = state.planets[8];
    flyTo(world, 8, FLY_SECONDS);
    placeOnApproach(state, planet, -2.1, planet.radius * 3.4, 46);
    stageStats(state, { fuel: 71, hull: 88, oxygen: 82, credits: 342, relics: 12 });
    planet.scanned = true;
    planet.relics[0].charted = true;
    state.quests[0].count = 12;
    state.quests[1].count = 7;
    state.quests[2].count = 2;
    state.banner = 'GRAVITY SLINGSHOT — HALCYON DEEP +14 u/s';
    state.bannerLife = 3;
    seedLog(state, [
      { text: 'SCAN — Calyndra: 3 relics detected. One endless teal ocean.', kind: 'find' },
      { text: 'RELIC CHARTED — Calyndra Pearl Choir. Forty pearls that sing together. (+25 cr)', kind: 'find' },
      { text: 'SLINGSHOT — Falcor flung you onward (+14 u/s, free).', kind: 'good' },
      { text: 'ANOMALY — Gold Vein Drift: +80 credits of raw salvage', kind: 'find' },
      { text: 'SCAN — Halcyon Deep: 4 relics detected. Its moons are hollow.', kind: 'find' },
      { text: 'TOUCHDOWN — Falcor. A ringed ice giant\'s frozen moon.', kind: 'good' },
      { text: 'HARVEST — Falcor: +18 fuel, +34 oxygen, +58 cr salvage.', kind: 'info' },
      { text: 'ACHIEVEMENT — Slingshot Ace: Ride 3 gravity slingshots.', kind: 'good' },
    ]);
  } else if (scene === 'scan') {
    // Mid-scan on Calyndra: the readout resolving, a relic banner, probes in the hotbar.
    const planet = state.planets[3];
    flyTo(world, 3, FLY_SECONDS);
    placeOnApproach(state, planet, 0.6, planet.radius * 4.2, 9);
    stageStats(state, { fuel: 64, hull: 94, oxygen: 76, credits: 218, relics: 5 });
    state.scan.active = true;
    state.scan.planet = 3;
    state.scan.progress = 0.55;
    state.scan.result = '';
    state.quests[0].count = 5;
    state.quests[1].count = 3;
    seedLog(state, [
      { text: 'SCAN — Aurel: 4 relics detected. The dunes sing when the wind turns.', kind: 'find' },
      { text: 'RELIC CHARTED — Dune Singer\'s Flute. Carved from a single gold crystal. (+25 cr)', kind: 'find' },
      { text: 'TOUCHDOWN — Aurel. A desert of gold dust.', kind: 'good' },
      { text: 'HARVEST — Aurel: +34 fuel, +12 oxygen, +60 cr salvage.', kind: 'info' },
      { text: 'SLINGSHOT — Bexar flung you onward (+11 u/s, free).', kind: 'good' },
      { text: 'ANOMALY — Whispering Nebula: +20 oxygen, the mist breathes for you', kind: 'find' },
      { text: 'Scanning Calyndra…', kind: 'info' },
    ]);
  } else if (scene === 'landing') {
    // Landed on Aurel: the surface panel open, relic list, harvest numbers, hotbar full.
    const planet = state.planets[1];
    flyTo(world, 1, FLY_SECONDS);
    // The autopilot lands when it can; if it has not, put the ship down by hand.
    if (state.ship.landed < 0) {
      const dir = Math.atan2(state.ship.z - planet.z, state.ship.x - planet.x);
      state.ship.landed = 1;
      state.ship.x = planet.x + Math.cos(dir) * (planet.radius + 2.4);
      state.ship.z = planet.z + Math.sin(dir) * (planet.radius + 2.4);
      state.ship.vx = 0; state.ship.vz = 0; state.ship.speed = 0;
      state.stats.landings += 1;
      state.stats.visited.add(1);
    }
    planet.scanned = true;
    planet.relics[0].charted = true;
    stageStats(state, { fuel: 58, hull: 97, oxygen: 91, credits: 286, relics: 7 });
    state.quests[0].count = 7;
    state.quests[1].count = 4;
    seedLog(state, [
      { text: 'SCAN — Aurel: 4 relics detected. The dunes sing when the wind turns.', kind: 'find' },
      { text: 'TOUCHDOWN — Aurel. A desert of gold dust.', kind: 'good' },
      { text: 'RELIC CHARTED — Dune Singer\'s Flute. Carved from a single gold crystal. (+25 cr)', kind: 'find' },
      { text: 'HARVEST — Aurel: +34 fuel, +12 oxygen, +60 cr salvage.', kind: 'info' },
      { text: 'ACHIEVEMENT — Touchdown: Land on a world.', kind: 'good' },
      { text: 'RELIC CHARTED — Aurel Sun Dial. Its shadow falls on a different hour. (+25 cr)', kind: 'find' },
    ]);
  } else {
    // The storm: low fuel, the front closing in, threat labels up, Jovann ahead.
    const planet = state.planets[10];
    flyTo(world, 10, FLY_SECONDS);
    placeOnApproach(state, planet, 2.4, planet.radius * 4.0, 38);
    state.stormActive = true;
    state.stormIn = 0;
    state.stormFront = 320;
    stageStats(state, { fuel: 18, hull: 54, oxygen: 63, credits: 411, relics: 19 });
    state.quests[0].count = 19;
    state.quests[1].count = 9;
    state.quests[2].count = 5;
    state.banner = 'SOLAR STORM HAS ARRIVED';
    state.bannerLife = 3;
    seedLog(state, [
      { text: 'SOLAR STORM HAS ARRIVED — land, dock, or outrun the front.', kind: 'warn' },
      { text: 'RELIC CHARTED — Stormcaller\'s Staff. Humms louder the closer the storm comes. (+25 cr)', kind: 'find' },
      { text: 'SLINGSHOT — Jovann flung you onward (+16 u/s, free).', kind: 'good' },
      { text: 'ANOMALY — Time Ripple: Storm timer jumps 30 s closer', kind: 'warn' },
      { text: 'SCAN — Jovann: 4 relics detected. Its lightning never stops.', kind: 'find' },
      { text: 'CRASH — struck Emberline at 24 u/s (-22 hull).', kind: 'bad' },
      { text: 'Fuel low — 18 left. Slingshots cost nothing; use them.', kind: 'warn' },
    ]);
  }

  state.time = 480 + (scene === 'storm' ? 240 : 0);
  return { screen: SCREEN_PLAY, best: state.relicsCharted };
}
