// Geography: the game area and the conversion between latitude/longitude and game metres.
// Game axes (DECISIONS D2): +X east, +Y up, +Z south, origin at the area centre. A local flat
// projection (equirectangular about the centre latitude) is used: over the 400 km area the
// scale error is under 0.5% at the edges, far below what a pilot can see; distances within a
// 60 km neighbourhood are accurate to about 0.1%. Shared by the map pipeline and the game.

/** The game area (brief section 6). */
export const AREA = Object.freeze({ south: 47.0, north: 50.2, west: -1.0, east: 4.5 });
export const CENTRE = Object.freeze({ lat: (AREA.south + AREA.north) / 2, lon: (AREA.west + AREA.east) / 2 });

/** Mean Earth radius, m (IUGG). */
const EARTH_RADIUS = 6371008.8;
const RAD = Math.PI / 180;
const M_PER_DEG_LAT = EARTH_RADIUS * RAD;
const M_PER_DEG_LON = EARTH_RADIUS * RAD * Math.cos(CENTRE.lat * RAD);

/** Latitude/longitude (degrees) to game x (east) and z (south), metres. */
export function toGame(lat, lon) {
  return { x: (lon - CENTRE.lon) * M_PER_DEG_LON, z: -(lat - CENTRE.lat) * M_PER_DEG_LAT };
}

/** Game x, z (metres) back to latitude/longitude (degrees). */
export function toLatLon(x, z) {
  return { lat: CENTRE.lat - z / M_PER_DEG_LAT, lon: CENTRE.lon + x / M_PER_DEG_LON };
}

/** The area's extent in game metres. */
export function areaBounds() {
  const sw = toGame(AREA.south, AREA.west);
  const ne = toGame(AREA.north, AREA.east);
  return { minX: sw.x, maxX: ne.x, minZ: ne.z, maxZ: sw.z };
}

/** Tile size (m) of the streamed 3D world (D43). */
export const TILE_SIZE = 10000;

/** Tile column and row containing game point (x, z); tile (0, 0) is the area's north-west corner. */
export function tileOf(x, z) {
  const b = areaBounds();
  return { i: Math.floor((x - b.minX) / TILE_SIZE), j: Math.floor((z - b.minZ) / TILE_SIZE) };
}

/** Game-metre bounds of tile (i, j). */
export function tileBounds(i, j) {
  const b = areaBounds();
  const minX = b.minX + i * TILE_SIZE;
  const minZ = b.minZ + j * TILE_SIZE;
  return { minX, maxX: minX + TILE_SIZE, minZ, maxZ: minZ + TILE_SIZE };
}

/** Number of tile columns and rows covering the area. */
export function tileCount() {
  const b = areaBounds();
  return { cols: Math.ceil((b.maxX - b.minX) / TILE_SIZE), rows: Math.ceil((b.maxZ - b.minZ) / TILE_SIZE) };
}
