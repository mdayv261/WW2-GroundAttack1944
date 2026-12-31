// Joystick support through the Gamepad API (Logitech Extreme 3D Pro): stick, twist rudder, throttle
// slider, the hat (to look around, Phase 2 part B) and buttons.
//
// Adapted from Battle of Britain 1940 (src/input/joystick.js) with the product owner's approval (D35),
// replacing the Dawn Patrol joystick code of D33. Kept from Battle of Britain:
//   - the mapping is editable in the joystick panel (J or F2) and kept in this browser's storage;
//   - the throttle slider only takes over after it is first moved in each flight, so a parked slider
//     does not snap the throttle away from the start's setting;
//   - neutral calibration: an axis that does not read 0 when centred (the product owner's twist read
//     0.15 hands off) can have its centre set in the panel, for axes 0-5. It then reads 0 there and
//     still reaches ±1 at full travel each way;
//   - sensitivity: roll, pitch and rudder each have a response curve, output = sign(x)·|x|^k after the
//     dead zone. Full stick always gives full control;
//   - dead zone: each flight axis has its own band around neutral that gives no input (5% unless
//     chosen); outside it the travel is stretched, so full stick still gives full control.
// Changed for this game: the storage key, the WW2 button list, and reading() returns the joystick's
// reading for the input mapper (src/input/inputMapper.js) instead of writing Battle of Britain's input.

import { clamp } from '../core/math3.js';

const STORAGE_KEY = 'groundAttack1944.joystick';
const DEADZONE = 0.05; // the default dead zone
export const DEADZONES = [0.05, 0.1, 0.15, 0.2, 0.25, 0.3]; // dead zone choices for the flight axes
export const CALIBRATED_AXES = [0, 1, 2, 3, 4, 5]; // the stick, twist and spare axes; not the slider (6) or hat (9)
// Sensitivity choices for the flight-control axes: the curve's exponent k (feel choices, not aircraft data).
export const SENSITIVITIES = [['Very high', 0.6], ['High', 0.8], ['Normal', 1], ['Low', 1.5], ['Lower', 2], ['Lowest', 2.5]];
export const FLIGHT_AXES = ['roll', 'pitch', 'yaw'];
const SLIDER_MOVE = 0.05; // the slider takes over the throttle once moved this far (of its -1..1 range)

// The product owner's Extreme 3D Pro in Chrome on macOS, as set in Battle of Britain's panel: stick X axis 0,
// stick Y axis 1, twist axis 5, throttle slider axis 6 (reversed), hat axis 9. Buttons are numbered from 0
// here, one less than the number printed on the stick (and shown in the panel). Battle of Britain's layout
// (product owner, 29 Dec 2026): trigger 1 machine guns, thumb 2 cannon, trim nose up 3, flaps up 4, trim
// nose down 5 (trim tab up; swapped from Battle of Britain at the product owner's request, 30 Dec 2026), flaps down 6, view 10, undercarriage 11, brakes 12. WW2-only commands: power / MW 50 on 7 and the
// P-47 dive flaps on 9; button 8 is kept free (bail-out in Battle of Britain). -1 = unassigned.
export const MAPPING_VERSION = 2; // 2: trim buttons swapped (nose down on 5, nose up on 3)
export const DEFAULT_MAPPING = {
  version: MAPPING_VERSION,
  roll: { axis: 0, invert: false, curve: 1, deadzone: DEADZONE },
  pitch: { axis: 1, invert: false, curve: 1, deadzone: DEADZONE }, // pulling back gives +1 on this axis
  yaw: { axis: 5, invert: false, curve: 1, deadzone: DEADZONE },
  throttle: { axis: 6, invert: true },
  hat: { axis: 9 },
  buttons: {
    fireMg: 0, fireCannon: 1, trimUp: 2, flapsUp: 3, trimDown: 4, flapsDown: 5, power: 6, diveFlaps: 8,
    view: 9, gear: 10, brake: 11, cooling: -1, rudderTrimLeft: -1, rudderTrimRight: -1, restart: -1,
    engineSelect: -1, engineRun: -1, feather: -1, brakeLeft: -1, brakeRight: -1, map: -1, autopilot: -1,
    releaseBombs: 7, fireRockets: -1, fireSalvo: -1, jettison: -1, // Phase 5: bombs on the free button 8
    labels: -1, // place names on / off (D56)
    nextTarget: -1, // target view: next target (Part B)
  },
  centres: {}, // the reading of each calibrated axis at its neutral, by axis number
};

