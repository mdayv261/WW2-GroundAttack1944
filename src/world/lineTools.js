// Geometry helpers for the map pipeline and the game: line simplification, clipping lines to a tile,
// and filling polygons into a grid. Points are [x, z] in game metres.

/** Perpendicular distance from p to segment a-b. */
function segmentDistance(p, a, b) {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const len2 = dx * dx + dz * dz;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / len2));
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dz));
}

/** Douglas-Peucker simplification: drops points that lie within `tolerance` (m) of the simplified line. */
export function simplify(points, tolerance) {
  if (points.length <= 2) return points.slice();
  const keep = new Uint8Array(points.length);
  keep[0] = 1;
  keep[points.length - 1] = 1;
  const stack = [[0, points.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    let worst = -1;
    let at = -1;
    for (let i = a + 1; i < b; i += 1) {
      const d = segmentDistance(points[i], points[a], points[b]);
      if (d > worst) { worst = d; at = i; }
    }
    if (worst > tolerance) {
      keep[at] = 1;
      stack.push([a, at], [at, b]);
    }
  }
  return points.filter((_, i) => keep[i]);
}

/** Clip segment p-q to the box (Liang-Barsky). Returns [p', q'] or null if it misses the box. */
function clipSegment(p, q, box) {
  let t0 = 0;
  let t1 = 1;
  const dx = q[0] - p[0];
  const dz = q[1] - p[1];
  const checks = [[-dx, p[0] - box.minX], [dx, box.maxX - p[0]], [-dz, p[1] - box.minZ], [dz, box.maxZ - p[1]]];
  for (const [pp, qq] of checks) {
    if (pp === 0) { if (qq < 0) return null; continue; }
    const r = qq / pp;
    if (pp < 0) { if (r > t1) return null; if (r > t0) t0 = r; } else { if (r < t0) return null; if (r < t1) t1 = r; }
  }
  return [[p[0] + t0 * dx, p[1] + t0 * dz], [p[0] + t1 * dx, p[1] + t1 * dz]];
}

/** The pieces of a polyline that lie inside the box, each a polyline. */
export function clipLine(points, box) {
  const pieces = [];
  let current = null;
  for (let i = 0; i + 1 < points.length; i += 1) {
    const seg = clipSegment(points[i], points[i + 1], box);
    if (!seg) { current = null; continue; }
    if (current && current[current.length - 1][0] === seg[0][0] && current[current.length - 1][1] === seg[0][1]) current.push(seg[1]);
    else {
      current = [seg[0], seg[1]];
      pieces.push(current);
    }
    // A segment that leaves the box ends this piece.
    if (seg[1][0] !== points[i + 1][0] || seg[1][1] !== points[i + 1][1]) current = null;
  }
  return pieces;
}

/** Bounding box of points. */
export function bounds(points) {
  let minX = Infinity; let maxX = -Infinity; let minZ = Infinity; let maxZ = -Infinity;
  for (const [x, z] of points) {
    if (x < minX) minX = x; if (x > maxX) maxX = x;
    if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
  }
  return { minX, maxX, minZ, maxZ };
}

/**
 * Fill a polygon (outer ring and holes, each a list of [x, z]) into a grid: cell (c, r) covers
 * x in [x0 + c·cell, +cell), z in [z0 + r·cell, +cell); a cell is filled when its centre is inside
 * (even-odd rule, so holes stay empty). grid: Uint8Array of cols × rows; value: what to write, or
 * with combine 'or', the bits to add (so several layers can share one grid).
 */
export function fillPolygon(rings, grid, cols, rows, x0, z0, cell, value, combine = 'set') {
  const b = bounds(rings[0]);
  const r0 = Math.max(0, Math.floor((b.minZ - z0) / cell));
  const r1 = Math.min(rows - 1, Math.floor((b.maxZ - z0) / cell));
  for (let r = r0; r <= r1; r += 1) {
    const z = z0 + (r + 0.5) * cell;
    const xs = [];
    for (const ring of rings) {
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
        const [xi, zi] = ring[i];
        const [xj, zj] = ring[j];
        if ((zi > z) !== (zj > z)) xs.push(xi + ((z - zi) / (zj - zi)) * (xj - xi));
      }
    }
    xs.sort((a, b2) => a - b2);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const c0 = Math.max(0, Math.ceil((xs[k] - x0) / cell - 0.5));
      const c1 = Math.min(cols - 1, Math.floor((xs[k + 1] - x0) / cell - 0.5));
      for (let c = c0; c <= c1; c += 1) grid[r * cols + c] = combine === 'or' ? grid[r * cols + c] | value : value;
    }
  }
}

/** One church per building: points closer than `dist` metres merge (a cathedral wins). */
export function mergeChurches(list, dist) {
  const cell = new Map();
  const out = [];
  const keyOf = (x, z) => `${Math.floor(x / dist)},${Math.floor(z / dist)}`;
  for (const c of list) {
    const cx = Math.floor(c.x / dist);
    const cz = Math.floor(c.z / dist);
    let near = null;
    for (let dz = -1; dz <= 1 && !near; dz += 1) for (let dx = -1; dx <= 1 && !near; dx += 1) {
      near = (cell.get(`${cx + dx},${cz + dz}`) ?? []).find((o) => Math.hypot(o.x - c.x, o.z - c.z) < dist) ?? null;
    }
    if (near) { near.cathedral ||= c.cathedral; continue; }
    const k = keyOf(c.x, c.z);
    if (!cell.has(k)) cell.set(k, []);
    const copy = { ...c };
    cell.get(k).push(copy);
    out.push(copy);
  }
  return out;
}
