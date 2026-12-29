// Map pipeline: elevation. GDAL (Homebrew, D22) merges the Copernicus GLO-90 tiles and resamples
// them onto the game's grid, in the game's own projection (src/world/geo.js: equirectangular about
// the area centre, +Y north here because GDAL rows run north to south, the same as game +Z):
//   - fine grid: 100 m posts covering every 10 km tile (tile edges shared);
//   - overview grid: 250 m posts for the 2D map and distant terrain.
// Sea and missing data (no-data value -32768) read 0 m.

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { CENTRE, areaBounds, tileCount, TILE_SIZE } from '../../src/world/geo.js';

/** PROJ string of the game projection (geo.js uses the same radius and centre). */
export const GAME_PROJECTION = `+proj=eqc +lat_ts=${CENTRE.lat} +lat_0=${CENTRE.lat} +lon_0=${CENTRE.lon} +x_0=0 +y_0=0 +R=6371008.8 +units=m +no_defs`;

/**
 * Resample the elevation to posts every `step` metres from the area's north-west corner.
 * Returns { elevation: Int16Array, cols, rows, step, minX, minZ }.
 */
export function elevationGrid(work, demDir, step, name) {
  const b = areaBounds();
  const { cols: tc, rows: tr } = tileCount();
  const cols = Math.round((tc * TILE_SIZE) / step) + 1;
  const rows = Math.round((tr * TILE_SIZE) / step) + 1;
  const out = `${work}/${name}.bil`;
  if (!existsSync(out)) {
    const vrt = `${work}/dem.vrt`;
    if (!existsSync(vrt)) {
      const tifs = readdirSync(demDir).filter((f) => f.endsWith('.tif')).map((f) => `${demDir}/${f}`);
      execFileSync('gdalbuildvrt', ['-q', vrt, ...tifs]);
    }
    // Cells centred on the posts: the extent reaches half a step beyond the first and last post.
    const west = b.minX - step / 2;
    const east = b.minX + (cols - 1) * step + step / 2;
    const north = -b.minZ + step / 2; // projection y = -game z
    const south = -(b.minZ + (rows - 1) * step) - step / 2;
    execFileSync('gdalwarp', ['-q', '-overwrite', '-t_srs', GAME_PROJECTION, '-te', west, south, east, north, '-ts', cols, rows,
      '-r', 'bilinear', '-ot', 'Int16', '-dstnodata', '-32768', '-of', 'ENVI', vrt, out].map(String));
  }
  const bytes = readFileSync(out);
  const elevation = new Int16Array(bytes.buffer, bytes.byteOffset, cols * rows).slice();
  for (let k = 0; k < elevation.length; k += 1) if (elevation[k] < 0) elevation[k] = 0;
  return { elevation, cols, rows, step, minX: b.minX, minZ: b.minZ };
}

/** The (ELEV_N × ELEV_N) posts of tile (i, j) from the fine grid. */
export function tileElevation(grid, i, j, n) {
  const per = TILE_SIZE / grid.step;
  const out = new Int16Array(n * n);
  for (let r = 0; r < n; r += 1) {
    const src = (j * per + r) * grid.cols + i * per;
    out.set(grid.elevation.subarray(src, src + n), r * n);
  }
  return out;
}