/** Commands that work while their button is held; the others act once per press. */
export const HELD_BUTTONS = new Set(['fireMg', 'fireCannon', 'trimUp', 'trimDown', 'brake', 'brakeLeft', 'brakeRight', 'rudderTrimLeft', 'rudderTrimRight']);

/**
 * A raw axis reading made to read 0 at its centre c: each side is stretched separately, so full travel still
 * reaches -1 and +1.
 */
export function centred(v, c = 0) {
  if (!c) return v;
  return v >= c ? (v - c) / (1 - c) : (v - c) / (1 + c);
}

/**
 * Direction of a hat reported as one axis: -1 is up, then each step of 2/7 turns 45 degrees clockwise;
 * values beyond about 1.1 mean the hat is centred. Returns 0 (up) to 7 (up-left), or null.
 */
export function hatDirection(v) {
  if (v === undefined || Math.abs(v) > 1.1) return null;
  return ((Math.round((v + 1) * 3.5) % 8) + 8) % 8;
}

/**
 * Version 2 swapped the trim buttons (nose down on 5, nose up on 3). A copy saved earlier with the old
 * defaults (nose down 3, nose up 5) is swapped too; buttons the owner moved himself are left alone.
 */
export function migrateTrimButtons(buttons, savedVersion) {
  if (savedVersion < 2 && buttons.trimDown === 2 && buttons.trimUp === 4) {
    buttons.trimDown = 4;
    buttons.trimUp = 2;
  }
  return buttons;
}

function loadMapping() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && saved.roll && saved.pitch && saved.yaw && saved.throttle) {
      const mapping = { ...structuredClone(DEFAULT_MAPPING), ...saved };
      // Buttons added to the defaults since this copy was saved start at their default, or unassigned (-1)
      // if the owner already uses that number for something else.
      const taken = new Set(Object.values(saved.buttons ?? {}));
      const added = Object.entries(DEFAULT_MAPPING.buttons).filter(([key]) => !(key in (saved.buttons ?? {})))
        .map(([key, b]) => [key, taken.has(b) ? -1 : b]);
      mapping.buttons = { ...Object.fromEntries(added), ...saved.buttons };
      migrateTrimButtons(mapping.buttons, saved.version ?? 1);
      mapping.version = MAPPING_VERSION;
      return mapping;
    }
  } catch {
    // storage blocked or corrupt: use the defaults
  }
  return structuredClone(DEFAULT_MAPPING);
}

/**
 * The joystick among the connected devices: the Logitech stick by name first, then any device with at least four
 * axes, then the first. Battle of Britain took the first device; on the product owner's Mac that is the receiver
 * of a Keychron keyboard ("Keychron Link"), which Chrome also lists as a gamepad (found 29 Dec 2026).
 */
export function choosePad(pads) {
  const list = [...(pads ?? [])].filter((p) => p && p.connected !== false);
  return list.find((p) => /extreme 3d|logitech|joystick/i.test(p.id ?? ''))
    ?? list.find((p) => (p.axes?.length ?? 0) >= 4)
    ?? list[0] ?? null;
}

/** An axis reading with a dead zone of `dz` about its neutral: 0 inside, the rest of the travel stretched to ±1. */
export const shape = (v, dz = DEADZONE) => (Math.abs(v) < dz ? 0 : Math.sign(v) * ((Math.abs(v) - dz) / (1 - dz)));

/** A flight-control input (-1 to 1, after the dead zone) through the sensitivity curve of exponent k. */
export const sensitivity = (v, k = 1) => Math.sign(v) * Math.abs(v) ** k;

