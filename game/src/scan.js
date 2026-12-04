// Scanning, landing and the beacon shop: the readouts the HUD shows and the purchases the
// player makes. The step-by-step progress (scan/chart/harvest timers) lives in world.js;
// this file answers "what is here?" and "what can I buy?".

import { UPGRADES } from './data.js';
import { distance2D } from './ship.js';

/** Lines for the scan panel: what the last scan found, or what a scan would find. */
export function scanReadout(state) {
  if (state.scan.active) {
    const planet = state.planets[state.scan.planet];
    return {
      title: `SCANNING ${planet.name.toUpperCase()}…`,
      lines: [`Signal lock ${(state.scan.progress * 100).toFixed(0)}%`, 'Resolving relic signatures…'],
      progress: state.scan.progress,
    };
  }
  if (state.scan.result) {
    return { title: 'LAST SCAN', lines: [state.scan.result], progress: 1 };
  }
  const near = nearestNamed(state);
  return {
    title: 'SCANNER READY',
    lines: near ? [`Nearest world: ${near.name} — ${near.dist.toFixed(0)} u`, 'Press E in range to scan.'] : ['No world in range.'],
    progress: 0,
  };
}

/** The nearest named thing to the ship (planet, anomaly or hazard) with its distance. */
export function nearestNamed(state) {
  const ship = state.ship;
  let best = null;
  let bestDist = Infinity;
  for (const planet of state.planets) {
    const dist = distance2D(ship.x, ship.z, planet.x, planet.z) - planet.radius;
    if (dist < bestDist) { bestDist = dist; best = { kind: 'world', name: planet.name, dist, planet }; }
  }
  for (const anomaly of state.anomalies) {
    if (anomaly.triggered) continue;
    const dist = distance2D(ship.x, ship.z, anomaly.x, anomaly.z);
    if (dist < bestDist) { bestDist = dist; best = { kind: 'anomaly', name: anomaly.name, dist }; }
  }
  return best;
}

/** The relic list of one planet, for the codex and the landed panel. */
export function relicSites(planet) {
  return planet.relics.map((relic) => ({
    name: relic.name,
    flavor: relic.flavor,
    charted: relic.charted,
  }));
}

/** Resource numbers for the landed panel, with what is left to harvest. */
export function landedPanel(state) {
  if (state.ship.landed < 0) return null;
  const planet = state.planets[state.ship.landed];
  const uncharted = planet.relics.filter((r) => !r.charted);
  return {
    world: planet.name,
    flavor: planet.flavor,
    relics: planet.relics.map((r) => ({ name: r.name, charted: r.charted })),
    nextRelic: uncharted.length > 0 ? uncharted[0].name : null,
    resources: { ...planet.resources },
    yields: { ...planet.yields },
    charting: state.chart.active,
    chartProgress: state.chart.progress,
    harvesting: state.harvest.active,
    harvestProgress: state.harvest.progress,
  };
}

/** The beacon shop: every upgrade, its cost, and whether the player already owns it. */
export function shopList(state) {
  return UPGRADES.map((upgrade) => ({
    ...upgrade,
    owned: state.upgradesOwned.includes(upgrade.id),
    afford: state.credits >= upgrade.cost,
  }));
}

/**
 * Buy an upgrade at the beacon. Returns { ok, reason }. Applies the stat change at once:
 * tank/plating raise the maximum (and top it up), the rest are flags world.js reads.
 */
export function buyUpgrade(state, id) {
  const upgrade = UPGRADES.find((u) => u.id === id);
  if (!upgrade) return { ok: false, reason: 'No such upgrade.' };
  if (!state.ship.docked) return { ok: false, reason: 'Dock at the Home Beacon to buy upgrades.' };
  if (state.upgradesOwned.includes(id)) return { ok: false, reason: 'Already installed.' };
  if (state.credits < upgrade.cost) return { ok: false, reason: `Need ${upgrade.cost} cr — you hold ${state.credits}.` };
  state.credits -= upgrade.cost;
  state.upgradesOwned.push(id);
  const ship = state.ship;
  if (id === 'tank') { ship.fuelMax += 40; ship.fuel = ship.fuelMax; }
  if (id === 'plating') { ship.hullMax += 30; ship.hull = ship.hullMax; }
  if (id === 'probes') { state.hotbar[0].count += 3; }
  state.stats.buys += 1;
  return { ok: true, reason: `${upgrade.name} installed.` };
}

/** Buy one hotbar item at the beacon, if the player can afford it. */
export function buyHotbar(state, slotId, cost) {
  const slot = state.hotbar.find((s) => s.id === slotId);
  if (!slot) return { ok: false, reason: 'No such item.' };
  if (!state.ship.docked) return { ok: false, reason: 'Dock at the Home Beacon to restock.' };
  if (state.credits < cost) return { ok: false, reason: `Need ${cost} cr — you hold ${state.credits}.` };
  state.credits -= cost;
  slot.count += 1;
  return { ok: true, reason: `+1 ${slotId}.` };
}

/** Every hazard within labelling range of the ship, nearest first. */
export function threatsNear(state, maxDist) {
  const ship = state.ship;
  const out = [];
  for (const hazard of state.hazards) {
    const dist = distance2D(ship.x, ship.z, hazard.x, hazard.z);
    if (dist < maxDist) out.push({ name: hazard.def.name, counter: hazard.def.counter, dist, x: hazard.x, z: hazard.z, color: hazard.def.color });
  }
  // The storm front itself is a threat with a distance, while it is closing in.
  if (state.stormActive) {
    const fromStar = Math.hypot(ship.x, ship.z);
    out.push({
      name: 'SOLAR STORM', counter: 'Land or dock — the front eats exposed hull.',
      dist: Math.max(0, state.stormFront - fromStar), x: ship.x, z: ship.z, color: '#ff7a3c',
    });
  }
  out.sort((a, b) => a.dist - b.dist);
  return out;
}
