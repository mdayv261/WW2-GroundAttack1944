// Towns and villages (Phase 4 part B): railway stations (brown buildings with a platform beside the
// track, D50), low-poly houses with pitched roofs on the built-up cells,
// packed tighter towards the centre of a town, and a church with a tower and spire at every church
// position from the map (rule 9; a larger church where OpenStreetMap marks a cathedral). Far from the
// aircraft the houses give way to the simple blocks of part A. All drawn as instanced meshes.
// Reads the terrain and the tile; never changes them.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { tileBounds } from '../world/geo.js';
import { COVER, COVER_N, COVER_STEP } from '../world/tileFormat.js';
import { hash2 } from '../world/countryside1944.js';
import { LANDMARKS } from '../world/landmarks1944.js';

/** Display choices (not geographical data). */
const LOOK = {
  housesPerCell: [2, 9], // in a lone built-up cell .. in the middle of a town
  densityRadius: 2, // cells either side used to judge how central a cell is
  house: { width: [7, 13], depth: [6, 9], wall: [5, 9], roof: 3.5 },
  walls: [0xd8ceb8, 0xc9bda5, 0xb9ad98, 0xa89880, 0xcdbf9f],
  roofs: [0x5a5a5e, 0x6a5048, 0x8a5440, 0x4e4e52, 0x7a4a3a], // slate and old tile
  blocksPerCell: 2,
  blockColours: [0x8c7f70, 0x9d8f7c, 0x7f7468],
  church: { stone: 0xcfc6b2, roof: 0x55565a, length: 26, width: 10, wall: 10, tower: 5.5, towerHeight: 18, spire: 14, scale: [0.8, 1.25] },
  cathedralScale: 2.4,
  landmarkClear: 400, // m: no generic church this close to a landmark model
  station: { colour: 0x7a5236, roof: 0x4a3426, platform: 0x8e8a80, building: [26, 10, 8], halt: [8, 5, 4], platformLength: [140, 60], trackGap: 4, reach: 150 },
};

const range = ([a, b], t) => a + (b - a) * t;

/** A gable-roofed house shape of unit size: walls 0..1 high, roof ridge along x. */
function roofGeometry() {
  const shape = new THREE.Shape([new THREE.Vector2(-0.5, 0), new THREE.Vector2(0.5, 0), new THREE.Vector2(0, 1)]);
  const g = new THREE.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false });
  g.translate(0, 0, -0.5);
  g.rotateY(Math.PI / 2); // ridge along x
  return g;
}

/** Built-up cells of a tile inside a sub-block, with how central each is (0..1). */
export function townCells(cover, c0, r0, size) {
  const R = LOOK.densityRadius;
  const out = [];
  for (let r = r0; r < r0 + size; r += 1) for (let c = c0; c < c0 + size; c += 1) {
    if (cover[r * COVER_N + c] !== COVER.TOWN) continue;
    let n = 0;
    let total = 0;
    for (let dr = -R; dr <= R; dr += 1) for (let dc = -R; dc <= R; dc += 1) {
      const cc = c + dc;
      const rr = r + dr;
      if (cc < 0 || rr < 0 || cc >= COVER_N || rr >= COVER_N) continue;
      total += 1;
      if (cover[rr * COVER_N + cc] === COVER.TOWN) n += 1;
    }
    out.push({ c, r, density: n / total });
  }
  return out;
}

