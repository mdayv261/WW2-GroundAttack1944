// The dogfight (Phase 6; D63): break into a threat on the tail; otherwise attack — straight at the
// target when far, then at the gunnery lead, firing when on the aim point — and, by skill, turn off
// a head-on pass to climb for position. Pure.

import { rotate, rotateInv, vec } from '../core/math3.js';
import { aimAt, shouldFire } from './gunnery.js';
import { headOn, toward } from './perception.js';

/** Fight settings (design choices). */
export const FIGHT = Object.freeze({
  pursuitRange: 1500, // m: beyond this he flies straight at the target
  noseSmooth: 1.5, // s: smoothing of the angle of attack used to put the nose (and guns) on the aim point
});

/**
 * The flight path that puts the nose — and so the guns — on an aim direction: the guns point along
 * the nose, which rides above (or, in a fast jet, below) the flight path by the angle of attack (D65).
 * The angle is smoothed: taken raw, it would chase his own pull and set him hunting.
 */
export function noseOn(pilot, st, aimDir) {
  pilot.alphaSmooth = (pilot.alphaSmooth ?? 0) + ((st.out?.alpha ?? 0) - (pilot.alphaSmooth ?? 0)) * Math.min(1, pilot.dt / FIGHT.noseSmooth);
  const up = rotate(st.q, vec(0, 1, 0));
  const fx = aimDir.x - up.x * pilot.alphaSmooth;
  const fy = aimDir.y - up.y * pilot.alphaSmooth;
  const fz = aimDir.z - up.z * pilot.alphaSmooth;
  const n = Math.hypot(fx, fy, fz) || 1;
  return vec(fx / n, fy / n, fz / n);
}

/** A break turn into the threat's side, a little nose low. */
export function breakTurn(st, threat) {
  const rel = rotateInv(st.q, vec(threat.state.pos.x - st.pos.x, threat.state.pos.y - st.pos.y, threat.state.pos.z - st.pos.z));
  return rotate(st.q, vec(0.2, -0.15, rel.z >= 0 ? 1 : -1));
}

/** Attack a target: { dir, fire, range }. lead: share of the deflection pulled; bias: aim error vector. */
export function attackRun(pilot, st, target, reach = 1, dodge = pilot.dodge) {
  const s = pilot.skill;
  const aim = aimAt(st, target.state, pilot.gun, s.leadPursuit);
  if (dodge && headOn(st, target.state)) {
    // Off the head-on line: a climbing turn away, for a better position after the pass.
    const rel = rotateInv(st.q, vec(target.state.pos.x - st.pos.x, target.state.pos.y - st.pos.y, target.state.pos.z - st.pos.z));
    return { dir: rotate(st.q, vec(0.6, 0.6, rel.z >= 0 ? -0.6 : 0.6)), fire: false, range: aim.range };
  }
  if (aim.range > FIGHT.pursuitRange) return { dir: toward(st, target.state.pos), fire: false, range: aim.range };
  const b = pilot.bias;
  const ax = aim.dir.x + b.x;
  const ay = aim.dir.y + b.y;
  const az = aim.dir.z + b.z;
  const n = Math.hypot(ax, ay, az) || 1;
  const want = vec(ax / n, ay / n, az / n);
  return { dir: noseOn(pilot, st, want), fire: shouldFire(st, { ...aim, dir: want }, s.fireRange * reach, s.aimError), range: aim.range };
}
