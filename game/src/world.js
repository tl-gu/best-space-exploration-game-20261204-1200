// The world: the Helion system, its state, and one fixed step of everything in it.
// The ship, the planets, the storm, the hazards and the anomalies all live here; the
// renderer only paints this state and the HUD only reads it.

import {
  CHART_SECONDS, HARVEST_SECONDS, RELICS_TO_WIN, SCAN_RANGE, SCAN_SECONDS,
  SHIP, STAR, START_CREDITS, STORM, STORM_START_SECONDS,
} from './config.js';
import { ANOMALIES, ACHIEVEMENTS, HAZARDS, RELICS, WORLDS, initialQuests } from './data.js';
import {
  ACTION_AUTOPILOT, ACTION_CHART, ACTION_HARVEST, ACTION_HOTBAR_1, ACTION_HOTBAR_2,
  ACTION_HOTBAR_3, ACTION_HOTBAR_4, ACTION_LAND, ACTION_SCAN, ACTION_TARGET_NEXT,
} from './input.js';
import { canDockAt, canLandOn, distance2D, headingTo, shipSpeed, stepShipPhysics, turnToward } from './ship.js';

export const EVENT_NONE = 0;
export const EVENT_OVER = 1;
export const EVENT_WIN = 2;
export const EVENT_SCAN_DONE = 4;
export const EVENT_RELIC = 8;
export const EVENT_ANOMALY = 16;
export const EVENT_SLINGSHOT = 32;
export const EVENT_ACHIEVEMENT = 64;
export const EVENT_CRASH = 128;

/** Cap on discovery-log lines kept in memory. */
const LOG_MAX = 80;

/** Append a line to the discovery log, stamped with the mission clock. */
export function addLog(state, text, kind) {
  state.log.push({ t: state.time, text, kind: kind ?? 'info' });
  if (state.log.length > LOG_MAX) state.log.splice(0, state.log.length - LOG_MAX);
}

/** A floating number over a point in the world, shown for a few seconds. */
export function addFloat(state, x, z, text, kind) {
  state.floats.push({ x, z, text, kind: kind ?? 'info', life: 2.6 });
}

/** Build one planet's live record from its table entry. */
function buildPlanet(def, index, random) {
  const relics = RELICS.filter((r) => r[0] === index).map((r) => ({
    name: r[1], flavor: r[2], charted: false, angle: random.range(0, Math.PI * 2),
  }));
  const angle = random.range(0, Math.PI * 2);
  const orbitSpeed = (Math.PI * 2) / (420 + def.orbitR * 1.6);
  return {
    index, def, name: def.name, color: def.color, css: def.css,
    radius: def.radius, orbitR: def.orbitR, ring: def.ring, flavor: def.flavor,
    angle,
    orbitSpeed,
    // Position is set here, at creation, so every reader sees the world in place
    // from the first frame — never (0, 0) beside the star.
    x: Math.cos(angle) * def.orbitR, z: Math.sin(angle) * def.orbitR,
    scanned: false, slingshotArmed: false,
    relics,
    resources: { fuel: def.yields.fuel * 3, oxygen: def.yields.oxygen * 3, salvage: def.yields.salvage * 3 },
    yields: def.yields,
  };
}

