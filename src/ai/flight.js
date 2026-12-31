// One AI aircraft, made and flown (Phase 6; D63, D65): its model, flight state, armament with stores,
// pilot and controls; each step the pilot moves the controls, the flight model flies them, the guns
// fire and bombs and rockets go when he presses those buttons (the player's own functions). Shared
// by the duel and sortie runners and the game. Pure.

import { AIRCRAFT } from '../aircraft/index.js';
import { buildModel } from '../physics/aircraftModel.js';
import { createFlightState, step } from '../physics/flightModel.js';
import { createControlInput } from '../core/controlInput.js';
import { createArmament, loadStores, fireGuns, releaseBombs, fireRockets, jettison } from '../weapons/armament.js';
import { createAiPilot, aiStep, isDown } from './aiPilot.js';

/**
 * A new AI aircraft. spec: { id, type, skill, side?, loadout?, x, z, altitude, speed?, heading,
 * ground?, pilot: { role, homeHeading, leaderId, groundTarget, patrolHeading, patrolHeight } }.
 */
export function makeAiAircraft(spec) {
  const model = buildModel(AIRCRAFT[spec.type]);
  const state = createFlightState(model, { x: spec.x, z: spec.z ?? 0, altitude: spec.altitude, speed: spec.speed ?? 140, heading: spec.heading, ground: spec.ground });
  const arm = createArmament(model, spec.type, spec.loadout ?? 'clean');
  loadStores(arm, state, model);
  const pilot = createAiPilot(model, arm, spec.skill, { patrolHeading: spec.heading, patrolHeight: spec.altitude, ...spec.pilot });
  return { id: spec.id, type: spec.type, name: model.name, skill: spec.skill, side: spec.side ?? model.side, model, state, arm, pilot, controls: createControlInput(), rounds: 0, hits: 0, released: 0, jettisoned: false, down: false };
}

/** One step of one AI aircraft. everyone: all aircraft; put(p): spawns a projectile (owner set here). */
export function stepAiAircraft(a, everyone, heightOf, dt, rand, put) {
  if (isDown(a.state)) { a.down = true; return; }
  const c = aiStep(a.pilot, a, everyone, heightOf, dt, rand);
  Object.assign(a.controls, c);
  const own = (p) => { const q = put({ ...p, owner: a.id }); if (p.kind === 'bullet') a.rounds += 1; return q; };
  if (c.jettison && !a.dropped) {
    // Bounced: bombs and M10 launchers jettisoned; RP-3s can go only by firing (S57), so off they go.
    a.dropped = true;
    const j = jettison(a.arm, a.state, own);
    const r = fireRockets(a.arm, a.state, own, true);
    a.jettisoned = j.bombs + j.launchers + r > 0;
  }
  if (c.release === 'bombs') a.released += releaseBombs(a.arm, a.state, own);
  if (c.release === 'rockets') a.released += fireRockets(a.arm, a.state, own, false);
  step(a.model, a.state, a.controls, dt);
  fireGuns(a.arm, a.state, { mg: a.controls.fireMg, cannon: a.controls.fireCannon }, dt, own);
}
