// Default joystick mapping for the Logitech Extreme 3D Pro, and the rules for
// merging a saved (learned) mapping over it. Control settings, not physics.
//
// Adapted from Dawn Patrol (WW1) with the product owner's approval (DECISIONS D33). The axis
// numbers were checked on the product owner's own stick in Dawn Patrol: twist handle = axis 5,
// throttle slider = axis 6, hat = axis 9. The F2 joystick screen shows the real numbers and
// "Learn" changes any of them.
//
// Axis and button numbers are the Gamepad API's raw numbers (0-based); the stick prints its
// buttons 1-based (trigger = 1).

export const STORE_KEY = 'groundAttack1944.joystick';

// Bumped when a default changes, so a saved copy of an old default can be replaced.
export const MAPPING_VERSION = 1;

export const DEFAULT_MAPPING = {
  axes: {
    roll: { index: 0, invert: false, deadzone: 0.05 }, // stick left-right
    pitch: { index: 1, invert: false, deadzone: 0.05 }, // stick forward-back (raw +1 = stick back = pull)
    yaw: { index: 5, invert: false, deadzone: 0.12 }, // twist handle (axis 5 on the real stick); wider dead zone, it is noisy
    throttle: { index: 6, invert: true }, // slider (axis 6 on the real stick); raw -1 with the slider pushed forward = full throttle
  },
  expo: 0.3, // 0 = straight response, 1 = very gentle near the centre
  // How the 8-way hat is reported: 'axis' (one axis with 8 values), 'axes2'
  // (an x axis and a y axis) or 'buttons' (four buttons).
  hat: { type: 'axis', index: 9 },
  // Buttons are 0-based here; the stick prints them 1-based (trigger = 1). null = no button.
  // fire, trimDown and trimUp work while held; the rest are the keyboard's one-shot commands
  // (src/input/bindings.js) and do the same thing.
  buttons: {
    fire: 0, // 1 trigger (held; guns come in Phase 5)
    view: 1, // 2 thumb: change view (Phase 2 part B)
    trimDown: 2, // 3 elevator trim nose down (held)
    trimUp: 3, // 4 elevator trim nose up (held)
    power: 4, // 5 power: normal → emergency → boost (MW 50, water injection, increased boost)
    flaps: 5, // 6 flaps one step
    gear: 6, // 7 undercarriage up / down
    diveFlaps: 7, // 8 P-47 dive-recovery flaps
    cooling: 8, // 9 radiator / cowl flaps
    restart: 9, // 10 restart
    rudderTrimLeft: 10, // 11 rudder trim left (held)
    rudderTrimRight: 11, // 12 rudder trim right (held)
    pause: null,
    readout: null,
  },
};

// Buttons that work while held (the others act once per press).
export const HELD_BUTTONS = new Set(['fire', 'trimDown', 'trimUp', 'rudderTrimLeft', 'rudderTrimRight']);

export const BUTTON_LABELS = {
  fire: 'Fire',
  view: 'Change view',
  trimDown: 'Elevator trim nose down',
  trimUp: 'Elevator trim nose up',
  power: 'Power: emergency / boost',
  flaps: 'Flaps one step',
  gear: 'Undercarriage',
  diveFlaps: 'Dive-recovery flaps (P-47)',
  cooling: 'Radiator / cowl flaps',
  restart: 'Restart',
  rudderTrimLeft: 'Rudder trim left',
  rudderTrimRight: 'Rudder trim right',
  pause: 'Pause',
  readout: 'Flight-data readout',
};

const num = (v, fallback, lo, hi) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : fallback);
const index = (v, fallback) => (Number.isInteger(v) && v >= 0 && v < 64 ? v : fallback);

// Give button `i` (or null) to `action`. A button does one thing only, so it is taken from
// wherever it was. Returns the action that lost it, or null. Changes the mapping in place.
export function assignButton(mapping, action, i) {
  let moved = null;
  if (i !== null) {
    for (const [name, b] of Object.entries(mapping.buttons)) {
      if (b === i && name !== action) {
        mapping.buttons[name] = null;
        moved = name;
      }
    }
  }
  mapping.buttons[action] = i;
  return moved;
}

// Merge a saved mapping over the defaults, ignoring anything malformed so a
// corrupt saved value can never break the controls.
export function mergeMapping(saved) {
  const d = DEFAULT_MAPPING;
  const s = saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
  const axes = {};
  for (const name of Object.keys(d.axes)) {
    const a = s.axes?.[name] ?? {};
    axes[name] = {
      index: index(a.index, d.axes[name].index),
      invert: typeof a.invert === 'boolean' ? a.invert : d.axes[name].invert,
    };
    if ('deadzone' in d.axes[name]) axes[name].deadzone = num(a.deadzone, d.axes[name].deadzone, 0, 0.5);
  }
  // Buttons. The player's own choices first (null = deliberately unassigned), then the
  // defaults for the rest where the button is still free: a button does one thing only.
  const mine = { ...(s.buttons && typeof s.buttons === 'object' && !Array.isArray(s.buttons) ? s.buttons : {}) };
  const buttons = {};
  const used = new Set();
  for (const name of Object.keys(d.buttons)) {
    if (mine[name] === null) buttons[name] = null;
    else if (index(mine[name], null) !== null && !used.has(mine[name])) {
      buttons[name] = mine[name];
      used.add(mine[name]);
    }
  }
  for (const name of Object.keys(d.buttons)) {
    if (name in buttons) continue;
    const v = d.buttons[name];
    buttons[name] = v !== null && !used.has(v) ? v : null;
    if (buttons[name] !== null) used.add(v);
  }
  const ordered = Object.fromEntries(Object.keys(d.buttons).map((name) => [name, buttons[name]]));
  return { version: MAPPING_VERSION, axes, expo: num(s.expo, d.expo, 0, 1), hat: mergeHat(s.hat), buttons: ordered };
}

function mergeHat(h) {
  const d = DEFAULT_MAPPING.hat;
  if (h?.type === 'axis') return { type: 'axis', index: index(h.index, d.index) };
  if (h?.type === 'axes2') return { type: 'axes2', x: index(h.x, 4), y: index(h.y, 5) };
  if (h?.type === 'buttons') return { type: 'buttons', up: index(h.up, 12), down: index(h.down, 13), left: index(h.left, 14), right: index(h.right, 15) };
  return { ...d };
}