export class Joystick {
  constructor() {
    this.mapping = loadMapping();
    this.pad = null;
    this.throttleLive = false;
    this.throttleStart = null;
    this.wasPressed = {};
    this.output = { roll: 0, pitch: 0, yaw: 0 }; // what the flight controls last received, for the panel
    // Chrome shows a joystick only after a button press or stick movement while the page is listening for
    // gamepads: listen from the start, so a press on any screen connects it.
    if (typeof window !== 'undefined') window.addEventListener('gamepadconnected', () => this.poll());
  }

  /** "Logitech Extreme 3D Pro connected", or how to connect one. */
  status() {
    const pad = this.poll();
    if (!pad) return 'Joystick: none seen yet. Press a joystick button to connect it.';
    return `Joystick: ${pad.id.replace(/\s*\(.*$/, '')} connected.`;
  }

  saveMapping() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.mapping));
    } catch {
      // storage blocked: the mapping lasts for this visit only
    }
  }

  /** The joystick among the connected gamepads, refreshed each frame (Chrome hands out snapshots). */
  poll() {
    const pads = typeof navigator !== 'undefined' && navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : [];
    const pad = choosePad(pads);
    if (!pad) {
      this.pad = null;
      this.throttleLive = false;
      this.throttleStart = null;
      return null;
    }
    this.pad = pad;
    return pad;
  }

  /** A raw axis's reading, calibrated to its stored neutral. */
  axis(i) {
    const v = this.pad?.axes[i] ?? 0;
    return CALIBRATED_AXES.includes(i) ? centred(v, this.mapping.centres?.[i]) : v;
  }

  read(name) {
    const m = this.mapping[name];
    const v = this.axis(m.axis);
    return m.invert ? -v : v;
  }

  /** Takes an axis's present reading (hands off) as its neutral, and saves it (kept within ±0.9, so each side
   * keeps some travel to stretch). */
  setCentre(i) {
    const v = this.pad?.axes[i];
    if (v === undefined || !CALIBRATED_AXES.includes(i)) return;
    this.mapping.centres = { ...this.mapping.centres, [i]: Math.max(-0.9, Math.min(0.9, v)) };
    this.saveMapping();
  }

  /** Removes every stored neutral, and saves. */
  clearCentres() {
    this.mapping.centres = {};
    this.saveMapping();
  }

  /** True while a mapped button is held. */
  held(name) {
    return !!this.pad?.buttons[this.mapping.buttons[name]]?.pressed;
  }

  /** True once for each press of a mapped button. */
  pressed(name) {
    const now = this.held(name);
    const was = this.wasPressed[name];
    this.wasPressed[name] = now;
    return now && !was;
  }

  /**
   * The joystick's reading for this frame, for the input mapper, or null with no joystick:
   * { pull, roll, yaw (-1..1 after dead zone and sensitivity), throttle (0..1 once the slider has moved this
   * flight, else null), held (Set of held commands), pressedNow (one-shot commands pressed this frame),
   * hat (0-7 or null) }. `flight` identifies the current flight (the ControlInput object): a new flight keeps
   * its own throttle until the slider is moved again.
   */
  reading(flight) {
    if (!this.poll()) return null;
    if (flight !== this.flight) {
      this.flight = flight;
      this.throttleLive = false;
      this.throttleStart = null;
    }
    for (const name of FLIGHT_AXES) {
      const m = this.mapping[name];
      this.output[name] = sensitivity(clamp(shape(this.read(name), m.deadzone ?? DEADZONE), -1, 1), m.curve ?? 1);
    }
    const slider = this.read('throttle');
    if (this.throttleStart === null) this.throttleStart = slider;
    if (Math.abs(slider - this.throttleStart) > SLIDER_MOVE) this.throttleLive = true;
    const held = new Set();
    const pressedNow = [];
    for (const name of Object.keys(this.mapping.buttons)) {
      if (HELD_BUTTONS.has(name)) {
        if (this.held(name)) held.add(name);
      } else if (this.pressed(name)) pressedNow.push(name);
    }
    return {
      pull: this.output.pitch,
      roll: this.output.roll,
      yaw: this.output.yaw,
      throttle: this.throttleLive ? clamp((slider + 1) / 2, 0, 1) : null,
      held,
      pressedNow,
      hat: hatDirection(this.pad.axes[this.mapping.hat.axis]),
    };
  }
}
