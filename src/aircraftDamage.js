// The player's aircraft under fire (Phase 5 part C; D62): which part a flak shell strikes, how much
// it does, the bursts of its own bombs, and the smoke, glycol and fire trails a damaged aircraft
// leaves. Glue between the projectiles (src/weapons), the damage model (src/physics/damage.js) and
// the display.

import { zoneHit, bodySegment } from './physics/damageZones.js';
import { applyHit, applyBurst, severity, takeDamageEvents } from './physics/damage.js';
import { flakGun } from './flak/flak.js';
import { GUNS } from './weapons/weaponData.js';
import { unwrap } from './aircraft/common.js';

const GUN = unwrap(GUNS);
import { rotate, vec } from './core/math3.js';

/**
 * For stepProjectiles: the aircraft (of `list`, each { id, state }) and the part of it a round's
 * path over this step strikes, never the aircraft that fired it: { aircraft, zone, engine } or null.
 */
export function aircraftTestFor(list, dt) {
  const live = list.filter((a) => a?.state && !a.state.crashed && a.state.damage);
  if (!live.length) return null;
  return (from, to, p) => {
    for (const a of live) {
      if (p?.owner !== undefined && p.owner === a.id) continue;
      const s = a.state;
      // Quick reject: the path must pass within the aircraft's size of it.
      const reach = 12 + Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z);
      if (Math.abs(to.x - s.pos.x) > reach || Math.abs(to.y - s.pos.y) > reach || Math.abs(to.z - s.pos.z) > reach) continue;
      const { a: p0, b: p1 } = bodySegment(s, from, to, dt);
      const h = zoneHit(s.damage.zones, p0, p1);
      if (h) return { ...h, aircraft: a };
    }
    return null;
  };
}

/** Severity of a hit: a flak shell or a gun round, by its mass, filling and speed against the aircraft. */
function hitSeverity(e, state) {
  const w = e.kind === 'shell' ? flakGun(e.weapon) : GUN[e.weapon];
  if (!w) return 0;
  const rel = Math.hypot(e.vel.x - state.vel.x, e.vel.y - state.vel.y, e.vel.z - state.vel.z);
  return severity(w.mass, rel, w.filling ?? 0);
}

/** Apply this step's hits to the aircraft they struck (or to `only`'s state). Returns the hits applied. */
export function applyAircraftHits(events, only = null) {
  const hits = [];
  for (const e of events) {
    if (e.type !== 'aircraftHit') continue;
    const state = e.aircraft?.state ?? only;
    if (!state || state.crashed || (only && state !== only && e.aircraft)) continue;
    applyHit(state, e.zone, e.engine, hitSeverity(e, state));
    hits.push(e);
  }
  return hits;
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
