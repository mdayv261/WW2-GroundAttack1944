// Merges the keyboard and the joystick into the one ControlInput the flight model reads (D3).
//   - Stick and rudder: a held key wins on its own axis; otherwise the joystick if one is
//     connected; otherwise the keyboard's value, which springs back to centre.
//   - Throttle: the joystick's slider once it has been moved (see joystickMath.js), and the
//     + / − keys.
//   - Trim: held keys or held joystick buttons move the trim at a steady rate.
//   - One-shot commands from either go through actions.js.
// No browser code here, so it can be tested with fake keyboard and joystick readings.

import { clamp } from '../core/math3.js';
import { applyAction } from './actions.js';
import { HELD_BUTTONS } from './joystick.js';

export const RATES = Object.freeze({
  stick: 2.5, // keyboard: full stick travel per second while a key is held
  centre: 4, // keyboard: return to centre per second when released
  throttle: 0.4, // throttle travel per second on the + / − keys
  trim: 0.3, // trim travel per second while a trim key or button is held
});

/**
 * keys: { axis(name) -> -1 | 0 | 1, takeActions() -> [action] }
 * joy:  the joystick reading for this frame (readJoystick) or null
 * Returns the actions main.js must handle (restart, pause, view, readout, joystickPanel).
 */
export function updateControls(controls, model, keys, joy, dt) {
  for (const [axis, joyValue] of [['pitch', joy?.pull], ['roll', joy?.roll], ['yaw', joy?.yaw]]) {
    const k = keys.axis(axis);
    if (k !== 0) controls[axis] = clamp(controls[axis] + k * RATES.stick * dt, -1, 1);
    else if (joy) controls[axis] = joyValue;
    else controls[axis] -= Math.sign(controls[axis]) * Math.min(Math.abs(controls[axis]), RATES.centre * dt);
  }

  if (joy?.throttle !== null && joy?.throttle !== undefined) controls.throttle = joy.throttle;
  controls.throttle = clamp(controls.throttle + keys.axis('throttle') * RATES.throttle * dt, 0, 1);

  const held = joy?.held ?? new Set();
  const pitchTrim = keys.axis('pitchTrim') + (held.has('trimUp') ? 1 : 0) - (held.has('trimDown') ? 1 : 0);
  const rudderTrim = keys.axis('rudderTrim') + (held.has('rudderTrimRight') ? 1 : 0) - (held.has('rudderTrimLeft') ? 1 : 0);
  controls.pitchTrim = clamp(controls.pitchTrim + clamp(pitchTrim, -1, 1) * RATES.trim * dt, -1, 1);
  if (model?.hasRudderTrim) controls.rudderTrim = clamp(controls.rudderTrim + clamp(rudderTrim, -1, 1) * RATES.trim * dt, -1, 1);

  controls.brake = keys.axis('brake') > 0 || held.has('brake') ? 1 : 0;
  controls.brakeLeft = keys.axis('brakeLeft') > 0 || held.has('brakeLeft') ? 1 : 0;
  controls.brakeRight = keys.axis('brakeRight') > 0 || held.has('brakeRight') ? 1 : 0;
  controls.fireMg = keys.axis('fireMg') > 0 || held.has('fireMg');
  controls.fireCannon = keys.axis('fireCannon') > 0 || held.has('fireCannon');

  // Held buttons (trim, fire, brake) act while held, above; only one-shot buttons become actions.
  const actions = [...keys.takeActions(), ...(joy?.pressedNow ?? []).filter((a) => !HELD_BUTTONS.has(a))];
  return actions.map((a) => applyAction(a, controls, model)).filter(Boolean);
}
