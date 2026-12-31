// AI against AI with no graphics (Phase 6; D63): the exit check's runs ("Ace beats Novice in most
// test runs"). Two aircraft start head-on a few km apart; each is flown by its AI pilot through the
// same flight model, weapons and damage as the player's; the fight runs until one is down or time
// is up. Pure: used by tests/ai/duel.test.js and scripts/duel.mjs.

import { AIRCRAFT } from '../aircraft/index.js';
import { buildModel } from '../physics/aircraftModel.js';
import { createFlightState, step } from '../physics/flightModel.js';
import { createControlInput } from '../core/controlInput.js';
import { createArmament, fireGuns } from '../weapons/armament.js';
import { createProjectiles, spawn, stepProjectiles } from '../weapons/projectiles.js';
import { aircraftTestFor, applyAircraftHits } from '../aircraftDamage.js';
import { createAiPilot, aiStep, isDown } from './aiPilot.js';

/** A seeded random number generator (repeatable runs). */
export function seeded(seed) {
  let s = (seed % 2147483646) + 1;
  return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
}

function makeFighter(id, type, skill, side, x, heading, height) {
  const model = buildModel(AIRCRAFT[type]);
  const state = createFlightState(model, { x, z: 0, altitude: height, speed: 140, heading });
  const arm = createArmament(model, type, 'clean');
  const pilot = createAiPilot(model, arm, skill, { patrolHeading: heading, patrolHeight: height });
  return { id, type, skill, side, model, state, arm, pilot, controls: createControlInput(), rounds: 0, hits: 0 };
}

/**
 * One duel. a, b: { type, skill }. options: { seconds, seed, distance, height }.
 * Returns { winner: 'a' | 'b' | null, time, a: { rounds, hits }, b: { rounds, hits } }.
 */
export function runDuel(a, b, options = {}) {
  const seconds = options.seconds ?? 180;
  const rand = seeded(options.seed ?? 1);
  const dist = options.distance ?? 3000;
  const height = options.height ?? 2000;
  const A = makeFighter('a', a.type, a.skill, 'Allied', -dist / 2, Math.PI / 2, height);
  const B = makeFighter('b', b.type, b.skill, 'German', dist / 2, -Math.PI / 2, height + (rand() - 0.5) * 200);
  B.state.pos.z = (rand() - 0.5) * 400; // not exactly nose to nose
  const all = [A, B];
  const world = createProjectiles();
  const dt = 1 / 120;
  const ground = () => 0;
  for (let k = 0; k < seconds / dt; k += 1) {
    for (const f of all) {
      if (isDown(f.state)) { f.down = true; continue; }
      Object.assign(f.controls, aiStep(f.pilot, f, all, ground, dt, rand));
      step(f.model, f.state, f.controls, dt);
      fireGuns(f.arm, f.state, { mg: f.controls.fireMg, cannon: f.controls.fireCannon }, dt, (p) => { f.rounds += 1; spawn(world, { ...p, owner: f.id }); });
    }
    stepProjectiles(world, dt, null, null, aircraftTestFor(all, dt));
    for (const h of applyAircraftHits(world.events)) { const shooter = all.find((f) => f.id === h.owner); if (shooter) shooter.hits += 1; }
    const downA = isDown(A.state);
    const downB = isDown(B.state);
    if (downA || downB) {
      const loser = downA ? A : B;
      return { winner: downA && downB ? null : downA ? 'b' : 'a', time: k * dt, how: downReason(loser.state), a: { rounds: A.rounds, hits: A.hits }, b: { rounds: B.rounds, hits: B.hits } };
    }
  }
  return { winner: null, time: seconds, a: { rounds: A.rounds, hits: A.hits }, b: { rounds: B.rounds, hits: B.hits } };
}

/** Why an aircraft is down, in a few words. */
export function downReason(state) {
  if (state.damage?.killed) return 'pilot killed';
  if (state.structure?.broken) return state.damage?.structure >= 1 ? 'shot apart' : 'overstressed';
  if (state.engines.every((e) => e.seized)) return 'engine destroyed';
  return state.crashReason ?? 'crashed';
}

