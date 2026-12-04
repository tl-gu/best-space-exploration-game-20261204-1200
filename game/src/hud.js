// The HUD: every panel the player reads — status bars, storm clock, star chart, quests,
// hotbar, discovery log, scan readout, threat labels, floating numbers, banners and the
// title/pause/game-over screens. All DOM, updated from the world state each frame.

import { HOTBAR } from './config.js';
import { landedPanel, scanReadout, threatsNear } from './scan.js';
import { nearestPlanet } from './world.js';

/** Format seconds as M:SS. */
export function formatClock(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  const minutes = Math.floor(total / 60);
  const secs = total % 60;
  return `${minutes}:${String(secs).padStart(2, '0')}`;
}

/** One status bar: label, value, max, and a colour that turns red when low. */
function barHtml(label, value, max, color) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  const low = pct < 25;
  return `<div class="bar-row"><span class="bar-label">${label}</span>
    <div class="bar-track"><div class="bar-fill" style="width:${pct.toFixed(0)}%;background:${low ? '#ff5d5d' : color}"></div></div>
    <span class="bar-num">${Math.ceil(value)} / ${Math.ceil(max)}</span></div>`;
}

/** Create the HUD against the document's overlay elements. */
export function createHud() {
  const el = (id) => document.getElementById(id);
  const refs = {
    status: el('panel-status'), clock: el('panel-clock'), map: el('minimap'),
    mapLabel: el('map-label'), quests: el('panel-quests'), hotbar: el('panel-hotbar'),
    log: el('panel-log'), scan: el('panel-scan'), landed: el('panel-landed'),
    threats: el('threats'), floats: el('floats'), banner: el('banner'),
    prompt: el('prompt'), overlay: el('overlay'), shop: el('shop'), codex: el('codex'),
  };
  let lastLogLength = 0;
  let lastThreatCount = 0;

  function updateStatus(state) {
    const ship = state.ship;
    refs.status.innerHTML = `
      <div class="panel-title">SS STARFALL — ${state.credits} CR</div>
      ${barHtml('HULL', ship.hull, ship.hullMax, '#7dff9e')}
      ${barHtml('FUEL', ship.fuel, ship.fuelMax, '#ffb454')}
      ${barHtml('OXYGEN', ship.oxygen, ship.oxygenMax, '#5eeaff')}
      <div class="status-line">RELICS <b>${state.relicsCharted} / ${state.relicsTotal}</b> &nbsp; SPEED ${ship.speed.toFixed(0)} u/s</div>
      ${ship.sensorBlind > 0 ? '<div class="status-warn">SENSORS BLIND — fly by feel</div>' : ''}`;
  }

  function updateClock(state) {
    const { planet, dist } = nearestPlanet(state);
    const stormText = state.stormActive
      ? '<span class="storm-active">SOLAR STORM ACTIVE</span>'
      : `STORM IN <b>${formatClock(state.stormIn)}</b>`;
    refs.clock.innerHTML = `
      <div class="clock-storm">${stormText}</div>
      <div class="clock-world">NEAR ${planet.name.toUpperCase()} — ${dist.toFixed(0)} u</div>
      <div class="clock-time">MISSION ${formatClock(state.time)} &nbsp;·&nbsp; ${state.credits} CR</div>`;
  }

  function updateQuests(state) {
    refs.quests.innerHTML = '<div class="panel-title">MISSION LOG</div>' + state.quests.map((q) => `
      <div class="quest ${q.done ? 'done' : ''}">${q.done ? '✓' : '○'} ${q.text}
      <span class="quest-count">${Math.min(q.count, q.target)} / ${q.target}</span></div>`).join('');
  }

  function updateHotbar(state) {
    refs.hotbar.innerHTML = HOTBAR.map((slot, i) => {
      const count = state.hotbar[i].count;
      return `<div class="hotbar-slot ${count === 0 ? 'empty' : ''}">
        <span class="hotbar-key">${slot.key}</span>
        <span class="hotbar-name">${slot.name}</span>
        <span class="hotbar-count">×${count}</span></div>`;
    }).join('');
  }

  function updateLog(state) {
    if (state.log.length === lastLogLength) return;
    lastLogLength = state.log.length;
    const lines = state.log.slice(-9).map((entry) => `
      <div class="log-line log-${entry.kind}"><span class="log-time">${formatClock(entry.t)}</span> ${entry.text}</div>`).join('');
    refs.log.innerHTML = `<div class="panel-title">DISCOVERY LOG — ${state.log.length} ENTRIES</div>${lines}`;
  }

  /** Draw the star chart: star, worlds, ship, storm front, hazards and anomalies. */
  function updateMinimap(state) {
    const canvas = refs.map;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const size = canvas.width;
    const scale = size / 1040;
    const centre = size / 2;
    const px = (x) => centre + x * scale;
    const pz = (z) => centre + z * scale;
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = 'rgba(4, 8, 18, 0.9)';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = 'rgba(94, 234, 255, 0.25)';
    ctx.strokeRect(0.5, 0.5, size - 1, size - 1);
    if (state.stormActive) {
      ctx.beginPath();
      ctx.arc(centre, centre, state.stormFront * scale, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 122, 60, 0.8)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.lineWidth = 1;
    }
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath();
    ctx.arc(centre, centre, 3.5, 0, Math.PI * 2);
    ctx.fill();
    for (const planet of state.planets) {
      ctx.fillStyle = planet.css;
      ctx.beginPath();
      ctx.arc(px(planet.x), pz(planet.z), planet.scanned ? 3.4 : 2.4, 0, Math.PI * 2);
      ctx.fill();
      if (planet.relics.some((r) => !r.charted)) {
        ctx.strokeStyle = planet.css;
        ctx.beginPath();
        ctx.arc(px(planet.x), pz(planet.z), 5.5, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    for (const anomaly of state.anomalies) {
      if (anomaly.triggered) continue;
      ctx.fillStyle = anomaly.kind === 'boon' ? '#7dff9e' : '#ff5d5d';
      ctx.fillRect(px(anomaly.x) - 1.5, pz(anomaly.z) - 1.5, 3, 3);
    }
    const ship = state.ship;
    ctx.save();
    ctx.translate(px(ship.x), pz(ship.z));
    ctx.rotate(Math.atan2(ship.vz, ship.vx));
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(6, 0);
    ctx.lineTo(-4, -4);
    ctx.lineTo(-4, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    const target = state.target >= 0 ? state.planets[state.target] : null;
    refs.mapLabel.textContent = target
      ? `TARGET ${target.name.toUpperCase()} — ${Math.hypot(target.x - ship.x, target.z - ship.z).toFixed(0)} u`
      : 'STAR CHART — HELION SYSTEM';
  }

  /** Threat labels projected onto the screen, nearest five, with their counters. */
  function updateThreats(state, project) {
    const threats = threatsNear(state, 260).slice(0, 5);
    if (threats.length !== lastThreatCount) lastThreatCount = threats.length;
    refs.threats.innerHTML = threats.map((threat) => {
      const p = project(threat.x, threat.z);
      if (!p.visible) return '';
      return `<div class="threat" style="left:${p.x.toFixed(0)}px;top:${p.y.toFixed(0)}px;border-color:${threat.color}">
        <b style="color:${threat.color}">${threat.name} ${threat.dist.toFixed(0)} m</b>
        <span>${threat.counter}</span></div>`;
    }).join('');
  }

  /** Floating damage/scan numbers projected onto the screen. */
  function updateFloats(state, project) {
    refs.floats.innerHTML = state.floats.map((float) => {
      const p = project(float.x, float.z);
      if (!p.visible) return '';
      const color = float.kind === 'bad' ? '#ff5d5d' : float.kind === 'good' ? '#7dff9e' : '#5eeaff';
      return `<div class="float-num" style="left:${p.x.toFixed(0)}px;top:${(p.y - 24).toFixed(0)}px;color:${color};opacity:${Math.min(1, float.life).toFixed(2)}">${float.text}</div>`;
    }).join('');
  }

  function updateScanAndLanded(state) {
    const readout = scanReadout(state);
    refs.scan.innerHTML = `<div class="panel-title">${readout.title}</div>` +
      readout.lines.map((line) => `<div class="scan-line">${line}</div>`).join('') +
      (readout.progress > 0 && readout.progress < 1
        ? `<div class="bar-track"><div class="bar-fill" style="width:${(readout.progress * 100).toFixed(0)}%;background:#5eeaff"></div></div>` : '');
    const landed = landedPanel(state);
    if (landed) {
      const relicLines = landed.relics.map((r) => `<div class="relic-line ${r.charted ? 'done' : ''}">${r.charted ? '✓' : '○'} ${r.name}</div>`).join('');
      refs.landed.style.display = 'block';
      refs.landed.innerHTML = `<div class="panel-title">SURFACE — ${landed.world.toUpperCase()}</div>
        <div class="scan-line">${landed.flavor}</div>
        <div class="scan-line">FUEL LEFT ${landed.resources.fuel} · O2 ${landed.resources.oxygen} · SALVAGE ${landed.resources.salvage} CR</div>
        ${relicLines}
        <div class="scan-line">${landed.nextRelic ? `F — chart ${landed.nextRelic}` : 'All relics here are charted.'} &nbsp; H — harvest</div>
        ${landed.charting ? `<div class="bar-track"><div class="bar-fill" style="width:${(landed.chartProgress * 100).toFixed(0)}%;background:#ffd76a"></div></div>` : ''}
        ${landed.harvesting ? `<div class="bar-track"><div class="bar-fill" style="width:${(landed.harvestProgress * 100).toFixed(0)}%;background:#7dff9e"></div></div>` : ''}`;
    } else {
      refs.landed.style.display = 'none';
    }
  }

  function updatePrompt(state) {
    const ship = state.ship;
    let text = '';
    if (ship.docked) text = 'U — upgrades & restock · L — undock';
    else if (ship.landed >= 0) text = 'F — chart relic · H — harvest · L — lift off';
    else {
      const { planet, dist } = nearestPlanet(state);
      if (dist < 14 && ship.speed < 14) text = `L — dock at the Home Beacon`;
      else if (planet && dist < planet.radius * 1.9 && ship.speed < 14) text = `L — land on ${planet.name}`;
      else if (planet && dist < 95 + planet.radius) text = `E — scan ${planet.name}`;
      else if (state.autopilot >= 0) text = `Autopilot to ${state.planets[state.autopilot].name} — T to cancel`;
      else text = 'T — autopilot to nearest world · Tab — cycle target';
    }
    refs.prompt.textContent = text;
  }

  function updateBanner(state) {
    if (state.bannerLife > 0 && state.banner) {
      refs.banner.style.opacity = Math.min(1, state.bannerLife).toFixed(2);
      refs.banner.textContent = state.banner;
    } else {
      refs.banner.style.opacity = '0';
    }
  }

  return {
    refs,
    /** Refresh every panel from the live state; `project` maps world x/z to screen pixels. */
    update(state, project) {
      updateStatus(state);
      updateClock(state);
      updateQuests(state);
      updateHotbar(state);
      updateLog(state);
      updateMinimap(state);
      updateThreats(state, project);
      updateFloats(state, project);
      updateScanAndLanded(state);
      updatePrompt(state);
      updateBanner(state);
    },
    /** Show or hide the shop side panel; main.js renders its rows into it. */
    setShopOpen(open, html) {
      refs.shop.style.display = open ? 'block' : 'none';
      if (open && html !== undefined) refs.shop.innerHTML = html;
    },
    setCodexOpen(open) {
      refs.codex.style.display = open ? 'block' : 'none';
    },
  };
}