/** Houses (walls and roofs) on the given cells. */
export function houseMeshes(terrain, tile, cells) {
  const box = tileBounds(tile.i, tile.j);
  const placements = [];
  for (const cell of cells) {
    const count = Math.round(range(LOOK.housesPerCell, cell.density));
    const turn = hash2(tile.i * COVER_N + cell.c, tile.j * COVER_N + cell.r, 3) * Math.PI; // a street direction per cell
    for (let k = 0; k < count; k += 1) {
      const u = hash2(cell.c * 31 + k, cell.r * 17 + tile.i, 5);
      const v = hash2(cell.c * 13 + tile.j, cell.r * 29 + k, 7);
      const x = box.minX + (cell.c + 0.1 + 0.8 * u) * COVER_STEP;
      const z = box.minZ + (cell.r + 0.1 + 0.8 * v) * COVER_STEP;
      placements.push({ x, z, turn, t: hash2(k, cell.c + cell.r * 101, 11) });
    }
  }
  if (!placements.length) return null;
  const H = LOOK.house;
  const walls = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new THREE.MeshLambertMaterial({ color: 0xffffff }), placements.length);
  const roofs = new THREE.InstancedMesh(roofGeometry(), new THREE.MeshLambertMaterial({ color: 0xffffff }), placements.length);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const colour = new THREE.Color();
  placements.forEach((p, n) => {
    const w = range(H.width, p.t);
    const d = range(H.depth, 1 - p.t);
    const h = range(H.wall, hash2(n, p.t * 1000, 13));
    const y = terrain.height(p.x, p.z);
    q.setFromAxisAngle(up, p.turn);
    m.compose(new THREE.Vector3(p.x, y, p.z), q, new THREE.Vector3(w, h, d));
    walls.setMatrixAt(n, m);
    walls.setColorAt(n, colour.setHex(LOOK.walls[n % LOOK.walls.length]));
    m.compose(new THREE.Vector3(p.x, y + h, p.z), q, new THREE.Vector3(w, H.roof, d));
    roofs.setMatrixAt(n, m);
    roofs.setColorAt(n, colour.setHex(LOOK.roofs[(n * 7) % LOOK.roofs.length]));
  });
  const group = new THREE.Group();
  group.add(walls, roofs);
  return group;
}

/** The simple far blocks of part A on the given cells. */
export function blockMesh(terrain, tile, cells) {
  if (!cells.length) return null;
  const box = tileBounds(tile.i, tile.j);
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0xffffff }), cells.length * LOOK.blocksPerCell);
  const m = new THREE.Matrix4();
  const colour = new THREE.Color();
  let n = 0;
  for (const cell of cells) {
    for (let b = 0; b < LOOK.blocksPerCell; b += 1) {
      const r = (s) => hash2(cell.c * 7 + b, cell.r * 11 + tile.i * 3 + tile.j, s);
      const x = box.minX + (cell.c + 0.15 + 0.7 * r(1)) * COVER_STEP;
      const z = box.minZ + (cell.r + 0.15 + 0.7 * r(2)) * COVER_STEP;
      const w = 15 + 20 * r(3);
      const h = 6 + 8 * r(4);
      m.makeRotationY(r(5) * Math.PI);
      m.scale(new THREE.Vector3(w, h, 10 + 15 * r(6)));
      m.setPosition(x, terrain.height(x, z) + h / 2, z);
      mesh.setMatrixAt(n, m);
      mesh.setColorAt(n, colour.setHex(LOOK.blockColours[n % LOOK.blockColours.length]));
      n += 1;
    }
  }
  return mesh;
}

/** One church of unit scale, oriented with the choir to the east (+x), west tower at -x. */
function churchGeometries() {
  const C = LOOK.church;
  const nave = new THREE.BoxGeometry(C.length, C.wall, C.width).translate(0, C.wall / 2, 0);
  const tower = new THREE.BoxGeometry(C.tower, C.towerHeight, C.tower).translate(-C.length / 2, C.towerHeight / 2, 0);
  const roof = roofGeometry().scale(C.length, 5, C.width).translate(0, C.wall, 0);
  const spire = new THREE.ConeGeometry(C.tower * 0.62, C.spire, 4).rotateY(Math.PI / 4).translate(-C.length / 2, C.towerHeight + C.spire / 2, 0);
  const plain = (g) => (g.index ? g.toNonIndexed() : g);
  return { stone: mergeGeometries([plain(nave), plain(tower)]), slate: mergeGeometries([plain(roof), plain(spire)]) };
}

