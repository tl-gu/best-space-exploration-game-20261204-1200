// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps, the renderer paints what is there and the HUD reads the state. The game moves
// between five screens: title, play, paused, game over and victory.
//
// ?seed=N fixes the system. ?shot=cover|scan|landing|storm (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady.

import { BEST_KEY, HOTBAR, STEP } from './config.js';
import { createRandom } from './random.js';
import {
  EVENT_ANOMALY, EVENT_CRASH, EVENT_OVER, EVENT_RELIC, EVENT_SCAN_DONE,
  EVENT_SLINGSHOT, EVENT_WIN, createWorld, resetWorld, stepWorld,
} from './world.js';
import {
  ACTION_CODEX, ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE,
  ACTION_SHOP, CONTROLS_HELP, createInput,
} from './input.js';
import {
  SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN, createRenderer,
} from './render.js';
import { createHud, formatClock } from './hud.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';
import { buyHotbar, buyUpgrade, shopList } from './scan.js';
import { HAZARDS } from './data.js';

/** The longest frame the loop catches up on; a longer stall is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed), seed);
const renderer = createRenderer(canvas, world.state);
const hud = createHud();
const audio = createAudio();

/** The hook, in one sentence, as the title screen states it. */
const HOOK = 'Cross the system on gravity slingshots — fuel is only for course corrections — scanning and landing on worlds to chart 40 relics before the solar storm arrives.';

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off: the best chart then lasts this visit only.
  }
}

/** The overlay screens: title, paused, game over and victory. */
function overlayHtml(screen, state, best) {
  if (screen === SCREEN_TITLE) {
    return `<div class="overlay-card">
      <div class="overlay-kicker">MAKE.FUN — BEST SPACE EXPLORATION GAME</div>
      <h1>STARFALL<br>FRONTIER</h1>
      <div class="overlay-sub">12 Worlds · 40 Relics · 18 Anomalies · 8 Upgrades · 24 Achievements · 8 Hazards</div>
      <p class="overlay-hook">${HOOK}</p>
      <div class="overlay-controls">${CONTROLS_HELP.map(([key, desc]) => `<div><b>${key}</b> ${desc}</div>`).join('')}</div>
      <button class="overlay-button" data-action="start">LAUNCH — PRESS SPACE OR CLICK</button>
      ${best > 0 ? `<div class="overlay-best">Best chart so far: ${best} / 40 relics</div>` : ''}
      <div class="overlay-foot">Fuel is for corrections. The planets do the travelling. The storm does not wait.</div>
    </div>`;
  }
  if (screen === SCREEN_PAUSED) {
    return `<div class="overlay-card"><h1>PAUSED</h1>
      <p class="overlay-hook">The storm waits for no one — but it waits for you.</p>
      <button class="overlay-button" data-action="resume">RESUME — PRESS P</button></div>`;
  }
  if (screen === SCREEN_OVER) {
    const reason = state.over?.reason ?? 'hull';
    const reasonText = {
      hull: 'Hull breach. The ship came apart among the stars.',
      oxygen: 'Oxygen depleted. The crew never woke up.',
      adrift: 'Adrift. Out of fuel, out of road, out of luck.',
    }[reason];
    return `<div class="overlay-card"><h1>LOST IN THE DARK</h1>
      <p class="overlay-hook">${reasonText}</p>
      <div class="overlay-stats">Relics charted: <b>${state.relicsCharted} / 40</b> · Worlds scanned: <b>${state.planets.filter((p) => p.scanned).length} / 12</b><br>
      Slingshots: <b>${state.stats.slingshots}</b> · Mission time: <b>${formatClock(state.time)}</b></div>
      <button class="overlay-button" data-action="start">FLY AGAIN — PRESS SPACE</button></div>`;
  }
  if (screen === SCREEN_WIN) {
    return `<div class="overlay-card"><h1>CHART COMPLETE</h1>
      <p class="overlay-hook">All 40 relics charted. The frontier is mapped, and the Starfall brings it home.</p>
      <div class="overlay-stats">Relics: <b>40 / 40</b> · Worlds scanned: <b>${state.planets.filter((p) => p.scanned).length} / 12</b><br>
      Slingshots: <b>${state.stats.slingshots}</b> · Mission time: <b>${formatClock(state.time)}</b> · Credits: <b>${state.credits}</b></div>
      <button class="overlay-button" data-action="start">FLY AGAIN — PRESS SPACE</button></div>`;
  }
  return '';
}

