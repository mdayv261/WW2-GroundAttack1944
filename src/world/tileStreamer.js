// Streams the world's 10 km tiles around the aircraft (D43): tiles within `radius` tiles of the one
// below the aircraft are fetched (deflate-compressed, public/map/tiles/) and handed to the terrain
// and to the renderer; tiles left more than `radius + 1` behind are dropped. The full-area overview
// (250 m elevation) is loaded once at the start, so there is always ground under the aircraft.
// Browser-only (fetch, DecompressionStream); the data it produces is plain (terrain.js).

import { tileOf, tileCount } from './geo.js';
import { decodeTile, tileFile } from './tileFormat.js';

/** Display choices (not physical data). */
export const STREAM = Object.freeze({
  radius: 3, // tiles each way: 7 × 7 tiles, 70 km across, around the aircraft
  maxLoading: 4, // tiles fetched at once
});

async function inflate(response) {
  const stream = response.body.pipeThrough(new DecompressionStream('deflate'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/**
 * baseUrl: where public/map/ is served (import.meta.env.BASE_URL + 'map/').
 * handlers: { onTile(tile), onDrop(i, j) }.
 */
export function createTileStreamer(baseUrl, terrain, handlers = {}) {
  const { cols, rows } = tileCount();
  const loaded = new Set();
  const loading = new Set();
  const failed = new Set();
  let centre = null;

  async function load(i, j) {
    const k = `${i},${j}`;
    loading.add(k);
    try {
      const res = await fetch(`${baseUrl}${tileFile(i, j)}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const tile = decodeTile(await inflate(res));
      loading.delete(k);
      // The aircraft may have moved on while this tile was loading.
      if (!centre || Math.abs(i - centre.i) > STREAM.radius + 1 || Math.abs(j - centre.j) > STREAM.radius + 1) return;
      terrain.addTile(tile);
      loaded.add(k);
      handlers.onTile?.(tile);
    } catch (e) {
      loading.delete(k);
      failed.add(k);
      console.warn(`map tile ${k} failed: ${e.message}`);
    }
  }

  /** Tiles wanted around (i, j), nearest first. */
  function wanted(c) {
    const out = [];
    for (let dj = -STREAM.radius; dj <= STREAM.radius; dj += 1) {
      for (let di = -STREAM.radius; di <= STREAM.radius; di += 1) {
        const i = c.i + di;
        const j = c.j + dj;
        if (i >= 0 && j >= 0 && i < cols && j < rows) out.push([i, j, Math.max(Math.abs(di), Math.abs(dj))]);
      }
    }
    return out.sort((a, b) => a[2] - b[2]);
  }

  return {
    /** Load the overview grid once: { cols, rows, step, minX, minZ } + elevation. */
    async loadOverview() {
      const res = await fetch(`${baseUrl}overview.bin`);
      if (!res.ok) throw new Error(`overview: HTTP ${res.status}`);
      const bytes = await inflate(res);
      const head = new Int32Array(bytes.buffer, bytes.byteOffset, 5);
      const [c, r, step, minX, minZ] = head;
      const elevation = new Int16Array(bytes.buffer.slice(bytes.byteOffset + 20, bytes.byteOffset + 20 + c * r * 2));
      const overview = { elevation, cols: c, rows: r, step, minX, minZ };
      terrain.setOverview(overview);
      return overview;
    },
    /** Call every frame with the aircraft's position. */
    update(x, z) {
      centre = tileOf(x, z);
      for (const k of [...loaded]) {
        const [i, j] = k.split(',').map(Number);
        if (Math.abs(i - centre.i) > STREAM.radius + 1 || Math.abs(j - centre.j) > STREAM.radius + 1) {
          loaded.delete(k);
          terrain.removeTile(i, j);
          handlers.onDrop?.(i, j);
        }
      }
      for (const [i, j] of wanted(centre)) {
        if (loading.size >= STREAM.maxLoading) break;
        const k = `${i},${j}`;
        if (!loaded.has(k) && !loading.has(k) && !failed.has(k)) load(i, j);
      }
    },
    /** Resolve once the tiles right around (x, z) are loaded (before a runway start). */
    async ready(x, z, within = 1) {
      this.update(x, z);
      const c = tileOf(x, z);
      for (let n = 0; n < 600; n += 1) {
        const missing = wanted(c).filter(([i, j, d]) => d <= within && !loaded.has(`${i},${j}`) && !failed.has(`${i},${j}`));
        if (missing.length === 0) return;
        this.update(x, z);
        await new Promise((r) => setTimeout(r, 50));
      }
    },
    get loadedCount() { return loaded.size; },
  };
}
