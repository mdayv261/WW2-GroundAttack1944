// Engine levers and switches, adapted from Battle of Britain's twin levers (approved by the product
// owner, Phase 3 plan, 29 Dec 2026). The keyboard and the joystick slider move one throttle
// (controls.throttle); the engines the pilot has selected follow its position, so both engines move
// together, or one alone while the other holds its setting. Following the position (not the
// movement) keeps a joystick slider and the engines in step (Battle of Britain D49).
//
//   K  select the engines the throttle moves: both, left, right (twins and the jet)
//   L  stop or start the selected engines (every aircraft: the single engine of a fighter)
//   N  feather the selected engine's propeller, or unfeather it (M is kept for the map, Phase 4)
//
// The per-engine settings go in controls.engines (read by src/physics/powerplant.js):
//   { throttle, run (switch on), feather, start (counts start requests: a jet needs one to light) }.

import { clamp } from '../core/math3.js';

export const ENGINE_CHOICES = ['both', 0, 1];
export const ENGINE_NAMES = { both: 'both engines', 0: 'left engine', 1: 'right engine' };

const capital = (s) => s[0].toUpperCase() + s.slice(1);

/** Lever state for an aircraft with `count` engines, all starting from the shared throttle. */
export function createTwinLevers(controls, count) {
  controls.engines = Array.from({ length: count }, () => ({ throttle: controls.throttle, run: true, feather: false, start: 0 }));
  return { selected: 'both', count };
}

const isSelected = (levers, i) => levers.selected === 'both' || levers.selected === i;

/** Sets the selected engines to the throttle's position (call after the keyboard and joystick). */
export function applyTwinLevers(levers, controls) {
  controls.engines.forEach((e, i) => {
    if (isSelected(levers, i)) e.throttle = clamp(controls.throttle, 0, 1);
  });
}

/**
 * Moves the selection on: both, left, right, both. With one engine selected the keyboard throttle
 * starts from that engine's setting so it does not jump. Returns a message for the pilot.
 */
export function selectNextEngine(levers, controls) {
  if (levers.count < 2) return 'Single engine';
  levers.selected = ENGINE_CHOICES[(ENGINE_CHOICES.indexOf(levers.selected) + 1) % ENGINE_CHOICES.length];
  if (levers.selected !== 'both') controls.throttle = controls.engines[levers.selected].throttle;
  return `Throttle moves the ${ENGINE_NAMES[levers.selected]}`;
}

/**
 * Starts or stops the selected engines (all of them on a single-engine fighter). If any of them is
 * running they all stop; otherwise they all start, unfeathered. `running`: which engines run now.
 * Returns a message for the pilot.
 */
export function toggleRunning(levers, controls, running) {
  const targets = controls.engines.map((_, i) => i).filter((i) => levers.count < 2 || isSelected(levers, i));
  const stop = targets.some((i) => running[i]);
  for (const i of targets) {
    const e = controls.engines[i];
    e.run = !stop;
    if (!stop) {
      e.feather = false;
      e.start += 1;
    }
  }
  const who = levers.count < 2 ? 'Engine' : capital(ENGINE_NAMES[levers.selected]);
  return `${who} ${stop ? 'stopped' : 'starting'}`;
}

/** Feathers the selected engine's propeller, or unfeathers it. Returns a message for the pilot. */
export function toggleFeather(levers, controls, model) {
  if (model.jet || !model.propeller) return 'No propeller to feather';
  if (levers.count < 2) return 'Feathering is for the twins';
  if (levers.selected === 'both') return 'Select one engine first (K)';
  const e = controls.engines[levers.selected];
  e.feather = !e.feather;
  return `${capital(ENGINE_NAMES[levers.selected])} propeller ${e.feather ? 'feathered' : 'unfeathered'}`;
}
