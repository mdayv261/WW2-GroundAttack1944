// Small 3D vector and quaternion helpers for the physics. Physics does not use Three.js, so it can
// run in tests and scripts with no browser. Vectors are plain {x, y, z}; quaternions {w, x, y, z}.
// Functions return new objects and never change their arguments.

export const vec = (x = 0, y = 0, z = 0) => ({ x, y, z });
export const add = (a, b) => vec(a.x + b.x, a.y + b.y, a.z + b.z);
export const sub = (a, b) => vec(a.x - b.x, a.y - b.y, a.z - b.z);
export const scale = (a, s) => vec(a.x * s, a.y * s, a.z * s);
export const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
export const cross = (a, b) =>
  vec(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);
export const length = (a) => Math.sqrt(dot(a, a));
export function normalize(a) {
  const l = length(a);
  return l > 0 ? scale(a, 1 / l) : vec();
}

export const quat = (w = 1, x = 0, y = 0, z = 0) => ({ w, x, y, z });

/** Hamilton product a × b (apply b, then a). */
export function qmul(a, b) {
  return quat(
    a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,
    a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
    a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
    a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,
  );
}

export const qconj = (q) => quat(q.w, -q.x, -q.y, -q.z);

export function qnormalize(q) {
  const l = Math.hypot(q.w, q.x, q.y, q.z);
  return quat(q.w / l, q.x / l, q.y / l, q.z / l);
}

/** Rotate vector v by unit quaternion q (body to world when q is the aircraft's orientation). */
export function rotate(q, v) {
  // t = 2 (q.xyz × v); v' = v + w t + q.xyz × t
  const u = vec(q.x, q.y, q.z);
  const t = scale(cross(u, v), 2);
  return add(add(v, scale(t, q.w)), cross(u, t));
}

/** Rotate by the inverse of q (world to body). */
export const rotateInv = (q, v) => rotate(qconj(q), v);

/** Quaternion for a rotation of `angle` radians about unit `axis`. */
export function qFromAxisAngle(axis, angle) {
  const s = Math.sin(angle / 2);
  return quat(Math.cos(angle / 2), axis.x * s, axis.y * s, axis.z * s);
}

/**
 * Orientation from heading, pitch and bank, in the game's axes: world +X east, +Y up, +Z south;
 * body +X forward, +Y up, +Z right. Heading 0 = north (world -Z), positive clockwise seen from above.
 */
export function qFromHeadingPitchBank(heading, pitch, bank) {
  // Start with the nose pointing east (body X = world X), turn to north, then apply heading.
  const yaw = qFromAxisAngle(vec(0, 1, 0), Math.PI / 2 - heading);
  const pitchQ = qFromAxisAngle(vec(0, 0, 1), pitch);
  const bankQ = qFromAxisAngle(vec(1, 0, 0), bank);
  return qnormalize(qmul(qmul(yaw, pitchQ), bankQ));
}

/** Advance orientation q by body angular velocity w (rad/s) over dt seconds. */
export function qIntegrate(q, w, dt) {
  const dq = qmul(q, quat(0, w.x, w.y, w.z));
  return qnormalize(quat(q.w + 0.5 * dq.w * dt, q.x + 0.5 * dq.x * dt, q.y + 0.5 * dq.y * dt, q.z + 0.5 * dq.z * dt));
}

export const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
export const lerp = (a, b, t) => a + (b - a) * t;

/** Linear interpolation in a table of [x, y] pairs sorted by x; clamps at the ends. */
export function interpTable(table, x) {
  if (x <= table[0][0]) return table[0][1];
  for (let i = 1; i < table.length; i += 1) {
    if (x <= table[i][0]) {
      const [x0, y0] = table[i - 1];
      const [x1, y1] = table[i];
      return lerp(y0, y1, (x - x0) / (x1 - x0));
    }
  }
  return table[table.length - 1][1];
}
