// One-shot cockpit commands, shared by the keyboard and the joystick buttons, so a key and its
// button always do the same thing. Commands that change the aircraft's controls are applied
// here; the rest (restart, pause, view, readout) are returned for main.js to handle.

import { POWER } from '../core/controlInput.js';

/** Apply `action` to the controls. Returns the action name if main.js must handle it. */
export function applyAction(action, controls, model) {
  switch (action) {
    case 'power':
      controls.powerLevel = nextPowerLevel(controls.powerLevel, model);
      return null;
    case 'flaps':
      controls.flaps = controls.flaps >= 1 ? 0 : controls.flaps + 0.5;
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
      return action; // restart, pause, view, readout, joystickPanel, fire
  }
}

/** Next power level the aircraft has: normal → emergency (if fitted) → boost (if fitted) → normal. */
export function nextPowerLevel(level, model) {
  const levels = [POWER.NORMAL];
  if (model?.hasEmergency) levels.push(POWER.EMERGENCY);
  if (model?.hasBoost) levels.push(POWER.BOOST);
  const i = levels.indexOf(level);
  return levels[(i + 1) % levels.length];
}
