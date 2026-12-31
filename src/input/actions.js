// One-shot cockpit commands, shared by the keyboard and the joystick buttons, so a key and its
// button always do the same thing. Commands that change the aircraft's controls are applied
// here; the rest (restart, pause, view, readout) are returned for main.js to handle.

import { POWER } from '../core/controlInput.js';

/** Flap lever stops (fractions of full travel) when no aircraft is loaded: up, half, down. */
const DEFAULT_FLAP_STOPS = [0, 0.5, 1];
const STOP_TOLERANCE = 1e-6;

/** The next flap stop above (dir +1) or below (dir -1) the present setting, or null at the end. */
export function nextFlapStop(stops, flaps, dir) {
  const list = dir > 0 ? stops : [...stops].reverse();
  return list.find((s) => (dir > 0 ? s > flaps + STOP_TOLERANCE : s < flaps - STOP_TOLERANCE)) ?? null;
}

/** Apply `action` to the controls. Returns the action name if main.js must handle it. */
export function applyAction(action, controls, model) {
  switch (action) {
    case 'power':
      controls.powerLevel = nextPowerLevel(controls.powerLevel, model);
      return null;
    case 'flapsDown': // one step down (10°, or the next fixed position)
      controls.flaps = nextFlapStop(flapStops(model), controls.flaps, 1) ?? controls.flaps;
      return null;
    case 'flapsUp': // one step up
      controls.flaps = nextFlapStop(flapStops(model), controls.flaps, -1) ?? controls.flaps;
      return null;
    case 'gear':
      controls.gearDown = !controls.gearDown;
      return null;
    case 'diveFlaps':
      controls.diveFlaps = !controls.diveFlaps;
      return null;
    case 'cooling':
      controls.coolingFlaps = controls.coolingFlaps > 0 ? 0 : 1;
      return null;
    default:
      return action; // restart, pause, view, readout, joystickPanel, map, engineSelect, engineRun, feather, releaseBombs, fireRockets, fireSalvo, jettison, labels, nextTarget, hideTarget, sound
  }
}

const flapStops = (model) => model?.flaps?.stops ?? DEFAULT_FLAP_STOPS;

/** Next power level the aircraft has: normal → emergency (if fitted) → boost (if fitted) → normal. */
export function nextPowerLevel(level, model) {
  const levels = [POWER.NORMAL];
  if (model?.hasEmergency) levels.push(POWER.EMERGENCY);
  if (model?.hasBoost) levels.push(POWER.BOOST);
  const i = levels.indexOf(level);
  return levels[(i + 1) % levels.length];
}