/** Build the whole system from a seed: planets, anomalies, hazards, ship, quests. */
export function createWorld(random, seedValue) {
  const planets = WORLDS.map((def, index) => buildPlanet(def, index, random));
  const anomalies = ANOMALIES.map((def, index) => {
    const angle = random.range(0, Math.PI * 2);
    const radius = random.range(85, 465);
    return {
      index, def, name: def.name, kind: def.kind, effect: def.effect, flavor: def.flavor,
      x: Math.cos(angle) * radius, z: Math.sin(angle) * radius, triggered: false,
    };
  });
  const hazards = HAZARDS.map((def, index) => {
    const angle = (index / HAZARDS.length) * Math.PI * 2 + random.range(-0.3, 0.3);
    const radius = 120 + index * 42 + random.range(-18, 18);
    return {
      index, def, name: def.name, rule: def.rule, counter: def.counter, color: def.color,
      x: Math.cos(angle) * radius, z: Math.sin(angle) * radius,
      r: def.radius, cooldown: 0,
    };
  });
  const home = planets[0];
  const spawnAngle = home.angle + 0.5;
  // The beacon station starts beside Kevala Prime, where the step loop keeps it.
  const stationOrbit = home.orbitR + 16;
  const station = {
    x: home.x + Math.cos(0) * stationOrbit * 0.26,
    z: home.z + Math.sin(0) * stationOrbit * 0.26,
    angle: 0, orbitR: stationOrbit,
  };
  const ship = {
    x: Math.cos(spawnAngle) * (home.orbitR + 26),
    z: Math.sin(spawnAngle) * (home.orbitR + 26),
    vx: 0, vz: 0, heading: spawnAngle + Math.PI / 2, speed: 0,
    fuel: SHIP.fuelMax, fuelMax: SHIP.fuelMax,
    hull: SHIP.hullMax, hullMax: SHIP.hullMax,
    oxygen: SHIP.oxygenMax, oxygenMax: SHIP.oxygenMax,
    landed: -1, docked: false, thrusting: false, adrift: 0, invuln: 0,
    sensorBlind: 0,
  };
  return {
    seed: seedValue ?? 0,
    state: {
      time: 0, stormIn: STORM_START_SECONDS, stormActive: false, stormSurvived: 0,
      stormFront: STORM.frontStart,
      credits: START_CREDITS, relicsCharted: 0, relicsTotal: RELICS_TO_WIN,
      ship, planets, anomalies, hazards,
      station,
      log: [], floats: [], quests: initialQuests(),
      hotbar: [
        { id: 'probe', count: 3 }, { id: 'repair', count: 2 },
        { id: 'fuelcell', count: 2 }, { id: 'oxygen', count: 2 },
      ],
      upgradesOwned: [],
      achievements: ACHIEVEMENTS.map((a) => ({ ...a, unlocked: false })),
      scan: { active: false, planet: -1, progress: 0, result: '' },
      chart: { active: false, progress: 0 },
      harvest: { active: false, progress: 0 },
      autopilot: -1, target: -1,
      over: null, banner: '', bannerLife: 0,
      stats: {
        distance: 0, slingshots: 0, scans: 0, landings: 0, dockings: 0,
        anomalies: 0, crashes: 0, fuelHarvested: 0, buys: 0, visited: new Set(),
      },
    },
  };
}

/** Show a centre-screen banner for a few seconds (a discovery that lands). */
export function showBanner(state, text) {
  state.banner = text;
  state.bannerLife = 3.2;
}

/** Unlock an achievement by id: log it, banner it, count it for the quest list. */
export function unlockAchievement(state, id) {
  const achievement = state.achievements.find((a) => a.id === id);
  if (!achievement || achievement.unlocked) return false;
  achievement.unlocked = true;
  addLog(state, `ACHIEVEMENT — ${achievement.name}: ${achievement.desc}`, 'good');
  showBanner(state, `ACHIEVEMENT — ${achievement.name}`);
  return true;
}

/** Mark quest progress and finish quests that reach their target. */
function updateQuest(state, id, count) {
  const quest = state.quests.find((q) => q.id === id);
  if (!quest || quest.done) return;
  quest.count = count;
  if (count >= quest.target) {
    quest.done = true;
    addLog(state, `QUEST COMPLETE — ${quest.text}`, 'good');
  }
}

/** Check every achievement condition against the live stats; returns true if any unlocked. */
function checkAchievements(state) {
  const s = state.stats;
  let any = false;
  const check = (id, cond) => { if (cond) any = unlockAchievement(state, id) || any; };
  check('first-scan', s.scans >= 1);
  check('first-relic', state.relicsCharted >= 1);
  check('first-sling', s.slingshots >= 1);
  check('first-land', s.landings >= 1);
  check('first-dock', s.dockings >= 1);
  check('first-anomaly', s.anomalies >= 1);
  check('first-buy', s.buys >= 1);
  check('relics-5', state.relicsCharted >= 5);
  check('relics-10', state.relicsCharted >= 10);
  check('relics-20', state.relicsCharted >= 20);
  check('relics-30', state.relicsCharted >= 30);
  check('relics-40', state.relicsCharted >= 40);
  check('scan-6', state.planets.filter((p) => p.scanned).length >= 6);
  check('scan-12', state.planets.filter((p) => p.scanned).length >= 12);
  check('visit-6', s.visited.size >= 6);
  check('sling-3', s.slingshots >= 3);
  check('sling-8', s.slingshots >= 8);
  check('credits-500', state.credits >= 500);
  check('harvest-100', s.fuelHarvested >= 100);
  check('storm-survive', state.stormSurvived >= 60);
  check('no-crash', state.relicsCharted >= 10 && s.crashes === 0);
  check('fast-10', state.relicsCharted >= 10 && state.time < 300);
  check('anomaly-9', s.anomalies >= 9);
  return any;
}

