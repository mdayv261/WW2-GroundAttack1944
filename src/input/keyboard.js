// Keyboard: which keys are held, and one-shot key presses turned into actions. The input mapper
// (inputMapper.js) turns held keys into stick movement and merges them with the joystick.
// Keys typed into a text box or menu are ignored, so filling in the test panel does not fly the
// aircraft.

/** Held keys for each control axis: [keys for -1, keys for +1]. */
export const AXIS_KEYS = {
  pitch: [['ArrowUp', 'KeyW'], ['ArrowDown', 'KeyS']], // +1 = stick back (nose up)
  roll: [['ArrowLeft', 'KeyA'], ['ArrowRight', 'KeyD']],
  yaw: [['KeyZ'], ['KeyX']],
  throttle: [['Minus', 'NumpadSubtract'], ['Equal', 'NumpadAdd']],
  pitchTrim: [['BracketLeft'], ['BracketRight']],
  rudderTrim: [['Comma'], ['Period']],
  brake: [[], ['Space']], // wheel brakes, held (Phase 2 part B)
  brakeLeft: [[], ['KeyU']], // left wheel brake alone, held (D41)
  brakeRight: [[], ['KeyI']], // right wheel brake alone, held
  fireMg: [[], ['Enter']], // all guns, held (Phase 5)
  fireCannon: [[], ['Enter']],
};

/** One-shot keys held with Shift, and their actions (D48). */
export const SHIFT_KEY_ACTIONS = {
  KeyF: 'flapsUp',
  KeyT: 'fireSalvo',
  Tab: 'hideTarget',
};

/** One-shot keys and the action each one triggers (see actions.js). */
export const KEY_ACTIONS = {
  KeyE: 'power',
  KeyF: 'flapsDown',
  KeyG: 'gear',
  KeyB: 'diveFlaps',
  KeyC: 'cooling',
  KeyR: 'restart',
  KeyP: 'pause',
  KeyV: 'view',
  KeyK: 'engineSelect',
  KeyL: 'engineRun',
  KeyN: 'feather',
  KeyM: 'map',
  KeyH: 'autopilot',
  KeyJ: 'joystickPanel',
  KeyQ: 'releaseBombs',
  KeyT: 'fireRockets',
  KeyY: 'jettison',
  KeyO: 'labels',
  Tab: 'nextTarget',
  Semicolon: 'sound',
  F2: 'joystickPanel',
  F3: 'readout',
};

export const KEY_HELP = [
  ['↑ / W', 'stick forward (nose down)'],
  ['↓ / S', 'stick back (nose up)'],
  ['← → / A D', 'roll'],
  ['Z / X', 'rudder left / right'],
  ['+ / −', 'throttle'],
  ['E', 'power: normal → emergency → boost (MW 50 / water)'],
  ['[ / ]', 'elevator trim nose down / up'],
  [', / .', 'rudder trim left / right'],
  ['F / Shift+F', 'flaps down / up one step (10°; Fw 190: up, take-off, landing)'],
  ['G', 'undercarriage'],
  ['B', 'dive-recovery flaps (P-47)'],
  ['C', 'radiator / cowl flaps'],
  ['Space', 'wheel brakes (hold; rudder steers the braking)'],
  ['U / I', 'left / right wheel brake alone (hold)'],
  ['V', 'view: cockpit → chase → free look (drag with the mouse)'],
  ['K', 'twins and jet: throttle moves both engines → left → right'],
  ['L', 'stop or start the selected engines (jet: relight below 4 km, about 300 km/h)'],
  ['N', 'feather or unfeather the selected propeller (twins)'],
  ['M', 'map of the whole area (drag, wheel to zoom, C centres on you)'],
  ['O', 'place names on / off: towns and airfields within 10 miles (not historical)'],
  [';', 'sound on / off (volume on the panel)'],
  ['Tab / Shift+Tab', 'mark the next ground target (name, distance, arrow) / hide the marker; V has a target view'],
  ['H', 'autopilot on / off: holds the present heading and height (not historical; a firm stick movement takes over)'],
  ['Enter', 'fire all guns (hold; joystick: trigger machine guns, thumb button cannon)'],
  ['Q', 'release bombs'],
  ['T / Shift+T', 'fire rockets: a pair / all at once'],
  ['Y', 'jettison bombs and rocket launchers (bombs fall unarmed)'],
  ['R', 'restart'],
  ['P', 'pause'],
  ['J / F2', 'joystick screen'],
  ['F3', 'flight data'],
];

const isTyping = (target) => {
  const tag = target?.tagName;
  return tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || target?.isContentEditable;
};

export function createKeyboard(target = window) {
  const down = new Set();
  const pressed = [];
  target.addEventListener('keydown', (e) => {
    if (isTyping(e.target)) return;
    if (e.code.startsWith('Arrow') || e.code === 'F2' || e.code === 'F3' || e.code === 'Space' || e.code === 'Enter' || e.code === 'Tab') e.preventDefault();
    if (e.repeat) return;
    down.add(e.code);
    const action = (e.shiftKey && SHIFT_KEY_ACTIONS[e.code]) || KEY_ACTIONS[e.code];
    if (action) pressed.push(action);
  });
  target.addEventListener('keyup', (e) => down.delete(e.code));
  target.addEventListener('blur', () => down.clear());

  return {
    /** -1, 0 or +1 for an axis from AXIS_KEYS. */
    axis(name) {
      const [neg, pos] = AXIS_KEYS[name];
      return (pos.some((k) => down.has(k)) ? 1 : 0) - (neg.some((k) => down.has(k)) ? 1 : 0);
    },
    /** One-shot actions pressed since the last call. */
    takeActions: () => pressed.splice(0),
  };
}
