// Downloads the raw map data once into data/raw/ (git-ignored; never committed). Approved by the
// product owner (D22): the nine Geofabrik OpenStreetMap extracts (about 1.8 GB) and the Copernicus
// GLO-90 elevation tiles covering the area (about 130 MB). Files already present are skipped, so the
// script can be run again safely. Run: node scripts/map/download.mjs

import { existsSync, mkdirSync, statSync, createWriteStream, renameSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { AREA } from '../../src/world/geo.js';

const RAW = fileURLToPath(new URL('../../data/raw/', import.meta.url));

/** Old French regions that together cover the area (docs/MAP_DATA.md). */
export const OSM_REGIONS = [
  'basse-normandie', 'haute-normandie', 'picardie', 'ile-de-france', 'centre',
  'champagne-ardenne', 'pays-de-la-loire', 'bourgogne', 'nord-pas-de-calais',
];

const osmUrl = (r) => `https://download.geofabrik.de/europe/france/${r}-latest.osm.pbf`;

/** Copernicus GLO-90 tile name for the one-degree square whose south-west corner is (lat, lon). */
export function demTileName(lat, lon) {
  const ns = lat >= 0 ? 'N' : 'S';
  const ew = lon >= 0 ? 'E' : 'W';
  const la = String(Math.abs(lat)).padStart(2, '0');
  const lo = String(Math.abs(lon)).padStart(3, '0');
  return `Copernicus_DSM_COG_30_${ns}${la}_00_${ew}${lo}_00_DEM`;
}

/** Every one-degree elevation tile touching the area. */
export function demTiles() {
  const tiles = [];
  for (let lat = Math.floor(AREA.south); lat < AREA.north; lat += 1) {
    for (let lon = Math.floor(AREA.west); lon < AREA.east; lon += 1) tiles.push(demTileName(lat, lon));
  }
  return tiles;
}
const demUrl = (name) => `https://copernicus-dem-90m.s3.amazonaws.com/${name}/${name}.tif`;

async function fetchTo(url, path) {
  if (existsSync(path) && statSync(path).size > 0) return 'kept';
  const res = await fetch(url, { headers: { 'User-Agent': 'ww2-groundattack-map-script' } });
  if (!res.ok) return `HTTP ${res.status}`;
  const part = `${path}.part`;
  await pipeline(Readable.fromWeb(res.body), createWriteStream(part));
  renameSync(part, path);
  return `${(statSync(path).size / 1048576).toFixed(0)} MB`;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  mkdirSync(`${RAW}osm`, { recursive: true });
  mkdirSync(`${RAW}dem`, { recursive: true });
  for (const name of demTiles()) console.log('elevation', name, await fetchTo(demUrl(name), `${RAW}dem/${name}.tif`));
  for (const r of OSM_REGIONS) console.log('osm', r, await fetchTo(osmUrl(r), `${RAW}osm/${r}.osm.pbf`));
}
