// The player's aircraft under fire (Phase 5 part C; D62): which part a flak shell strikes, how much
// it does, the bursts of its own bombs, and the smoke, glycol and fire trails a damaged aircraft
// leaves. Glue between the projectiles (src/weapons), the damage model (src/physics/damage.js) and
// the display.

import { zoneHit, bodySegment } from './physics/damageZones.js';
import { applyHit, applyBurst, severity, takeDamageEvents } from './physics/damage.js';
import { flakGun } from './flak/flak.js';
import { rotate, vec } from './core/math3.js';

/** For stepProjectiles: the part of the aircraft a shell's path over this step strikes, or null. */
export function aircraftTestFor(state, dt) {
  if (!state || state.crashed || !state.damage) return null;
  return (from, to) => {
    const { a, b } = bodySegment(state, from, to, dt);
    return zoneHit(state.damage.zones, a, b);
  };
}

/** Apply this step's flak hits to the aircraft. Returns how many struck. */
export function applyAircraftHits(state, events) {
  let n = 0;
  for (const e of events) {
    if (e.type !== 'aircraftHit' || state.crashed) continue;
    const g = flakGun(e.weapon);
    const rel = Math.hypot(e.vel.x - state.vel.x, e.vel.y - state.vel.y, e.vel.z - state.vel.z);
    applyHit(state, e.zone, e.engine, severity(g.mass, rel, g.filling));
    n += 1;
  }
  return n;
}

/** A burst of the aircraft's own bomb nearby (D58): destroyed, or damage to its parts (D62). */
export function ownBlastDamage(state, own) {
  if (!own || state.crashed) return null;
  if (own.result === 'destroyed') {
    state.crashed = true;
    state.crashReason = 'caught in the blast of its own bombs';
    return 'Caught in the blast of your own bombs';
  }
  applyBurst(state, own.share);
  return 'Hit by the blast of your own bombs: use a delay fuze or bomb from higher';
}

/** Damage notices since the last call, as one line (or null). */
export function damageNotice(state) {
  const list = takeDamageEvents(state);
  return list.length ? list.slice(-3).join(' · ') : null;
}

/** Display choices for the trails. */
const TRAIL = { every: 0.06 }; // s between puffs

/** Each frame: glycol (white), oil smoke (black) and fire from the damaged parts. puff(kind, pos, size). */
export function damageTrails(model, state, dt, puff) {
  const d = state.damage;
  if (!d || state.crashed) return;
  d.trailTimer = (d.trailTimer ?? 0) - dt;
  if (d.trailTimer > 0) return;
  d.trailTimer = TRAIL.every;
  const at = (p) => { const w = rotate(state.q, p); return { x: state.pos.x + w.x, y: state.pos.y + w.y, z: state.pos.z + w.z }; };
  model.engines.forEach((e, i) => {
    const ed = d.engines[i];
    const behind = at(vec(e.pos.x - 1.5, e.pos.y, e.pos.z));
    if (ed.coolant !== null && ed.coolantLeak > 0 && ed.coolant > 0) puff('glycol', behind, 1);
    if ((ed.oilLeak > 0 && ed.oil > 0) || ed.hot > 0) puff('oilsmoke', behind, 1.2);
  });
  if (d.fire) {
    const p = at(vec(-0.5, 0, model.engines.length > 1 ? model.engines[0].pos.z : 1.2));
    puff('flash', p, 0.8);
    puff('smoke', p, 1);
  }
}