/** The beacon shop panel, rendered from the live state. */
function shopHtml(state) {
  const rows = shopList(state).map((upgrade) => `
    <div class="shop-row ${upgrade.owned ? 'owned' : ''} ${!upgrade.owned && !upgrade.afford ? 'poor' : ''}">
      <div><b>${upgrade.name}</b> — ${upgrade.desc}</div>
      <button data-upgrade="${upgrade.id}" ${upgrade.owned || !upgrade.afford ? 'disabled' : ''}>
        ${upgrade.owned ? 'INSTALLED' : `${upgrade.cost} CR`}</button>
    </div>`).join('');
  const restock = HOTBAR.map((slot, i) => `
    <div class="shop-row">
      <div><b>${slot.name}</b> — ×${state.hotbar[i].count} held</div>
      <button data-restock="${slot.id}" ${state.credits < slot.cost ? 'disabled' : ''}>${slot.cost} CR</button>
    </div>`).join('');
  return `<div class="panel-title">HOME BEACON — UPGRADES &amp; RESTOCK (${state.credits} CR)</div>
    ${rows}<div class="panel-title">RESTOCK</div>${restock}
    <div class="scan-line">U or click outside to close. Fuel and oxygen refill free while docked.</div>`;
}

/** The hazard codex: every danger with its rule and its counter. */
function codexHtml() {
  return `<div class="panel-title">HAZARD CODEX — 8 DANGERS OF THE HELION SYSTEM</div>` +
    HAZARDS.map((hazard) => `
    <div class="codex-row"><b style="color:${hazard.color}">${hazard.name}</b>
    <div>RULE — ${hazard.rule}</div>
    <div>COUNTER — ${hazard.counter}</div></div>`).join('') +
    `<div class="scan-line">C to close.</div>`;
}

