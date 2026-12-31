// Where railways and main roads cross rivers (Phase 5 part B: the bridges), from the map tiles'
// line features. Pure.

import { tileBounds } from './geo.js';

/** A tile's line features of one layer as world polylines: [{ k, pts: [[x, z], ...] }]. */
export function worldLines(tile, layer, kinds = null) {
  const box = tileBounds(tile.i, tile.j);
  return (tile.features[layer] ?? []).filter((f) => !kinds || kinds.includes(f.k)).map((f) => {
    const pts = [];
    for (let k = 0; k + 1 < f.p.length; k += 2) pts.push([box.minX + f.p[k], box.minZ + f.p[k + 1]]);
    return { k: f.k, pts };
  });
}

/** Intersection of segments ab and cd: { x, z, t (along ab) } or null. */
export function segmentCross(a, b, c, d) {
  const r = [b[0] - a[0], b[1] - a[1]];
  const s = [d[0] - c[0], d[1] - c[1]];
  const den = r[0] * s[1] - r[1] * s[0];
  if (Math.abs(den) < 1e-9) return null;
  const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / den;
  const u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den;
  if (t < 0 || t > 1 || u < 0 || u > 1) return null;
  return { x: a[0] + r[0] * t, z: a[1] + r[1] * t, t };
}

/**
 * Every place in a tile where a railway (any) or a main or secondary road crosses a river:
 * [{ x, z, heading (rad, along the railway or road), kind: 'rail' | 'road' }].
 */
export function crossings(tile) {
  const rivers = worldLines(tile, 'river', ['river']);
  const ways = [...worldLines(tile, 'rail').map((l) => ({ ...l, kind: 'rail' })), ...worldLines(tile, 'road', ['main', 'secondary']).map((l) => ({ ...l, kind: 'road' }))];
  const out = [];
  for (const w of ways) {
    for (let i = 0; i + 1 < w.pts.length; i += 1) {
      const a = w.pts[i];
      const b = w.pts[i + 1];
      for (const r of rivers) {
        for (let j = 0; j + 1 < r.pts.length; j += 1) {
          const x = segmentCross(a, b, r.pts[j], r.pts[j + 1]);
          if (x) out.push({ x: x.x, z: x.z, heading: Math.atan2(b[0] - a[0], -(b[1] - a[1])), kind: w.kind });
        }
      }
    }
  }
  return out;
}
