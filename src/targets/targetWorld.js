// The ground targets in play (Phase 5 part B): convoys moving, rounds and bursts doing their damage,
// and bursts near the player's own aircraft (D58). Pure: main.js passes the projectile events in
// and shows the state changes it returns.

import { unwrap } from '../aircraft/common.js';
import { GUNS, ROCKETS } from '../weapons/weaponData.js';
import { stepConvoy } from './convoys.js';
import { firstHit } from './hits.js';
import { roundHit, blastLoss, applyLoss, distanceToTarget, ownBlast } from './damage.js';

const GUN = unwrap(GUNS);
const ROCKET = unwrap(ROCKETS);

export function createTargetWorld(range = { targets: [], convoys: [], groups: [] }) {
  return { ...range };
}

/** The live targets nearest first from (x, z), for the target view. */
export function liveTargets(tw, x, z) {
  return tw.targets.filter((t) => t.state !== 'destroyed').sort((a, b) => Math.hypot(a.pos.x - x, a.pos.z - z) - Math.hypot(b.pos.x - x, b.pos.z - z));
}

/** A hit test for stepProjectiles over the live and wrecked targets. */
export function hitTestFor(tw) {
  return (from, to) => (tw.targets.length ? firstHit(tw.targets, from, to) : null);
}

export function stepTargets(tw, dt, heightOf) {
  for (const c of tw.convoys) stepConvoy(c, dt, heightOf);
}

/** World direction of a target-local normal. */
function worldNormal(t, n) {
  const ux = Math.sin(t.heading);
  const uz = -Math.cos(t.heading);
  return { x: n.along * ux - n.across * uz, y: n.up, z: n.along * uz + n.across * ux };
}

/**
 * Apply one step's projectile events. Returns the state changes [{ target, state }] ('damaged' or
 * 'destroyed') and, if a burst caught the player's own aircraft at ownPos, own: { result, share }.
 */
export function applyEvents(tw, events, ownPos = null) {
  const changes = [];
  let own = null;
  const note = (target, state) => { if (state) changes.push({ target, state }); };
  for (const e of events) {
    if (e.type === 'hit' && (e.kind === 'bullet' || e.kind === 'rocket')) {
      const w = e.kind === 'bullet' ? GUN[e.weapon] : ROCKET[e.weapon];
      if (!w) continue;
      const speed = Math.hypot(e.vel.x, e.vel.y, e.vel.z) || 1;
      const n = worldNormal(e.target, e.normal);
      const cosIncidence = -(e.vel.x * n.x + e.vel.y * n.y + e.vel.z * n.z) / speed;
      const r = roundHit(e.target, { normal: e.normal, cosIncidence }, { mass: w.mass, filling: w.filling, penetration: w.penetration, speed, range: e.range, calibre: e.kind === 'bullet' ? w.calibre : 0 });
      note(e.target, applyLoss(e.target, r.damage));
    } else if (e.type === 'explosion') {
      for (const t of tw.targets) {
        const d = distanceToTarget(t, e.pos.x, e.pos.y, e.pos.z);
        note(t, applyLoss(t, blastLoss(t.def.blast, d, e.filling)));
      }
      if (ownPos) {
        const o = ownBlast(Math.hypot(ownPos.x - e.pos.x, ownPos.y - e.pos.y, ownPos.z - e.pos.z), e.filling);
        if (o && (!own || o.share > own.share)) own = o;
      }
    }
  }
  return { changes, own };
}