/** Churches of a tile (features.churches: x, z, cathedral flag triples), skipping the landmark models. */
export function churchMeshes(terrain, tile) {
  const list = tile.features.churches ?? [];
  const box = tileBounds(tile.i, tile.j);
  const places = [];
  for (let k = 0; k + 2 < list.length; k += 3) {
    const x = box.minX + list[k];
    const z = box.minZ + list[k + 1];
    if (LANDMARKS.some((l) => Math.hypot(l.x - x, l.z - z) < LOOK.landmarkClear)) continue;
    places.push({ x, z, cathedral: list[k + 2] === 1, t: hash2(list[k], list[k + 1], 19) });
  }
  if (!places.length) return null;
  const geo = churchGeometries();
  const stone = new THREE.InstancedMesh(geo.stone, new THREE.MeshLambertMaterial({ color: LOOK.church.stone }), places.length);
  const slate = new THREE.InstancedMesh(geo.slate, new THREE.MeshLambertMaterial({ color: LOOK.church.roof }), places.length);
  const m = new THREE.Matrix4();
  places.forEach((p, n) => {
    const s = p.cathedral ? LOOK.cathedralScale : range(LOOK.church.scale, p.t);
    m.makeScale(s, s, s);
    m.setPosition(p.x, terrain.height(p.x, p.z), p.z);
    stone.setMatrixAt(n, m);
    slate.setMatrixAt(n, m);
  });
  const group = new THREE.Group();
  group.add(stone, slate);
  return group;
}

/** The nearest railway segment to (x, z) within `reach` m: { dist, ux, uz } (unit direction), or null. */
export function nearestTrack(tile, x, z, reach) {
  const box = tileBounds(tile.i, tile.j);
  let best = null;
  for (const f of tile.features.rail ?? []) {
    for (let k = 0; k + 3 < f.p.length; k += 2) {
      const ax = box.minX + f.p[k];
      const az = box.minZ + f.p[k + 1];
      const dx = box.minX + f.p[k + 2] - ax;
      const dz = box.minZ + f.p[k + 3] - az;
      const len2 = dx * dx + dz * dz;
      if (len2 < 1e-6) continue;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / len2));
      const dist = Math.hypot(ax + dx * t - x, az + dz * t - z);
      if (dist <= reach && (!best || dist < best.dist)) {
        const len = Math.sqrt(len2);
        best = { dist, ux: dx / len, uz: dz / len, px: ax + dx * t, pz: az + dz * t };
      }
    }
  }
  return best;
}

/** Railway stations and halts of a tile (features.stations: x, z, station flag): brown building and platform beside the track. */
export function stationMeshes(terrain, tile) {
  const list = tile.features.stations ?? [];
  const S = LOOK.station;
  const box = tileBounds(tile.i, tile.j);
  const parts = { building: [], roof: [], platform: [] };
  for (let k = 0; k + 2 < list.length; k += 3) {
    const big = list[k + 2] === 1;
    const track = nearestTrack(tile, box.minX + list[k], box.minZ + list[k + 1], S.reach);
    if (!track) continue; // no railway drawn here (e.g. a line closed since)
    const [w, d, h] = big ? S.building : S.halt;
    const platform = big ? S.platformLength[0] : S.platformLength[1];
    // The station's side of the track, and the frame along it.
    const side = (box.minX + list[k] - track.px) * -track.uz + (box.minZ + list[k + 1] - track.pz) * track.ux >= 0 ? 1 : -1;
    const nx = -track.uz * side;
    const nz = track.ux * side;
    const turn = Math.atan2(-track.uz, track.ux);
    const y = terrain.height(track.px, track.pz);
    const at = (off, size, height, lift) => new THREE.BoxGeometry(size[0], height, size[1]).rotateY(turn)
      .translate(track.px + nx * off, y + lift + height / 2, track.pz + nz * off);
    parts.platform.push(at(S.trackGap + 2, [platform, 4], 1, 0));
    parts.building.push(at(S.trackGap + 4 + d / 2, [w, d], h, 0));
    parts.roof.push(at(S.trackGap + 4 + d / 2, [w + 1, d + 1], 1.2, h));
  }
  if (!parts.building.length) return null;
  const group = new THREE.Group();
  const mat = { building: S.colour, roof: S.roof, platform: S.platform };
  for (const [name, list2] of Object.entries(parts)) {
    group.add(new THREE.Mesh(mergeGeometries(list2.map((g) => g.toNonIndexed())), new THREE.MeshLambertMaterial({ color: mat[name] })));
  }
  return group;
}