/** The nearest planet to the ship, with its distance. */
export function nearestPlanet(state) {
  const ship = state.ship;
  let best = null;
  let bestDist = Infinity;
  for (const planet of state.planets) {
    const dist = distance2D(ship.x, ship.z, planet.x, planet.z);
    if (dist < bestDist) { bestDist = dist; best = planet; }
  }
  return { planet: best, dist: bestDist };
}

/** The nearest uncharted relic anywhere, for probes and for the compass. */
export function nearestUnchartedRelic(state) {
  for (const planet of state.planets) {
    const relic = planet.relics.find((r) => !r.charted);
    if (relic) return { planet, relic };
  }
  return null;
}

/** Apply one anomaly's effect when the ship flies through it. */
function applyAnomaly(state, anomaly) {
  const ship = state.ship;
  const name = anomaly.def.name;
  switch (anomaly.def.name) {
    case 'Whispering Nebula': ship.oxygen = Math.min(ship.oxygenMax, ship.oxygen + 20); break;
    case 'Gold Vein Drift': state.credits += 80; break;
    case 'Quiet Beacon': ship.fuel = Math.min(ship.fuelMax, ship.fuel + 25); break;
    case 'Mirror Field': ship.hull = Math.max(1, ship.hull - 10); break;
    case 'Sleeping Minefield': ship.hull = Math.max(1, ship.hull - 15); break;
    case 'Ion Bloom': state.hotbar[0].count += 2; break;
    case 'Gravity Well': {
      const speed = shipSpeed(ship);
      const angle = Math.atan2(ship.vz, ship.vx) + Math.PI * (0.5 + Math.random() * 0.5);
      ship.vx = Math.cos(angle) * speed;
      ship.vz = Math.sin(angle) * speed;
      break;
    }
    case 'Relic Echo': {
      const found = nearestUnchartedRelic(state);
      if (found) addLog(state, `ECHO — ${found.relic.name} sleeps on ${found.planet.name}.`, 'find');
      break;
    }
    case 'Comet Tail': ship.fuel = Math.min(ship.fuelMax, ship.fuel + 30); break;
    case 'Static Choir': ship.oxygen = Math.max(1, ship.oxygen - 12); break;
    case 'Lost Cargo Pod': state.credits += 60; break;
    case 'Dark Patch': ship.sensorBlind = 10; break;
    case 'Solar Sail Wreck': state.hotbar[1].count += 1; break;
    case 'Time Ripple': state.stormIn = Math.max(0, state.stormIn - 30); break;
    case 'Crystal Bloom': state.credits += 40; break;
    case 'Pirate Cache': state.credits += 100; break;
    case 'Void Maw': ship.hull = Math.max(1, ship.hull - 18); break;
    case 'First Light Shard':
      for (const slot of state.hotbar) slot.count += 1;
      break;
    default: break;
  }
  anomaly.triggered = true;
  state.stats.anomalies += 1;
  addLog(state, `ANOMALY — ${name}: ${anomaly.def.effect}`, anomaly.def.kind === 'hazard' ? 'warn' : 'find');
  addFloat(state, ship.x, ship.z, anomaly.def.kind === 'hazard' ? 'ANOMALY!' : anomaly.def.effect, anomaly.def.kind);
  showBanner(state, `ANOMALY — ${name}`);
}

