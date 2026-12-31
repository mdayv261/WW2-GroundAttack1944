// A sortie with no graphics (Phase 6 part B; D65): Allied fighter-bombers fly to a ground target and
// attack it while German interceptors are scrambled against them. Used by the tests and
// scripts/sortie.mjs to check that attackers find and hit the target, that interceptors stop them,
// and that skill tells. Pure.

import { createProjectiles, spawn, stepProjectiles } from '../weapons/projectiles.js';
import { aircraftTestFor, applyAircraftHits } from '../aircraftDamage.js';
import { isDown } from './aiPilot.js';
import { makeAiAircraft, stepAiAircraft } from './flight.js';
import { seeded } from './duel.js';

/** Placement (design choices): attackers start south of the target, interceptors east of it. */
export const SORTIE = Object.freeze({
  attackFrom: 12000, attackHeight: 2000, interceptFrom: 9000, interceptHeight: 1500, pairGap: 250,
  clear: 15000, // m from the target: an attacker heading home this far away has got away
  hitRadius: 30, // m: a bomb or rocket landing this close counts as on target
});

/**
 * attackers / interceptors: [{ type, skill, loadout }]. options: { seconds, seed }. Returns {
 * impacts: [m from the target], onTarget, attackersDown, interceptorsDown, jettisoned, time }.
 */
export function runSortie(attackers, interceptors, options = {}) {
  const seconds = options.seconds ?? 300;
  const rand = seeded(options.seed ?? 1);
  const target = { pos: { x: 0, y: 0, z: 0 } };
  const all = [
    ...attackers.map((a, k) => makeAiAircraft({ id: `A${k + 1}`, side: 'Allied', type: a.type, skill: a.skill, loadout: a.loadout, x: (k - (attackers.length - 1) / 2) * SORTIE.pairGap, z: SORTIE.attackFrom + (k % 2) * 100, altitude: SORTIE.attackHeight, heading: 0, pilot: { role: 'attacker', homeHeading: Math.PI, groundTarget: () => target } })),
    ...interceptors.map((a, k) => makeAiAircraft({ id: `G${k + 1}`, side: 'German', type: a.type, skill: a.skill, x: SORTIE.interceptFrom + (k % 2) * 100, z: (k - (interceptors.length - 1) / 2) * SORTIE.pairGap - 2000, altitude: SORTIE.interceptHeight, heading: -Math.PI / 2, pilot: { role: 'interceptor', homeHeading: Math.PI / 2, leaderId: k % 2 ? `G${k}` : null } })),
  ];
  const world = createProjectiles();
  const dt = 1 / 120;
  const ground = () => 0;
  const impacts = [];
  let t = 0;
  for (; t < seconds; t += dt) {
    for (const a of all) stepAiAircraft(a, all, ground, dt, rand, (p) => spawn(world, p));
    stepProjectiles(world, dt, null, null, aircraftTestFor(all, dt));
    for (const h of applyAircraftHits(world.events)) { const s = all.find((f) => f.id === h.owner); if (s) s.hits += 1; }
    for (const e of world.events) if (e.type === 'impact' && e.kind !== 'bullet') impacts.push(Math.hypot(e.pos.x, e.pos.z));
    const live = (side) => all.filter((a) => a.side === side && !isDown(a.state));
    // Over when every attacker is down or clear on his way home.
    const near = live('Allied').filter((a) => Math.hypot(a.state.pos.x, a.state.pos.z) < SORTIE.clear || a.pilot.phase !== 'home');
    if (!near.length && !world.list.some((p) => p.kind !== 'bullet')) break;
  }
  const down = (side) => all.filter((a) => a.side === side && isDown(a.state)).length;
  return {
    impacts, onTarget: impacts.filter((d) => d < SORTIE.hitRadius).length, time: t,
    attackersDown: down('Allied'), interceptorsDown: down('German'),
    jettisoned: all.filter((a) => a.jettisoned).length,
    aircraft: all.map((a) => ({ id: a.id, type: a.type, rounds: a.rounds, hits: a.hits, released: a.released, mode: a.pilot.mode, down: isDown(a.state) })),
  };
}
