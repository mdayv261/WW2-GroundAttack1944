// The 1944 countryside drawn between the mapped features (Phase 4 part B; docs/MAP_DATA.md A3, A10,
// A11). Pure functions, no rendering, so they can be tested:
//   - forest thinning: France's forests have grown since the war, so only part of today's mapped
//     forest is drawn as forest; the big old forests are kept, edges and small woods go first;
//   - bocage: the hedged small-field country of Normandy, within the game area;
//   - fields: small fields everywhere (before the post-war land consolidation), smaller still in
//     the bocage, with their summer crop colours.

import { sourced, estimate, unwrap } from '../aircraft/common.js';

export const COUNTRYSIDE_1944 = {
  // Forest area regained 60,000 km² from 1912 to 2012 (+0.7% a year) to 17.5 million ha in 2023
  // (S59). Linear regain puts 1944 at about 12.3 million ha: 70% of today's area.
  forestKept: estimate(0.7, 'S59: forest regained 60,000 km² from 1912 to 2012 and covered 17.5 million ha in 2023; at a steady regain, 1944 had about 70% of today\'s area. National figure applied to the game area'),
  forestNeighbourhood: estimate(3, 'Cells (100 m) either side used to judge whether a forest cell is deep inside a large forest or at an edge or in a small wood'),
  // Bocage areas inside the game area (west edge 1.0° W): west of the Caen plain (Bessin, the
  // Villers-Bocage country, towards Saint-Lô and the Cotentin just outside the area) and the Pays
  // d'Auge east of Caen. Boxes in degrees: [west, south, east, north].
  bocage: estimate([[-1.0, 48.6, -0.45, 49.35], [-0.05, 48.85, 0.45, 49.3]], 'S60 places the 1944 bocage fighting on the Cotentin and around Saint-Lô, just west of the area; the Bessin west of Caen and the Pays d\'Auge are taken as hedged country too. Boundaries estimated'),
  hedgeHeight: sourced(3.5, 'S60', 'Earth bank 3-12 ft topped by a hedge, barriers up to 16 ft: about 3.5 m taken'),
  bocageField: sourced(110, 'S60', '"Hundreds of irregular hedged enclosures" in a square mile: about 1.2 ha, some 110 m across'),
  fieldWidth: estimate(60, 'Typical width (m) of a field strip before the post-war consolidation (remembrement); not sourced'),
  fieldLength: estimate(250, 'Typical length (m) of a field strip before consolidation; not sourced'),
};

const C = unwrap(COUNTRYSIDE_1944);

/** A repeatable pseudo-random number 0..1 for integer coordinates (no state, same every run). */
export function hash2(i, j, salt = 0) {
  let h = (Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263) + Math.imul(salt | 0, 2246822519)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/**
 * Forest thinning: which of a tile's forest cells are drawn as 1944 forest. `isForest(c, r)` tells
 * whether a cell (column, row, may fall outside the tile) is mapped forest; (gi, gj) are the cell's
 * whole-area indices, for a repeatable choice across tile edges. A cell deep inside a large forest is
 * always kept; at the edge or in a small wood it is kept with a lower chance, so that about
 * `forestKept` of the forest survives.
 */
export function keepForest(isForest, c, r, gi, gj) {
  const n = C.forestNeighbourhood;
  let count = 0;
  let total = 0;
  for (let dr = -n; dr <= n; dr += 1) for (let dc = -n; dc <= n; dc += 1) {
    total += 1;
    if (isForest(c + dc, r + dr)) count += 1;
  }
  const interior = count / total; // 1 deep inside a forest, small at an edge or in a copse
  // Chance of keeping: everything above 75% interior, falling off towards the edges.
  const chance = Math.min(1, Math.max(0, (interior - EDGE_FLOOR) / (FULL_INTERIOR - EDGE_FLOOR)));
  return hash2(gi, gj, FOREST_SALT) < chance;
}
const FULL_INTERIOR = 0.75;
const EDGE_FLOOR = 0.2; // chosen so about 70% of the mapped forest survives (tested on the map tiles)
const FOREST_SALT = 17;

/**
 * The bocage field grid: rows of square fields `bocageField` m across, each row shifted along by
 * BOCAGE_ROW_SHIFT m (wrapped) so the hedges do not line up. Whole numbers, so the ground shader and
 * the hedgerow builder compute exactly the same grid.
 */
export const BOCAGE_ROW_SHIFT = 37;
export function bocageRowOffset(row) {
  const step = C.bocageField;
  return (((row * BOCAGE_ROW_SHIFT) % step) + step) % step;
}

/** True where the point (latitude, longitude) lies in the 1944 bocage. */
export function inBocage(lat, lon) {
  return C.bocage.some(([w, s, e, n]) => lon >= w && lon <= e && lat >= s && lat <= n);
}

export const COUNTRYSIDE = C;