/** Advance the world one fixed step. `input` is { thrust, turn, actions }. */
export function stepWorld(world, dt, input) {
  const state = world.state;
  if (state.over) return EVENT_NONE;
  const ship = state.ship;
  let events = EVENT_NONE;
  state.time += dt;

  // The planets keep their slow orbits; the ship's position is absolute.
  for (const planet of state.planets) {
    planet.angle += planet.orbitSpeed * dt;
    planet.x = Math.cos(planet.angle) * planet.orbitR;
    planet.z = Math.sin(planet.angle) * planet.orbitR;
  }
  const home = state.planets[0];
  state.station.angle += 0.012 * dt;
  state.station.x = home.x + Math.cos(state.station.angle) * state.station.orbitR * 0.26;
  state.station.z = home.z + Math.sin(state.station.angle) * state.station.orbitR * 0.26;

  // --- The solar storm: a countdown, then a front that eats exposed hull. ---
  if (!state.stormActive) {
    state.stormIn -= dt;
    if (state.stormIn <= 0) {
      state.stormIn = 0;
      state.stormActive = true;
      addLog(state, 'SOLAR STORM HAS ARRIVED — land, dock, or outrun the front.', 'warn');
      showBanner(state, 'SOLAR STORM HAS ARRIVED');
    }
  } else {
    state.stormFront = Math.max(60, state.stormFront - STORM.frontSpeed * dt);
    const shielded = state.upgradesOwned.includes('shield');
    if (ship.landed < 0 && !ship.docked) {
      ship.hull -= STORM.hullDrain * (shielded ? 0.5 : 1) * dt;
      state.stormSurvived += dt;
      if (state.stormSurvived >= 60) updateQuest(state, 'storm', 1);
    }
  }

  // --- Autopilot: steer at the target world, brake on approach, scan and land. ---
  // It flies the way the hook says to fly: short thrust pulses, then coasting on
  // gravity — never a constant burn, or the tanks are dry before the far worlds.
  let thrust = input.thrust;
  let turn = input.turn;
  if (state.autopilot >= 0 && ship.landed < 0 && !ship.docked) {
    const target = state.planets[state.autopilot];
    const dist = distance2D(ship.x, ship.z, target.x, target.z);
    // Intercept, not pursuit: aim at where the world will be when the ship gets there.
    // A planet's velocity is tangential: (-sin a, cos a) times orbit speed times radius.
    const pSpeed = target.orbitSpeed * target.orbitR;
    const pVx = -Math.sin(target.angle) * pSpeed;
    const pVz = Math.cos(target.angle) * pSpeed;
    const approach = target.radius * 3;
    let want;
    if (dist > approach) {
      const timeToIntercept = dist / Math.max(ship.speed, 12);
      want = headingTo(ship, target.x + pVx * timeToIntercept, target.z + pVz * timeToIntercept);
      // Steer around any other world that lies in the flight line: a fast ship
      // clipping a planet it never meant to visit is the commonest crash.
      for (const other of state.planets) {
        if (other.index === target.index) continue;
        const od = distance2D(ship.x, ship.z, other.x, other.z);
        if (od < other.radius * 3.5) {
          const toOther = headingTo(ship, other.x, other.z);
          let rel = toOther - want;
          while (rel > Math.PI) rel -= 2 * Math.PI;
          while (rel <= -Math.PI) rel += 2 * Math.PI;
          if (Math.abs(rel) < 0.8) want += rel > 0 ? -1.0 : 1.0;
        }
      }
    } else {
      want = headingTo(ship, target.x, target.z);
    }
    const diff = Math.abs(((want - ship.heading + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
    ship.heading = turnToward(ship.heading, want, 2.9, dt);
    turn = 0;
    const cruise = ship.fuel < 25 ? 20 : 32;
    const slowZone = target.radius * 6;
    if (dist > slowZone) {
      // Cruise: thrust only while slow and lined up; coast on slingshots otherwise.
      // Near any other world, slow right down: a fast clip is the commonest crash.
      let cruiseSpeed = cruise;
      for (const other of state.planets) {
        if (other.index === target.index) continue;
        if (distance2D(ship.x, ship.z, other.x, other.z) < other.radius * 4) cruiseSpeed = Math.min(cruiseSpeed, 16);
      }
      thrust = diff < 0.4 && ship.speed < cruiseSpeed ? 1 : (ship.speed > cruiseSpeed ? -1 : 0);
    } else if (dist > approach) {
      // Slow zone: creep in under power when lined up (gravity alone can stall
      // in a balance point between two worlds); brake early, so gravity can
      // never push the ship over the crash speed on the way in.
      thrust = ship.speed > 12 ? -1 : (diff < 0.4 && ship.speed < 10 ? 1 : 0);
    } else if (dist > target.radius * 1.9) {
      // Final approach: creep in slowly under power; brake if too fast to land.
      // (A zone that only brakes strands the ship in a gravity balance point.)
      thrust = ship.speed > 10 ? -1 : (diff < 0.4 && ship.speed < 8 ? 1 : 0);
    } else {
      // Touchdown zone: gravity alone sets the ship down — never thrust at the
      // surface, or the fall gets too fast to land. Brake to keep impact under 14.
      thrust = ship.speed > 8 ? -1 : 0;
    }
    if (ship.fuel <= 2) thrust = 0;
    if (canLandOn(ship, target)) {
      state.autopilot = -1;
      landOn(state, target);
    }
  }

  if (ship.landed < 0 && !ship.docked) {
    const before = ship.x;
    const physics = stepShipPhysics(ship, state.planets, dt, thrust, turn, state.upgradesOwned.includes('fins'));
    if (physics.slingshot) {
      state.stats.slingshots += 1;
      addLog(state, `SLINGSHOT — ${physics.slingshotPlanet.name} flung you onward (+${physics.speedGain.toFixed(0)} u/s, free).`, 'good');
      addFloat(state, ship.x, ship.z, `SLINGSHOT +${physics.speedGain.toFixed(0)}`, 'good');
      showBanner(state, `GRAVITY SLINGSHOT — ${physics.slingshotPlanet.name} +${physics.speedGain.toFixed(0)} u/s`);
      events |= EVENT_SLINGSHOT;
      updateQuest(state, 'sling', state.stats.slingshots);
    }
    state.stats.distance += Math.abs(ship.x - before) + Math.abs(ship.vz * dt);
    ship.adrift = ship.fuel <= 0 && ship.speed < 2 ? ship.adrift + dt : 0;
  } else if (ship.landed >= 0) {
    // Landed: ride the planet around its orbit, breathe its air, hold still.
    const planet = state.planets[ship.landed];
    const dir = Math.atan2(ship.z - planet.z, ship.x - planet.x);
    ship.x = planet.x + Math.cos(dir) * (planet.radius + 2.4);
    ship.z = planet.z + Math.sin(dir) * (planet.radius + 2.4);
    ship.vx = 0; ship.vz = 0; ship.speed = 0;
    ship.oxygen = Math.min(ship.oxygenMax, ship.oxygen + 1.5 * dt);
    ship.thrusting = false;
  } else if (ship.docked) {
    ship.x = state.station.x;
    ship.z = state.station.z;
    ship.vx = 0; ship.vz = 0; ship.speed = 0;
    ship.fuel = Math.min(ship.fuelMax, ship.fuel + 9 * dt);
    ship.oxygen = Math.min(ship.oxygenMax, ship.oxygen + 9 * dt);
    ship.hull = Math.min(ship.hullMax, ship.hull + 1.2 * dt);
    ship.thrusting = false;
  }
  // Oxygen always drains in flight; a ship that cannot breathe is a lost ship.
  if (ship.landed < 0 && !ship.docked) {
    ship.oxygen -= SHIP.oxygenDrain * (state.upgradesOwned.includes('recycler') ? 0.5 : 1) * dt;
  }
  if (ship.sensorBlind > 0) ship.sensorBlind -= dt;
  if (ship.invuln > 0) ship.invuln -= dt;
  if (state.upgradesOwned.includes('nanites')) {
    ship.hull = Math.min(ship.hullMax, ship.hull + 0.5 * dt);
  }

  // --- Crashes: a fast strike on a world costs hull; a slow touch is a landing. ---
  if (ship.landed < 0 && !ship.docked) {
    const starDist = Math.hypot(ship.x, ship.z);
    if (starDist < STAR.radius + 5) {
      if (ship.invuln <= 0) {
        ship.hull -= 30;
        ship.invuln = 1.5;
        addLog(state, 'TOO CLOSE TO HELION — the star burns.', 'bad');
        addFloat(state, ship.x, ship.z, '-30 HULL', 'bad');
        events |= EVENT_CRASH;
      }
      const push = (STAR.radius + 8) / Math.max(starDist, 1);
      ship.x *= push; ship.z *= push;
      ship.vx *= -0.4; ship.vz *= -0.4;
    }
    for (const planet of state.planets) {
      const dist = distance2D(ship.x, ship.z, planet.x, planet.z);
      if (dist < planet.radius + SHIP.radius) {
        if (ship.speed > 18 && ship.invuln <= 0) {
          ship.hull -= SHIP.crashDamage;
          ship.invuln = 1.5;
          state.stats.crashes += 1;
          const nx = (ship.x - planet.x) / Math.max(dist, 0.001);
          const nz = (ship.z - planet.z) / Math.max(dist, 0.001);
          const dot = ship.vx * nx + ship.vz * nz;
          ship.vx = (ship.vx - 2 * dot * nx) * 0.5;
          ship.vz = (ship.vz - 2 * dot * nz) * 0.5;
          ship.x = planet.x + nx * (planet.radius + SHIP.radius + 0.5);
          ship.z = planet.z + nz * (planet.radius + SHIP.radius + 0.5);
          addLog(state, `CRASH — struck ${planet.name} at ${ship.speed.toFixed(0)} u/s (-${SHIP.crashDamage} hull).`, 'bad');
          addFloat(state, ship.x, ship.z, `-${SHIP.crashDamage} HULL`, 'bad');
          events |= EVENT_CRASH;
        } else if (ship.speed <= 18) {
          const nx = (ship.x - planet.x) / Math.max(dist, 0.001);
          const nz = (ship.z - planet.z) / Math.max(dist, 0.001);
          ship.x = planet.x + nx * (planet.radius + SHIP.radius + 0.5);
          ship.z = planet.z + nz * (planet.radius + SHIP.radius + 0.5);
          ship.vx *= 0.9; ship.vz *= 0.9;
        }
      }
    }
    // Deep space has an edge: the chart ends, and so does the fuel budget.
    const fromStar = Math.hypot(ship.x, ship.z);
    if (fromStar > 520) {
      const push = 520 / fromStar;
      ship.x *= push; ship.z *= push;
      if (state.time - (state.lastEdgeWarn ?? -99) > 20) {
        state.lastEdgeWarn = state.time;
        addLog(state, 'EDGE OF THE CHART — nothing out there but the long dark. Turn back.', 'warn');
      }
    }
  }

  // --- Scanning, charting and harvesting progress while they run. ---
  if (state.scan.active) {
    const rate = state.upgradesOwned.includes('scanner') ? 2 : 1;
    state.scan.progress += dt / (SCAN_SECONDS / rate);
    if (state.scan.progress >= 1) {
      const planet = state.planets[state.scan.planet];
      planet.scanned = true;
      state.scan.active = false;
      state.stats.scans += 1;
      const found = planet.relics.filter((r) => !r.charted).length;
      state.scan.result = `${planet.name}: ${found} relic${found === 1 ? '' : 's'} detected — ${planet.flavor}`;
      addLog(state, `SCAN — ${planet.name}: ${found} relic${found === 1 ? '' : 's'} detected. ${planet.flavor}`, 'find');
      addFloat(state, ship.x, ship.z, `SCAN COMPLETE — ${found} RELICS`, 'good');
      showBanner(state, `SCAN COMPLETE — ${planet.name}: ${found} RELICS`);
      updateQuest(state, 'scan', state.planets.filter((p) => p.scanned).length);
      events |= EVENT_SCAN_DONE;
    }
  }
  if (state.chart.active) {
    state.chart.progress += dt / CHART_SECONDS;
    if (state.chart.progress >= 1) {
      const planet = state.planets[ship.landed];
      const relic = planet.relics.find((r) => !r.charted);
      state.chart.active = false;
      if (relic) {
        relic.charted = true;
        state.relicsCharted += 1;
        state.credits += 25;
        addLog(state, `RELIC CHARTED — ${relic.name} (${planet.name}). ${relic.flavor} (+25 cr)`, 'find');
        addFloat(state, ship.x, ship.z, `RELIC CHARTED +25 CR`, 'good');
        showBanner(state, `RELIC CHARTED — ${relic.name}`);
        updateQuest(state, 'chart', state.relicsCharted);
        events |= EVENT_RELIC;
      }
    }
  }
  if (state.harvest.active) {
    state.harvest.progress += dt / HARVEST_SECONDS;
    if (state.harvest.progress >= 1) {
      const planet = state.planets[ship.landed];
      state.harvest.active = false;
      const fuel = Math.min(planet.resources.fuel, planet.yields.fuel);
      const oxygen = Math.min(planet.resources.oxygen, planet.yields.oxygen);
      const salvage = Math.min(planet.resources.salvage, planet.yields.salvage);
      planet.resources.fuel -= fuel;
      planet.resources.oxygen -= oxygen;
      planet.resources.salvage -= salvage;
      ship.fuel = Math.min(ship.fuelMax, ship.fuel + fuel);
      ship.oxygen = Math.min(ship.oxygenMax, ship.oxygen + oxygen);
      state.credits += salvage;
      state.stats.fuelHarvested += fuel;
      addLog(state, `HARVEST — ${planet.name}: +${fuel} fuel, +${oxygen} oxygen, +${salvage} cr salvage.`, 'info');
      addFloat(state, ship.x, ship.z, `+${fuel} FUEL +${salvage} CR`, 'good');
    }
  }

  // --- Player actions this step: scan, land, chart, harvest, hotbar, autopilot. ---
  const actions = input.actions ?? 0;
  const { planet: nearPlanet, dist: nearDist } = nearestPlanet(state);
  const scanRange = SCAN_RANGE * (state.upgradesOwned.includes('scanner') ? 1.4 : 1);
  if (actions & ACTION_SCAN) {
    if (state.scan.active) {
      state.scan.active = false;
      addLog(state, 'Scan cancelled.', 'info');
    } else if (ship.landed < 0 && !ship.docked && nearDist < scanRange + nearPlanet.radius) {
      state.scan.active = true;
      state.scan.planet = nearPlanet.index;
      state.scan.progress = 0;
      state.scan.result = '';
      addLog(state, `Scanning ${nearPlanet.name}…`, 'info');
    }
  }
  if (actions & ACTION_LAND) {
    if (ship.docked) {
      ship.docked = false;
      ship.vx = Math.cos(ship.heading) * 6;
      ship.vz = Math.sin(ship.heading) * 6;
      addLog(state, 'Undocked from the Home Beacon. Fly safe.', 'info');
    } else if (ship.landed >= 0) {
      const planet = state.planets[ship.landed];
      ship.landed = -1;
      ship.vx = Math.cos(ship.heading) * 8;
      ship.vz = Math.sin(ship.heading) * 8;
      addLog(state, `Lifted off from ${planet.name}.`, 'info');
    } else if (canDockAt(ship, state.station)) {
      ship.docked = true;
      state.stats.dockings += 1;
      addLog(state, 'DOCKED — Home Beacon. Fuel and oxygen refilling; press U for upgrades.', 'good');
      showBanner(state, 'DOCKED — HOME BEACON');
    } else if (nearPlanet && canLandOn(ship, nearPlanet)) {
      landOn(state, nearPlanet);
    }
  }
  if (actions & ACTION_CHART && ship.landed >= 0 && !state.chart.active) {
    const planet = state.planets[ship.landed];
    if (planet.relics.some((r) => !r.charted)) {
      state.chart.active = true;
      state.chart.progress = 0;
      addLog(state, `Charting relic on ${planet.name}…`, 'info');
    } else {
      addLog(state, `${planet.name} holds no uncharted relics. Its chart is done.`, 'info');
    }
  }
  if (actions & ACTION_HARVEST && ship.landed >= 0 && !state.harvest.active) {
    const planet = state.planets[ship.landed];
    if (planet.resources.fuel > 0 || planet.resources.oxygen > 0 || planet.resources.salvage > 0) {
      state.harvest.active = true;
      state.harvest.progress = 0;
      addLog(state, `Harvesting ${planet.name}…`, 'info');
    } else {
      addLog(state, `${planet.name} is harvested out. Nothing left to take.`, 'warn');
    }
  }
  if (actions & ACTION_AUTOPILOT) {
    if (state.autopilot >= 0) {
      state.autopilot = -1;
      addLog(state, 'Autopilot off.', 'info');
    } else if (nearPlanet) {
      state.autopilot = nearPlanet.index;
      addLog(state, `Autopilot set — flying to ${nearPlanet.name}.`, 'info');
    }
  }
  if (actions & ACTION_TARGET_NEXT) {
    state.target = (state.target + 1) % state.planets.length;
    addLog(state, `Target: ${state.planets[state.target].name}.`, 'info');
  }
  // Autopilot scans on its own when it arrives in range.
  if (state.autopilot >= 0 && !state.scan.active) {
    const target = state.planets[state.autopilot];
    if (!target.scanned && distance2D(ship.x, ship.z, target.x, target.z) < scanRange + target.radius) {
      state.scan.active = true;
      state.scan.planet = target.index;
      state.scan.progress = 0;
      addLog(state, `Autopilot scanning ${target.name}…`, 'info');
    }
  }
  // Hotbar: 1 probe, 2 repair, 3 fuel cell, 4 oxygen.
  if (actions & ACTION_HOTBAR_1 && state.hotbar[0].count > 0) {
    const found = nearestUnchartedRelic(state);
    state.hotbar[0].count -= 1;
    if (found) {
      found.planet.scanned = true;
      addLog(state, `PROBE — ${found.relic.name} detected on ${found.planet.name}.`, 'find');
      showBanner(state, `PROBE — ${found.relic.name} on ${found.planet.name}`);
    } else {
      addLog(state, 'Probe found nothing new — the chart is complete.', 'info');
    }
  }
  if (actions & ACTION_HOTBAR_2 && state.hotbar[1].count > 0 && ship.hull < ship.hullMax) {
    state.hotbar[1].count -= 1;
    ship.hull = Math.min(ship.hullMax, ship.hull + 30);
    addLog(state, 'Repair kit used: +30 hull.', 'good');
    addFloat(state, ship.x, ship.z, '+30 HULL', 'good');
  }
  if (actions & ACTION_HOTBAR_3 && state.hotbar[2].count > 0 && ship.fuel < ship.fuelMax) {
    state.hotbar[2].count -= 1;
    ship.fuel = Math.min(ship.fuelMax, ship.fuel + 35);
    addLog(state, 'Fuel cell used: +35 fuel.', 'good');
    addFloat(state, ship.x, ship.z, '+35 FUEL', 'good');
  }
  if (actions & ACTION_HOTBAR_4 && state.hotbar[3].count > 0 && ship.oxygen < ship.oxygenMax) {
    state.hotbar[3].count -= 1;
    ship.oxygen = Math.min(ship.oxygenMax, ship.oxygen + 45);
    addLog(state, 'O2 canister used: +45 oxygen.', 'good');
    addFloat(state, ship.x, ship.z, '+45 OXYGEN', 'good');
  }

  // --- Anomalies: fly through one and it fires once. ---
  if (ship.landed < 0 && !ship.docked) {
    for (const anomaly of state.anomalies) {
      if (!anomaly.triggered && distance2D(ship.x, ship.z, anomaly.x, anomaly.z) < 13) {
        applyAnomaly(state, anomaly);
        events |= EVENT_ANOMALY;
      }
    }
    // --- Hazards: named dangers with a rule and a counter, ticking while inside. ---
    for (const hazard of state.hazards) {
      if (hazard.cooldown > 0) hazard.cooldown -= dt;
      const dist = distance2D(ship.x, ship.z, hazard.x, hazard.z);
      if (dist < hazard.r && hazard.cooldown <= 0) {
        hazard.cooldown = 1;
        switch (hazard.def.id) {
          case 'flare': ship.hull -= 4; addFloat(state, ship.x, ship.z, 'FLARE -4 HULL', 'bad'); break;
          case 'pirates':
            if (ship.speed < 40) { state.credits = Math.max(0, state.credits - 8); ship.fuel = Math.max(0, ship.fuel - 2); addFloat(state, ship.x, ship.z, 'PIRATES -8 CR', 'bad'); }
            break;
          case 'mites': ship.hull -= 1; addFloat(state, ship.x, ship.z, 'MITES -1 HULL', 'bad'); break;
          case 'shear': ship.heading += (Math.random() - 0.5) * 0.6; break;
          case 'ion': ship.oxygen -= 1; state.scan.active = false; break;
          case 'debris': if (ship.speed > 20) { ship.hull -= 6; addFloat(state, ship.x, ship.z, 'DEBRIS -6 HULL', 'bad'); } break;
          case 'radiation': ship.oxygen -= 2; break;
          case 'comets': ship.hull -= 10; addFloat(state, ship.x, ship.z, 'COMET -10 HULL', 'bad'); break;
          default: break;
        }
      }
    }
  }

  // --- Achievements and quests catch up with what just happened. ---
  if (checkAchievements(state)) events |= EVENT_ACHIEVEMENT;

  // --- Win and lose. ---
  if (state.relicsCharted >= RELICS_TO_WIN) {
    state.over = { win: true, reason: 'full-chart' };
    unlockAchievement(state, 'win');
    updateQuest(state, 'beacon', 1);
    addLog(state, 'CHART COMPLETE — all 40 relics charted. The frontier is yours.', 'good');
    events |= EVENT_WIN | EVENT_OVER;
  } else if (ship.hull <= 0) {
    ship.hull = 0;
    state.over = { win: false, reason: 'hull' };
    addLog(state, 'HULL BREACH — the ship is lost.', 'bad');
    events |= EVENT_OVER;
  } else if (ship.oxygen <= 0) {
    ship.oxygen = 0;
    state.over = { win: false, reason: 'oxygen' };
    addLog(state, 'OXYGEN DEPLETED — the crew never woke up.', 'bad');
    events |= EVENT_OVER;
  } else if (ship.adrift >= SHIP.adriftSeconds) {
    state.over = { win: false, reason: 'adrift' };
    addLog(state, 'ADRIFT — out of fuel, out of road, out of luck.', 'bad');
    events |= EVENT_OVER;
  }

  // Floating numbers and banners fade on their own clock.
  for (let i = state.floats.length - 1; i >= 0; i -= 1) {
    state.floats[i].life -= dt;
    if (state.floats[i].life <= 0) state.floats.splice(i, 1);
  }
  if (state.bannerLife > 0) state.bannerLife -= dt;
  return events;
}

/** Land the ship on a planet: stop, mark the visit, log the touchdown. */
export function landOn(state, planet) {
  const ship = state.ship;
  ship.landed = planet.index;
  ship.vx = 0; ship.vz = 0; ship.speed = 0;
  ship.autopilot = -1;
  state.stats.landings += 1;
  state.stats.visited.add(planet.index);
  addLog(state, `TOUCHDOWN — ${planet.name}. ${planet.flavor}`, 'good');
  showBanner(state, `TOUCHDOWN — ${planet.name}`);
}

/** Rebuild the world from scratch with the same seed (restart after game over). */
export function resetWorld(world, random) {
  const fresh = createWorld(random);
  world.state = fresh.state;
}
