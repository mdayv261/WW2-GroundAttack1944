// The ground under the aircraft: height and surface at any point, from the loaded tiles (100 m
// elevation) or, where no tile is loaded, the full-area overview (250 m). Pure data: no rendering,
// so the physics can use it (D3). The flight model reaches it through `state.ground`, an object
// with height(x, z) and surface(x, z); without one, the ground is the flat plane y = 0 (tests).

import { tileOf, tileBounds } from './geo.js';
import { ELEV_N, ELEV_STEP, COVER_N, COVER_STEP, COVER } from './tileFormat.js';

/** Surface names the undercarriage knows (src/aircraft/common.js runway table). */
const SURFACE_OF = { [COVER.FIELD]: 'grass', [COVER.FOREST]: 'grass', [COVER.TOWN]: 'grass', [COVER.WATER]: 'water', [COVER.SEA]: 'water' };

/** Bilinear interpolation in a row-major grid of n columns and m rows at fractional (u, v). */
function bilinear(grid, n, m, u, v) {
  const c = Math.max(0, Math.min(n - 2, Math.floor(u)));
  const r = Math.max(0, Math.min(m - 2, Math.floor(v)));
  const fu = Math.max(0, Math.min(1, u - c));
  const fv = Math.max(0, Math.min(1, v - r));
  const a = grid[r * n + c];
  const b = grid[r * n + c + 1];
  const d = grid[(r + 1) * n + c];
  const e = grid[(r + 1) * n + c + 1];
  return (a * (1 - fu) + b * fu) * (1 - fv) + (d * (1 - fu) + e * fu) * fv;
}

export function createTerrain() {
  const tiles = new Map(); // "i,j" -> { elevation, cover, box }
  let overview = null; // { elevation: Int16Array, cols, rows, step, minX, minZ }
  const flats = []; // airfields: { contains(x, z), height, surface }

  const tileAt = (x, z) => {
    const { i, j } = tileOf(x, z);
    return tiles.get(`${i},${j}`);
  };

  const terrain = {
    /** Add a decoded tile ({ i, j, elevation, cover }). */
    addTile(t) { tiles.set(`${t.i},${t.j}`, { ...t, box: tileBounds(t.i, t.j) }); },
    removeTile(i, j) { tiles.delete(`${i},${j}`); },
    hasTile: (i, j) => tiles.has(`${i},${j}`),
    get tileCount() { return tiles.size; },
    /** The full-area elevation grid. */
    setOverview(o) { overview = o; },
    /** A flattened area (an airfield) with its own height and surface. */
    addFlat(flat) { flats.push(flat); },

    /** Ground height (m above sea level) at game point (x, z). */
    height(x, z) {
      for (const f of flats) if (f.contains(x, z)) return f.height;
      const t = tileAt(x, z);
      if (t) return Math.max(0, bilinear(t.elevation, ELEV_N, ELEV_N, (x - t.box.minX) / ELEV_STEP, (z - t.box.minZ) / ELEV_STEP));
      if (overview) {
        return Math.max(0, bilinear(overview.elevation, overview.cols, overview.rows, (x - overview.minX) / overview.step, (z - overview.minZ) / overview.step));
      }
      return 0;
    },

    /** Land-cover code at (x, z) (COVER), or null where no tile is loaded. */
    cover(x, z) {
      const t = tileAt(x, z);
      if (!t) return null;
      const c = Math.min(COVER_N - 1, Math.max(0, Math.floor((x - t.box.minX) / COVER_STEP)));
      const r = Math.min(COVER_N - 1, Math.max(0, Math.floor((z - t.box.minZ) / COVER_STEP)));
      return t.cover[r * COVER_N + c];
    },

    /** Surface for the wheels: 'paved' (runways), 'grass', or 'water'. */
    surface(x, z) {
      for (const f of flats) if (f.contains(x, z)) return f.surface(x, z);
      return SURFACE_OF[terrain.cover(x, z)] ?? 'grass';
    },
  };
  return terrain;
}
