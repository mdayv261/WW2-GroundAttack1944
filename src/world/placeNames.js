// Place names near the aircraft (D56, a navigation aid, not historical): the cities and towns of
// the map data (public/map/overview.json, the same names as the 2D map) and every 1944 airfield,
// within 10 miles. Each gets an opacity that fades out over the last part of the range. Pure.

import { UNIT } from '../core/units.js';

export const LABELS = Object.freeze({
  range: 10 * 5280 * UNIT.FT, // 10 miles (product owner, D56)
  fadeFrom: 0.85, // share of the range where a name starts to fade
  placeScale: 10, // overview.json stores town positions in tens of metres
});

/**
 * Names within `range` m of (x, z): [{ name, kind ('city' | 'town' | 'airfield'), side, x, z, d, opacity }],
 * nearest first. places: overview.json places ({ n, k, x, z }); airfields: airfieldFlats.AIRFIELDS.
 */
export function namesInRange(places, airfields, x, z, range = LABELS.range) {
  const out = [];
  const add = (item) => {
    const d = Math.hypot(item.x - x, item.z - z);
    if (d > range) return;
    const fade = (range - d) / (range * (1 - LABELS.fadeFrom));
    out.push({ ...item, d, opacity: Math.min(1, fade) });
  };
  for (const p of places ?? []) if (p.k === 'city' || p.k === 'town') add({ name: p.n, kind: p.k, x: p.x * LABELS.placeScale, z: p.z * LABELS.placeScale });
  for (const g of airfields ?? []) add({ name: g.name, kind: 'airfield', side: g.side, x: g.x, z: g.z });
  return out.sort((a, b) => a.d - b.d);
}
