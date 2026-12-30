// Map pipeline step 3: build the published map from data/raw/work/ (run scripts/map/extract.sh first).
//   - every OpenStreetMap feature is classified and corrected to 1944 (src/world/corrections1944.js);
//   - lines (roads, railways, rivers, coast) are simplified and cut into the 10 km tiles;
//   - forests, water and built-up areas are painted into each tile's 100 m land-cover grid, and the
//     towns are then shrunk to their 1936 size (src/world/towns1944.js);
//   - churches become points (an area's centre), one per building (rule 9, Phase 4 part B), and
//     railway stations and halts points too (rule 10);
//   - elevation comes from GDAL (scripts/map/elevation.mjs);
//   - writes public/map/tiles/*.bin (deflate) and public/map/overview.bin + overview.json for the 2D map.
// Run: npm run map (download, extract, build). Takes a few minutes.

import { createReadStream, mkdirSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { deflateSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { toGame, tileCount, tileBounds, TILE_SIZE } from '../../src/world/geo.js';
import { classify } from '../../src/world/corrections1944.js';
import { simplify, clipLine, fillPolygon, bounds, mergeChurches } from '../../src/world/lineTools.js';
import { encodeTile, ELEV_N, COVER_N, COVER_STEP, COVER, tileFile } from '../../src/world/tileFormat.js';
import { shrinkTowns } from './towns.mjs';
import { elevationGrid, tileElevation } from './elevation.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const WORK = `${ROOT}data/raw/work`;
const OUT = `${ROOT}public/map`;

/** Pipeline settings (display and size choices, D43). */
export const BUILD = Object.freeze({
  tileTolerance: 10, // m, line simplification inside tiles
  overviewTolerance: 150, // m, for the 2D map
  overviewWaterArea: 2e6, // m², smallest lake or river area drawn on the 2D map
  overviewForestArea: 1e7, // m², smallest forest drawn on the 2D map
  churchMerge: 40, // m: a place-of-worship point and its church building closer than this are one church
});
const BIT = { forest: 1, town: 2, water: 4 };

const { cols: TC, rows: TR } = tileCount();
const key = (i, j) => j * TC + i;
const lines = new Map(); // tile key -> { road: [], rail: [], river: [], coast: [] }
const flags = new Map(); // tile key -> Uint8Array cover bits
const places = [];
const churches = []; // { x, z, cathedral }
const stations = []; // { x, z, halt }
const runways = [];
const overview = { road: [], rail: [], river: [], coast: [], water: [], forest: [], places: [] };

const project = (coords) => coords.map(([lon, lat]) => { const p = toGame(lat, lon); return [p.x, p.z]; });
const area = (ring) => { let s = 0; for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) s += (ring[j][0] - ring[i][0]) * (ring[j][1] + ring[i][1]); return Math.abs(s / 2); };
const flat = (pts, origin = [0, 0], unit = 1) => pts.flatMap(([x, z]) => [Math.round((x - origin[0]) / unit), Math.round((z - origin[1]) / unit)]);

function tilesUnder(b) {
  const out = [];
  const t0 = tileRange(b.minX, b.minZ);
  const t1 = tileRange(b.maxX, b.maxZ);
  for (let j = Math.max(0, t0.j); j <= Math.min(TR - 1, t1.j); j += 1) {
    for (let i = Math.max(0, t0.i); i <= Math.min(TC - 1, t1.i); i += 1) out.push([i, j]);
  }
  return out;
}
function tileRange(x, z) {
  const b0 = tileBounds(0, 0);
  return { i: Math.floor((x - b0.minX) / TILE_SIZE), j: Math.floor((z - b0.minZ) / TILE_SIZE) };
}

function addLine(layer, kind, pts) {
  const simple = simplify(pts, BUILD.tileTolerance);
  for (const [i, j] of tilesUnder(bounds(simple))) {
    const box = tileBounds(i, j);
    for (const piece of clipLine(simple, box)) {
      if (!lines.has(key(i, j))) lines.set(key(i, j), { road: [], rail: [], river: [], coast: [] });
      lines.get(key(i, j))[layer].push({ k: kind, p: flat(piece, [box.minX, box.minZ]) });
    }
  }
  const forMap = (layer === 'road' && kind === 'main') || (layer === 'rail' && kind === 'main') || layer === 'river' || layer === 'coast';
  if (forMap) overview[layer].push({ k: kind, p: flat(simplify(pts, BUILD.overviewTolerance), [0, 0], 10) });
}

function paintArea(bit, rings) {
  for (const [i, j] of tilesUnder(bounds(rings[0]))) {
    const box = tileBounds(i, j);
    if (!flags.has(key(i, j))) flags.set(key(i, j), new Uint8Array(COVER_N * COVER_N));
    fillPolygon(rings, flags.get(key(i, j)), COVER_N, COVER_N, box.minX, box.minZ, COVER_STEP, bit, 'or');
  }
}

function handle(feature) {
  const g = feature.geometry;
  const tags = feature.properties ?? {};
  if (!g) return;
  if (tags.aeroway === 'runway' && g.type === 'LineString') {
    runways.push({ ref: tags.ref, surface: tags.surface, p: project(g.coordinates) });
    return;
  }
  const geom = g.type === 'Point' ? 'point' : g.type.includes('Polygon') && tags.natural !== 'coastline' ? 'area' : 'line';
  const c = classify(tags, geom);
  if (!c) return;
  if (c.layer === 'station') {
    const p = toGame(g.coordinates[1], g.coordinates[0]);
    stations.push({ x: p.x, z: p.z, halt: c.kind === 'halt' });
    return;
  }
  if (c.layer === 'church') {
    const ring = g.type === 'Point' ? [g.coordinates] : g.type === 'Polygon' ? g.coordinates[0] : g.type === 'MultiPolygon' ? g.coordinates[0][0] : g.coordinates;
    const pts = project(ring);
    const x = pts.reduce((s, p) => s + p[0], 0) / pts.length;
    const z = pts.reduce((s, p) => s + p[1], 0) / pts.length;
    churches.push({ x, z, cathedral: c.kind === 'cathedral' });
    return;
  }
  if (c.layer === 'place') {
    const p = toGame(g.coordinates[1], g.coordinates[0]);
    places.push({ name: tags.name, kind: c.kind, x: p.x, z: p.z, population: Number(tags.population) || null });
    return;
  }
  const polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : null;
  if (geom === 'line') {
    const parts = g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' ? g.coordinates : polys.map((p) => p[0]);
    for (const part of parts) addLine(c.layer, c.kind, project(part));
    return;
  }
  for (const poly of polys) {
    const rings = poly.map(project);
    paintArea(BIT[c.layer], rings);
    const a = area(rings[0]);
    if (c.layer === 'water' && a > BUILD.overviewWaterArea) overview.water.push(flat(simplify(rings[0], BUILD.overviewTolerance), [0, 0], 10));
    if (c.layer === 'forest' && a > BUILD.overviewForestArea) overview.forest.push(flat(simplify(rings[0], BUILD.overviewTolerance * 2), [0, 0], 10));
  }
}

async function readFeatures() {
  const rl = createInterface({ input: createReadStream(`${WORK}/features.geojsonseq`), crlfDelay: Infinity });
  let n = 0;
  for await (const line of rl) {
    const text = line.replace(/^\u001e/, '').trim(); // RFC 8142 record separator
    if (!text) continue;
    handle(JSON.parse(text));
    n += 1;
    if (n % 500000 === 0) console.log(`  ${n} features`);
  }
  return n;
}

async function main() {
  mkdirSync(`${OUT}/tiles`, { recursive: true });
  console.log('elevation');
  const fine = elevationGrid(WORK, `${ROOT}data/raw/dem`, 100, 'elev100');
  const coarse = elevationGrid(WORK, `${ROOT}data/raw/dem`, 250, 'elev250');
  console.log('features');
  console.log(`  ${await readFeatures()} features read, ${places.length} places, ${runways.length} runways`);

  console.log(`  ${churches.length} church records`);
  const churchList = mergeChurches(churches, BUILD.churchMerge);
  console.log(`  ${churchList.length} churches after merging, ${stations.length} stations`);

  console.log('towns');
  const townReport = shrinkTowns(flags, places, TC, TR, BIT.town);

  console.log('tiles');
  let bytes = 0;
  for (let j = 0; j < TR; j += 1) {
    for (let i = 0; i < TC; i += 1) {
      const elevation = tileElevation(fine, i, j, ELEV_N);
      const bits = flags.get(key(i, j)) ?? new Uint8Array(COVER_N * COVER_N);
      const cover = new Uint8Array(COVER_N * COVER_N);
      for (let r = 0; r < COVER_N; r += 1) {
        for (let c = 0; c < COVER_N; c += 1) {
          const k = r * COVER_N + c;
          const h = elevation[r * ELEV_N + c] + elevation[r * ELEV_N + c + 1] + elevation[(r + 1) * ELEV_N + c] + elevation[(r + 1) * ELEV_N + c + 1];
          cover[k] = h <= 0 ? COVER.SEA : bits[k] & BIT.water ? COVER.WATER : bits[k] & BIT.town ? COVER.TOWN : bits[k] & BIT.forest ? COVER.FOREST : COVER.FIELD;
        }
      }
      const box = tileBounds(i, j);
      const features = lines.get(key(i, j)) ?? { road: [], rail: [], river: [], coast: [] };
      features.churches = churchList.filter((p) => p.x >= box.minX && p.x < box.maxX && p.z >= box.minZ && p.z < box.maxZ)
        .flatMap((p) => [Math.round(p.x - box.minX), Math.round(p.z - box.minZ), p.cathedral ? 1 : 0]);
      features.stations = stations.filter((p) => p.x >= box.minX && p.x < box.maxX && p.z >= box.minZ && p.z < box.maxZ)
        .flatMap((p) => [Math.round(p.x - box.minX), Math.round(p.z - box.minZ), p.halt ? 0 : 1]);
      features.places = places.filter((p) => p.x >= box.minX && p.x < box.maxX && p.z >= box.minZ && p.z < box.maxZ)
        .map((p) => ({ n: p.name, k: p.kind, x: Math.round(p.x - box.minX), z: Math.round(p.z - box.minZ) }));
      const file = deflateSync(encodeTile(i, j, features, elevation, cover), { level: 9 });
      writeFileSync(`${OUT}/${tileFile(i, j)}`, file);
      bytes += file.length;
    }
  }

  console.log('overview');
  overview.places = places.filter((p) => p.kind !== 'village').map((p) => ({ n: p.name, k: p.kind, x: Math.round(p.x / 10), z: Math.round(p.z / 10) }));
  const header = new Int32Array([coarse.cols, coarse.rows, coarse.step, Math.round(coarse.minX), Math.round(coarse.minZ)]);
  const ov = Buffer.concat([Buffer.from(header.buffer), Buffer.from(coarse.elevation.buffer)]);
  writeFileSync(`${OUT}/overview.bin`, deflateSync(ov, { level: 9 }));
  writeFileSync(`${OUT}/overview.json`, JSON.stringify(overview));
  writeFileSync(`${WORK}/runways.json`, JSON.stringify(runways));
  writeFileSync(`${WORK}/towns-report.json`, JSON.stringify(townReport, null, 1));
  console.log(`tiles: ${TC * TR}, ${(bytes / 1048576).toFixed(1)} MB`);
}

await main();
