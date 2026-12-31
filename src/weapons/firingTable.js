// Firing tables worked out from a round's drag (src/weapons/ballistics.js), as the crews and pilots
// used printed ones: time of flight and drop by distance. Built once per round and cached. Pure.

import { flyTo } from './ballistics.js';

const TABLES = new Map();
export const TABLE_STEP = 100; // m

/** The table for `key` (a gun type): [[distance, time, drop], ...] out to maxRange. */
export function firingTable(key, round, velocity, maxRange) {
  if (TABLES.has(key)) return TABLES.get(key);
  const rows = [[0, 0, 0]];
  for (let d = TABLE_STEP; d <= maxRange + TABLE_STEP * 4; d += TABLE_STEP) {
    const r = flyTo(round, velocity, d, 500, 1 / 1000);
    if (!r) break;
    rows.push([d, r.t, r.drop]);
  }
  TABLES.set(key, rows);
  return rows;
}

/** Time of flight (s) and drop (m) at distance d from a table (extended straight beyond its end). */
export function lookUp(rows, d) {
  const k = Math.max(0, Math.min(rows.length - 2, Math.floor(d / TABLE_STEP)));
  const [d0, t0, h0] = rows[k];
  const [d1, t1, h1] = rows[k + 1];
  const f = Math.max(0, (d - d0) / (d1 - d0));
  return { t: t0 + (t1 - t0) * f, drop: h0 + (h1 - h0) * f };
}
