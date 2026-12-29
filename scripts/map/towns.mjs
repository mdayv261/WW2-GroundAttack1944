// Map pipeline: shrink the built-up areas to their 1944 size (rule 7, assumption A4, D43).
// Every built-up cell (100 m) is given to the nearest town or village (OSM place) within
// TOWNS.reach. Then, for each place:
//   - a main town with census figures (src/world/towns1944.js) keeps the share of today's built-up
//     cells that its 1936 population bears to today's, nearest the centre first (towns were denser
//     then, so this errs small);
//   - another town keeps TOWNS.otherTownShare of its cells, nearest the centre;
//   - a village keeps the cells within TOWNS.villageCore of its centre (the old core).
// Cells with no place within reach (modern estates and industrial zones) are cleared.

import { tileBounds } from '../../src/world/geo.js';
import { COVER_N, COVER_STEP } from '../../src/world/tileFormat.js';
import { TOWNS_1944 } from '../../src/world/towns1944.js';

/** Estimates (docs/MAP_DATA.md, assumption A4). */
export const TOWNS = Object.freeze({
  reach: 4000, // m: built-up land further than this from any town or village is post-war
  otherTownShare: 0.6, // share of today's built-up area kept for towns without census figures
  villageCore: 300, // m: radius of a village's old core
  minimumShare: 0.05,
});
const BUCKET = 5000; // m, spatial hash cell for the nearest-place search

export function shrinkTowns(flags, places, tileCols, tileRows, townBit) {
  const hash = new Map();
  places.forEach((p, idx) => {
    const k = `${Math.floor(p.x / BUCKET)},${Math.floor(p.z / BUCKET)}`;
    if (!hash.has(k)) hash.set(k, []);
    hash.get(k).push(idx);
  });
  const nearest = (x, z) => {
    let best = -1;
    let bestD = TOWNS.reach;
    const bx = Math.floor(x / BUCKET);
    const bz = Math.floor(z / BUCKET);
    for (let dz = -1; dz <= 1; dz += 1) for (let dx = -1; dx <= 1; dx += 1) {
      for (const idx of hash.get(`${bx + dx},${bz + dz}`) ?? []) {
        const d = Math.hypot(places[idx].x - x, places[idx].z - z);
        if (d < bestD) { bestD = d; best = idx; }
      }
    }
    return [best, bestD];
  };

  // Group built-up cells by their place.
  const groups = new Map(); // place index -> [[gridRef, cellIndex, distance]]
  let cleared = 0;
  for (const [tileKey, grid] of flags) {
    const i = tileKey % tileCols;
    const j = Math.floor(tileKey / tileCols);
    const box = tileBounds(i, j);
    for (let k = 0; k < grid.length; k += 1) {
      if (!(grid[k] & townBit)) continue;
      const x = box.minX + ((k % COVER_N) + 0.5) * COVER_STEP;
      const z = box.minZ + (Math.floor(k / COVER_N) + 0.5) * COVER_STEP;
      const [idx, d] = nearest(x, z);
      if (idx < 0) { grid[k] &= ~townBit; cleared += 1; continue; }
      if (!groups.has(idx)) groups.set(idx, []);
      groups.get(idx).push([grid, k, d]);
    }
  }

  const report = { cleared, towns: {} };
  for (const [idx, cells] of groups) {
    const p = places[idx];
    const census = TOWNS_1944[p.name];
    let keep;
    if (census && p.kind !== 'village') {
      const share = Math.max(TOWNS.minimumShare, Math.min(1, census.p1936 / census.latest));
      keep = Math.ceil(share * cells.length);
      report.towns[p.name] = { cellsToday: cells.length, kept: keep, share: Number(share.toFixed(3)) };
    } else if (p.kind === 'city' || p.kind === 'town') keep = Math.ceil(TOWNS.otherTownShare * cells.length);
    else keep = cells.filter((c) => c[2] <= TOWNS.villageCore).length;
    cells.sort((a, b) => a[2] - b[2]);
    for (let n = keep; n < cells.length; n += 1) cells[n][0][cells[n][1]] &= ~townBit;
  }
  return report;
}
