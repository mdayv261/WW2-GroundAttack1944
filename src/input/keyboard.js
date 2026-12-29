// Phase 1 keyboard controls (Phase 2 adds the joystick and rebinding). Fills a ControlInput.
// Held keys move the stick and rudder smoothly towards full travel and back to centre when
// released, so keyboard flying is not all-or-nothing.

import { POWER } from '../core/controlInput.js';
import { clamp } from '../core/math3.js';

const STICK_RATE = 2.5; // full travel per second while a key is held
const CENTRE_RATE = 4; // return to centre per second
const THROTTLE_RATE = 0.4; // throttle travel per second
const TRIM_RATE = 0.3; // trim travel per second

export const KEY_HELP = [
  ['↑ / W', 'stick forward (nose down)'],
  ['↓ / S', 'stick back (nose up)'],
  ['← → / A D', 'roll'],
  ['Z / X', 'rudder left / right'],
  ['+ / −', 'throttle'],
  ['E', 'cycle power: normal → emergency → boost (MW 50 / water)'],
  ['[ / ]', 'elevator trim nose down / up'],
  ['F', 'flaps: up → half → down'],
  ['G', 'undercarriage'],
  ['B', 'dive-recovery flaps (P-47)'],
  ['C', 'radiator / cowl flaps'],
  ['R', 'restart the air start'],
  ['P', 'pause'],
  ['F3', 'flight data'],
];

export function createKeyboard(target = window) {
  const down = new Set();
  const pressed = [];
  target.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    down.add(e.code);
    pressed.push(e.code);
    if (e.code.startsWith('Arrow') || e.code === 'F3') e.preventDefault();
  });
  target.addEventListener('keyup', (e) => down.delete(e.code));
  target.addEventListener('blur', () => down.clear());

  const axis = (value, negative, positive, dt) => {
    const want = (positive.some((k) => down.has(k)) ? 1 : 0) - (negative.some((k) => down.has(k)) ? 1 : 0);
    if (want !== 0) return clamp(value + want * STICK_RATE * dt, -1, 1);
    const back = Math.min(Math.abs(value), CENTRE_RATE * dt);
    return value - Math.sign(value) * back;
  };

  /** Apply held keys and single presses to the controls. Returns the list of one-off commands. */
  function update(controls, dt, model) {
    controls.pitch = axis(controls.pitch, ['ArrowUp', 'KeyW'], ['ArrowDown', 'KeyS'], dt);
    controls.roll = axis(controls.roll, ['ArrowLeft', 'KeyA'], ['ArrowRight', 'KeyD'], dt);
    controls.yaw = axis(controls.yaw, ['KeyZ'], ['KeyX'], dt);
    if (down.has('Equal') || down.has('NumpadAdd')) controls.throttle = clamp(controls.throttle + THROTTLE_RATE * dt, 0, 1);
    if (down.has('Minus') || down.has('NumpadSubtract')) controls.throttle = clamp(controls.throttle - THROTTLE_RATE * dt, 0, 1);
    if (down.has('BracketLeft')) controls.pitchTrim = clamp(controls.pitchTrim - TRIM_RATE * dt, -1, 1);
    if (down.has('BracketRight')) controls.pitchTrim = clamp(controls.pitchTrim + TRIM_RATE * dt, -1, 1);

    const commands = [];
    for (const code of pressed.splice(0)) {
      if (code === 'KeyE') controls.powerLevel = nextPowerLevel(controls.powerLevel, model);
      else if (code === 'KeyF') controls.flaps = controls.flaps >= 1 ? 0 : controls.flaps + 0.5;
      else if (code === 'KeyG') controls.gearDown = !controls.gearDown;
      else if (code === 'KeyB') controls.diveFlaps = !controls.diveFlaps;
      else if (code === 'KeyC') controls.coolingFlaps = controls.coolingFlaps > 0 ? 0 : 1;
      else if (code === 'KeyR') commands.push('restart');
      else if (code === 'KeyP') commands.push('pause');
      else if (code === 'F3') commands.push('overlay');
    }
    return commands;
  }
  return { update };
}

function nextPowerLevel(level, model) {
  const levels = [POWER.NORMAL];
  if (model.hasEmergency) levels.push(POWER.EMERGENCY);
  if (model.hasBoost) levels.push(POWER.BOOST);
  const i = levels.indexOf(level);
  return levels[(i + 1) % levels.length];
}
