// Keyboard and mouse input: held keys steer every frame, pressed keys queue one-shot
// actions that the world consumes. Also owns the action bit flags the world reads.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_SCAN = 4;
export const ACTION_LAND = 8;
export const ACTION_CHART = 16;
export const ACTION_HARVEST = 32;
export const ACTION_SHOP = 64;
export const ACTION_CODEX = 128;
export const ACTION_MUTE = 256;
export const ACTION_AUTOPILOT = 512;
export const ACTION_TARGET_NEXT = 1024;
export const ACTION_HOTBAR_1 = 2048;
export const ACTION_HOTBAR_2 = 4096;
export const ACTION_HOTBAR_3 = 8192;
export const ACTION_HOTBAR_4 = 16384;

/** Keys that steer the ship while held. */
const THRUST_KEYS = new Set(['KeyW', 'ArrowUp']);
const BRAKE_KEYS = new Set(['KeyS', 'ArrowDown']);
const LEFT_KEYS = new Set(['KeyA', 'ArrowLeft']);
const RIGHT_KEYS = new Set(['KeyD', 'ArrowRight']);

/** Pressed keys and the one-shot action each queues. */
const PRESS_ACTIONS = {
  Space: ACTION_CONFIRM,
  Enter: ACTION_CONFIRM,
  KeyP: ACTION_PAUSE,
  Escape: ACTION_PAUSE,
  KeyE: ACTION_SCAN,
  KeyL: ACTION_LAND,
  KeyF: ACTION_CHART,
  KeyH: ACTION_HARVEST,
  KeyU: ACTION_SHOP,
  KeyC: ACTION_CODEX,
  KeyM: ACTION_MUTE,
  KeyT: ACTION_AUTOPILOT,
  Tab: ACTION_TARGET_NEXT,
  Digit1: ACTION_HOTBAR_1,
  Digit2: ACTION_HOTBAR_2,
  Digit3: ACTION_HOTBAR_3,
  Digit4: ACTION_HOTBAR_4,
};

/**
 * Listen on the window for keys and on the canvas for mouse clicks.
 * `onClick(x, y)` receives canvas pixel coordinates of each click, for targeting.
 */
export function createInput(canvas, onClick) {
  const held = new Set();
  let queued = 0;
  let mouse = { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 };

  function onKeyDown(event) {
    if (event.code === 'Tab') event.preventDefault();
    if (event.repeat) return;
    held.add(event.code);
    const action = PRESS_ACTIONS[event.code];
    if (action !== undefined) queued |= action;
  }

  function onKeyUp(event) {
    held.delete(event.code);
  }

  function onMouseMove(event) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = event.clientX - rect.left;
    mouse.y = event.clientY - rect.top;
  }

  function onMouseDown(event) {
    const rect = canvas.getBoundingClientRect();
    mouse.clickX = event.clientX - rect.left;
    mouse.clickY = event.clientY - rect.top;
    mouse.clicked = true;
    if (onClick) onClick(mouse.clickX, mouse.clickY);
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);

  return {
    /** -1, 0 or 1: brake, coast or thrust this frame. */
    thrust() {
      let value = 0;
      for (const key of THRUST_KEYS) if (held.has(key)) value += 1;
      for (const key of BRAKE_KEYS) if (held.has(key)) value -= 1;
      return value;
    },
    /** -1, 0 or 1: turn left, hold, or turn right this frame. */
    turn() {
      let value = 0;
      for (const key of LEFT_KEYS) if (held.has(key)) value -= 1;
      for (const key of RIGHT_KEYS) if (held.has(key)) value += 1;
      return value;
    },
    /** Take and clear the queued one-shot actions. */
    takeActions() {
      const taken = queued;
      queued = 0;
      return taken;
    },
    /** The mouse position in canvas pixels, and whether it just clicked. */
    pointer() {
      const clicked = mouse.clicked;
      mouse.clicked = false;
      return { x: mouse.x, y: mouse.y, clicked, clickX: mouse.clickX, clickY: mouse.clickY };
    },
    /** Stop listening (used when the game is torn down in tests). */
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('mousemove', onMouseMove);
      canvas.removeEventListener('mousedown', onMouseDown);
    },
  };
}

/** Short control lines for the title screen and the help panel. */
export const CONTROLS_HELP = [
  ['W / ↑', 'Thrust (burns fuel — slingshots are free)'],
  ['S / ↓', 'Retro brake'],
  ['A D / ← →', 'Turn'],
  ['E', 'Scan nearest world'],
  ['L', 'Land / take off / dock'],
  ['F', 'Chart a relic (landed)'],
  ['H', 'Harvest (landed)'],
  ['T', 'Autopilot to nearest world'],
  ['Tab', 'Cycle target world'],
  ['1–4', 'Use hotbar item'],
  ['U', 'Upgrade shop (docked)'],
  ['C', 'Hazard codex'],
  ['P / Esc', 'Pause'],
  ['Click', 'Set autopilot target'],
];
