// Which target a round strikes (Phase 5 part B): the round's path over one step, a line segment,
// against each target's box (its base on the ground, turned to its heading). Pure.

/** Target-local coordinates { along, up, across } of a world point. */
export function toLocal(t, x, y, z) {
  const dx = x - t.pos.x;
  const dz = z - t.pos.z;
  const ux = Math.sin(t.heading);
  const uz = -Math.cos(t.heading);
  return { along: dx * ux + dz * uz, up: y - t.pos.y, across: -dx * uz + dz * ux };
}

/**
 * Where segment a→b (world) first enters target t's box: { t (0..1 along the segment), normal
 * (target-local outward unit normal of the face struck) }, or null.
 */
export function segmentHit(t, a, b) {
  const p = toLocal(t, a.x, a.y, a.z);
  const q = toLocal(t, b.x, b.y, b.z);
  const d = { along: q.along - p.along, up: q.up - p.up, across: q.across - p.across };
  const lo = { along: -t.size.l / 2, up: 0, across: -t.size.w / 2 };
  const hi = { along: t.size.l / 2, up: t.size.h, across: t.size.w / 2 };
  let tin = 0;
  let tout = 1;
  let normal = null;
  for (const k of ['along', 'up', 'across']) {
    if (Math.abs(d[k]) < 1e-12) {
      if (p[k] < lo[k] || p[k] > hi[k]) return null;
      continue;
    }
    let t0 = (lo[k] - p[k]) / d[k];
    let t1 = (hi[k] - p[k]) / d[k];
    let sign = -1; // entering through the low face
    if (t0 > t1) { [t0, t1] = [t1, t0]; sign = 1; }
    if (t0 > tin) { tin = t0; normal = { along: 0, up: 0, across: 0, [k]: sign }; }
    tout = Math.min(tout, t1);
    if (tin > tout) return null;
  }
  if (!normal) return null; // started inside the box
  return { t: tin, normal };
}

/**
 * The first target struck by segment a→b among `targets` (only those near it are tested):
 * { target, t, normal, point } or null.
 */
export function firstHit(targets, a, b) {
  let best = null;
  const mx = (a.x + b.x) / 2;
  const mz = (a.z + b.z) / 2;
  const half = Math.hypot(b.x - a.x, b.z - a.z) / 2;
  for (const t of targets) {
    const reach = half + Math.hypot(t.size.l, t.size.w) / 2 + 1;
    if (Math.abs(t.pos.x - mx) > reach || Math.abs(t.pos.z - mz) > reach) continue;
    const h = segmentHit(t, a, b);
    if (h && (!best || h.t < best.t)) best = { target: t, ...h };
  }
  if (best) best.point = { x: a.x + (b.x - a.x) * best.t, y: a.y + (b.y - a.y) * best.t, z: a.z + (b.z - a.z) * best.t };
  return best;
}
