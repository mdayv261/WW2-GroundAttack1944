// Trains on their railway and vehicle columns on their road (Phase 5 part B). A convoy runs along a
// path (world [x, z] points) at a steady speed, each vehicle a set distance behind the head, and
// stops at the end of its path or when it is hit: a train when its locomotive is damaged, a column
// as soon as any vehicle is damaged. Pure.

/** Display and behaviour choices (speeds: estimates of a 1944 freight train and a column on the move). */
export const CONVOY = Object.freeze({ trainSpeed: 40 / 3.6, columnSpeed: 20 / 3.6 });

/** Cumulative lengths along a path of [x, z] points. */
export function pathLengths(path) {
  const cum = [0];
  for (let k = 1; k < path.length; k += 1) cum.push(cum[k - 1] + Math.hypot(path[k][0] - path[k - 1][0], path[k][1] - path[k - 1][1]));
  return cum;
}

/** Position { x, z } and heading (rad, as the aircraft's) at distance s along a path. */
export function pointAt(path, cum, s) {
  const total = cum[cum.length - 1];
  const d = Math.max(0, Math.min(total, s));
  let k = 1;
  while (k < cum.length - 1 && cum[k] < d) k += 1;
  const [x0, z0] = path[k - 1];
  const [x1, z1] = path[k];
  const seg = cum[k] - cum[k - 1] || 1;
  const f = (d - cum[k - 1]) / seg;
  return { x: x0 + (x1 - x0) * f, z: z0 + (z1 - z0) * f, heading: Math.atan2(x1 - x0, -(z1 - z0)) };
}

/**
 * A convoy: path, the head's start distance, speed (m/s), vehicles [{ target, behind (m) }] and
 * the rule that stops it ('train': the locomotive hit; 'column': any vehicle hit).
 */
export function createConvoy(path, start, speed, vehicles, rule) {
  return { path, cum: pathLengths(path), s: start, speed, vehicles, rule, moving: speed > 0 };
}

/** Move a convoy one step and set each vehicle's position on the ground (heightOf(x, z)). */
export function stepConvoy(c, dt, heightOf) {
  if (c.moving) {
    const hit = c.rule === 'train'
      ? c.vehicles.some((v) => v.target.type === 'locomotive' && v.target.state !== 'intact')
      : c.vehicles.some((v) => v.target.state !== 'intact');
    if (hit) c.moving = false;
    else {
      c.s += c.speed * dt;
      if (c.s >= c.cum[c.cum.length - 1]) { c.s = c.cum[c.cum.length - 1]; c.moving = false; }
    }
  }
  for (const v of c.vehicles) {
    if (v.target.state === 'destroyed' && v.placed) continue; // wrecks stay where they stopped
    const p = pointAt(c.path, c.cum, c.s - v.behind);
    v.target.pos.x = p.x;
    v.target.pos.z = p.z;
    v.target.pos.y = heightOf(p.x, p.z);
    v.target.heading = p.heading;
    v.placed = true;
  }
}