function runShot(name) {
  const scene = stageShot(name, world, seed);
  renderer.rebuild(world.state);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, STEP, 480);
    hud.update(world.state, renderer.project);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, (clickX, clickY) => {
    // Clicking the sky sets the autopilot to the world nearest the click.
    const ground = renderer.screenToGround(clickX, clickY);
    if (!ground || world.state.ship.landed >= 0 || world.state.ship.docked) return;
    let best = null;
    let bestDist = Infinity;
    for (const planet of world.state.planets) {
      const dist = Math.hypot(planet.x - ground.x, planet.z - ground.z);
      if (dist < bestDist) { bestDist = dist; best = planet; }
    }
    if (best && bestDist < 60) {
      world.state.autopilot = best.index;
      world.state.target = best.index;
    }
  });
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let shopOpen = false;
  let codexOpen = false;
  let lastStormActive = false;
  /** One-shot actions handleActions took this frame but the world still has to see. */
  let pendingActions = 0;

  function announce(message) {
    status.textContent = message;
  }

  function showOverlay() {
    const overlay = document.getElementById('overlay');
    overlay.innerHTML = overlayHtml(screen, world.state, best);
    overlay.style.display = screen === SCREEN_PLAY ? 'none' : 'flex';
  }

  function refreshShop() {
    if (shopOpen) hud.setShopOpen(true, shopHtml(world.state));
  }

  function startGame() {
    audio.ensure();
    resetWorld(world, createRandom(seed));
    renderer.rebuild(world.state);
    screen = SCREEN_PLAY;
    shopOpen = false;
    codexOpen = false;
    hud.setShopOpen(false);
    hud.setCodexOpen(false);
    showOverlay();
    announce('Playing. Chart 40 relics before the storm arrives.');
  }

  function endGame(won) {
    screen = won ? SCREEN_WIN : SCREEN_OVER;
    if (world.state.relicsCharted > best) {
      best = world.state.relicsCharted;
      saveBest(best);
    }
    showOverlay();
    announce(won ? 'Chart complete. You win.' : `Lost. ${world.state.relicsCharted} relics charted.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    // UI-level actions are handled here; the rest pass through to the world step.
    pendingActions = actions & ~(ACTION_CONFIRM | ACTION_PAUSE | ACTION_MUTE | ACTION_CODEX | ACTION_SHOP);
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_CONFIRM) {
      audio.ensure();
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER || screen === SCREEN_WIN) startGame();
      else if (screen === SCREEN_PAUSED) { screen = SCREEN_PLAY; showOverlay(); }
      pendingActions = 0;
      return;
    }
    if (screen !== SCREEN_PLAY) { pendingActions = 0; return; }
    if (actions & ACTION_PAUSE) {
      screen = SCREEN_PAUSED;
      showOverlay();
      announce('Paused.');
      pendingActions = 0;
      return;
    }
    if (actions & ACTION_CODEX) {
      codexOpen = !codexOpen;
      hud.setCodexOpen(codexOpen);
      if (codexOpen) document.getElementById('codex').innerHTML = codexHtml();
      pendingActions = 0;
      return;
    }
    if (actions & ACTION_SHOP) {
      if (!world.state.ship.docked) { pendingActions = 0; return; }
      shopOpen = !shopOpen;
      refreshShop();
      if (!shopOpen) hud.setShopOpen(false);
      pendingActions = 0;
    }
  }

  function step() {
    const state = world.state;
    if (screen === SCREEN_TITLE) {
      // Attract mode: only the planets turn behind the title — the storm timer,
      // the fuel and the mission clock all wait for launch.
      for (const planet of state.planets) {
        planet.angle += planet.orbitSpeed * STEP;
        planet.x = Math.cos(planet.angle) * planet.orbitR;
        planet.z = Math.sin(planet.angle) * planet.orbitR;
      }
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    const inputState = {
      thrust: input.thrust(),
      turn: input.turn(),
      actions: pendingActions,
    };
    pendingActions = 0;
    const events = stepWorld(world, STEP, inputState);
    if (events & EVENT_SCAN_DONE) audio.scanDone();
    if (events & EVENT_RELIC) audio.relic();
    if (events & EVENT_SLINGSHOT) audio.slingshot();
    if (events & EVENT_CRASH) audio.crash();
    if (events & EVENT_ANOMALY) audio.anomaly();
    if (state.stormActive && !lastStormActive) audio.alarm();
    lastStormActive = state.stormActive;
    audio.setThrust(state.ship.thrusting ? 1 : 0);
    if (events & EVENT_WIN) {
      audio.win();
      endGame(true);
    } else if (events & EVENT_OVER) {
      audio.lose();
      endGame(false);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, STEP, now / 1000);
    if (screen === SCREEN_PLAY) hud.update(world.state, renderer.project);
  }

  // Shop and overlay buttons are ordinary DOM clicks.
  document.getElementById('shop').addEventListener('click', (event) => {
    const upgradeButton = event.target.closest('[data-upgrade]');
    const restockButton = event.target.closest('[data-restock]');
    if (upgradeButton) {
      const result = buyUpgrade(world.state, upgradeButton.dataset.upgrade);
      if (result.ok) audio.harvest();
      refreshShop();
    } else if (restockButton) {
      const slot = HOTBAR.find((s) => s.id === restockButton.dataset.restock);
      if (slot) {
        const result = buyHotbar(world.state, slot.id, slot.cost);
        if (result.ok) audio.harvest();
        refreshShop();
      }
    }
  });
  document.getElementById('overlay').addEventListener('click', (event) => {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    if (button.dataset.action === 'start') startGame();
    else if (button.dataset.action === 'resume') { screen = SCREEN_PLAY; showOverlay(); }
  });

  // Leaving the tab pauses a running game rather than letting the storm arrive unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      showOverlay();
      announce('Paused.');
    }
  });

  showOverlay();
  document.getElementById('codex').innerHTML = codexHtml();
  announce('Starfall Frontier. Press Space or click to launch.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
