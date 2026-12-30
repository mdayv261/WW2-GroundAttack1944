// Trees near the aircraft (Phase 4 part B): trees on the 1944 forest cells (the mapped forest thinned
// by src/world/countryside1944.js); scattered trees along the field edges of the bocage, on the same
// 110 m grid the ground shader paints (src/render/groundMaterial.js; the hedges themselves are no
// longer drawn, D52); and avenues along the main roads. All are instanced meshes built per sub-block
// of a tile, so distant ones can be hidden cheaply. No tree stands on a railway (railClear, D52).

import * as THREE from 'three';
import { tileBounds } from '../world/geo.js';
import { COVER, COVER_N, COVER_STEP } from '../world/tileFormat.js';
import { COUNTRYSIDE, hash2, bocageRowOffset } from '../world/countryside1944.js';

/** Display choices (not geographical data). */
const LOOK = {
  treesPerCell: 10,
  treeHeight: [14, 24], // m, oak and beech woods
  crown: [8, 13], // m across
  treeColours: [0x3e5c2c, 0x355126, 0x48663a, 0x2f4a24],
  gateChance: 0.25, // share of field edges with no trees
  edgeTrees: 3, // most trees along one field edge
  edgeTreeHeight: [10, 18],
  edgeTreeCrown: [6, 10],
  railClearance: 10, // m from a railway's centre line kept clear of trees (product owner, D52)
  // Avenues of plane trees along the main and secondary roads (product owner, D50): three rows in
  // all, two on one side of the road and one on the other.
  roadTree: { spacing: 18, gap: 5, rowGap: 7, jitter: 2, height: [16, 24], crown: [8, 12] },
  roadTreeKinds: ['main', 'secondary'],
};

const range = ([a, b], t) => a + (b - a) * t;

/**
 * A test for one tile: (x, z) => true where a tree may stand, false within LOOK.railClearance m of
 * any railway drawn in the tile (product owner, D52: no tree breaks the line). Segments are sorted
 * into the tile's 100 m cells first, so each test looks at only a few.
 */
export function railClear(tile) {
  const box = tileBounds(tile.i, tile.j);
  const R = LOOK.railClearance;
  const cells = new Map();
  for (const f of tile.features.rail ?? []) {
    for (let k = 0; k + 3 < f.p.length; k += 2) {
      const seg = [box.minX + f.p[k], box.minZ + f.p[k + 1], box.minX + f.p[k + 2], box.minZ + f.p[k + 3]];
      const c0 = Math.floor((Math.min(seg[0], seg[2]) - R - box.minX) / COVER_STEP);
      const c1 = Math.floor((Math.max(seg[0], seg[2]) + R - box.minX) / COVER_STEP);
      const r0 = Math.floor((Math.min(seg[1], seg[3]) - R - box.minZ) / COVER_STEP);
      const r1 = Math.floor((Math.max(seg[1], seg[3]) + R - box.minZ) / COVER_STEP);
      for (let r = r0; r <= r1; r += 1) for (let c = c0; c <= c1; c += 1) {
        const key = `${c},${r}`;
        if (!cells.has(key)) cells.set(key, []);
        cells.get(key).push(seg);
      }
    }
  }
  if (!cells.size) return () => true;
  return (x, z) => {
    const segs = cells.get(`${Math.floor((x - box.minX) / COVER_STEP)},${Math.floor((z - box.minZ) / COVER_STEP)}`);
    if (!segs) return true;
    for (const [ax, az, bx, bz] of segs) {
      const dx = bx - ax;
      const dz = bz - az;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      if (Math.hypot(x - ax - t * dx, z - az - t * dz) < R) return false;
    }
    return true;
  };
}

/** Trees on the forest cells (drawCover) of a tile inside a sub-block, where `clear(x, z)` allows. */
export function treeMesh(terrain, tile, drawCover, c0, r0, size, clear = () => true) {
  const box = tileBounds(tile.i, tile.j);
  const spots = [];
  for (let r = r0; r < r0 + size; r += 1) for (let c = c0; c < c0 + size; c += 1) {
    if (drawCover[r * COVER_N + c] !== COVER.FOREST) continue;
    const gi = tile.i * COVER_N + c;
    const gj = tile.j * COVER_N + r;
    for (let k = 0; k < LOOK.treesPerCell; k += 1) {
      const x = box.minX + (c + hash2(gi, gj * 13 + k, 21)) * COVER_STEP;
      const z = box.minZ + (r + hash2(gi * 7 + k, gj, 23)) * COVER_STEP;
      if (clear(x, z)) spots.push({ x, z, t: hash2(gi + k, gj - k, 29) });
    }
  }
  if (!spots.length) return null;
  const crown = new THREE.IcosahedronGeometry(0.5, 0).translate(0, 0.5, 0);
  const mesh = new THREE.InstancedMesh(crown, new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), spots.length);
  const m = new THREE.Matrix4();
  const colour = new THREE.Color();
  spots.forEach((s, n) => {
    const h = range(LOOK.treeHeight, s.t);
    const w = range(LOOK.crown, 1 - s.t);
    m.makeScale(w, h, w);
    m.setPosition(s.x, terrain.height(s.x, s.z) - 1, s.z);
    mesh.setMatrixAt(n, m);
    mesh.setColorAt(n, colour.setHex(LOOK.treeColours[n % LOOK.treeColours.length]));
  });
  return mesh;
}

/**
 * Trees scattered along the field edges of the bocage within a sub-block (the hedges themselves are
 * not drawn, D52). `isBocageField(x, z)` says whether a point is bocage farmland; a share of edges has
 * no trees. Rows of fields are staggered (countryside1944.bocageRowOffset), matching the ground shader.
 * Returns [{ x, z, t }] in game metres.
 */
export function fieldEdgeTreeSpots(tile, isBocageField, c0, r0, size, clear = () => true) {
  const box = tileBounds(tile.i, tile.j);
  const step = COUNTRYSIDE.bocageField;
  const x0 = box.minX + c0 * COVER_STEP;
  const z0 = box.minZ + r0 * COVER_STEP;
  const x1 = x0 + size * COVER_STEP;
  const z1 = z0 + size * COVER_STEP;
  const trees = [];
  for (let row = Math.floor(z0 / step); row * step < z1; row += 1) {
    const off = bocageRowOffset(row);
    const zTop = row * step;
    for (let k = Math.floor((x0 + off) / step); k * step - off < x1; k += 1) {
      const xl = k * step - off;
      // The edge along the top of this field (east-west) and down its west side (north-south).
      const edges = [
        { x: xl + step / 2, z: zTop, alongX: true, salt: 31 },
        { x: xl, z: zTop + step / 2, alongX: false, salt: 37 },
      ];
      for (const e of edges) {
        if (e.x < x0 || e.x >= x1 || e.z < z0 || e.z >= z1) continue;
        if (!isBocageField(e.x, e.z)) continue;
        if (hash2(k, row, e.salt) < LOOK.gateChance) continue;
        const count = Math.floor(hash2(k, row, e.salt + 1) * (LOOK.edgeTrees + 1));
        for (let t = 0; t < count; t += 1) {
          const u = hash2(k * 3 + t, row, e.salt + 2) - 0.5;
          const x = e.x + (e.alongX ? u * step : 0);
          const z = e.z + (e.alongX ? 0 : u * step);
          if (clear(x, z)) trees.push({ x, z, t: hash2(k, row * 5 + t, 41) });
        }
      }
    }
  }
  return trees;
}

/** The bocage field-edge trees of a sub-block as one instanced mesh, or null. */
export function fieldEdgeTreeMesh(terrain, tile, isBocageField, c0, r0, size, clear) {
  const trees = fieldEdgeTreeSpots(tile, isBocageField, c0, r0, size, clear);
  if (!trees.length) return null;
  const crowns = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.5, 0).translate(0, 0.5, 0), new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), trees.length);
  const m = new THREE.Matrix4();
  const colour = new THREE.Color();
  trees.forEach((t, n) => {
    const w = range(LOOK.edgeTreeCrown, t.t);
    m.makeScale(w, range(LOOK.edgeTreeHeight, 1 - t.t), w);
    m.setPosition(t.x, terrain.height(t.x, t.z) - 0.5, t.z);
    crowns.setMatrixAt(n, m);
    crowns.setColorAt(n, colour.setHex(LOOK.treeColours[n % LOOK.treeColours.length]));
  });
  return crowns;
}

/**
 * Roadside tree positions for a whole tile: three rows along every main and secondary road (two on
 * one side, chosen per road, one on the other), every `spacing` m, left out where the ground is not
 * open farmland (towns, villages, woods, water) and near a railway (`clear`). `halfWidth(kind)` gives
 * the road's half width.
 * Returns [{ x, z, t }] in game metres.
 */
export function roadTreeSpots(tile, drawCover, halfWidth, clear = () => true) {
  const box = tileBounds(tile.i, tile.j);
  const R = LOOK.roadTree;
  const spots = [];
  (tile.features.road ?? []).forEach((f, n) => {
    if (!LOOK.roadTreeKinds.includes(f.k)) return;
    const hw = halfWidth(f.k);
    const two = hash2(tile.i * 1000 + n, tile.j, 43) < 0.5 ? 1 : -1; // the side with two rows
    const offsets = [two * (hw + R.gap), two * (hw + R.gap + R.rowGap), -two * (hw + R.gap)];
    let carry = 0; // distance along the road since the last tree
    for (let k = 0; k + 3 < f.p.length; k += 2) {
      const ax = box.minX + f.p[k];
      const az = box.minZ + f.p[k + 1];
      const dx = box.minX + f.p[k + 2] - ax;
      const dz = box.minZ + f.p[k + 3] - az;
      const len = Math.hypot(dx, dz);
      if (len < 1e-6) continue;
      const nx = -dz / len;
      const nz = dx / len;
      for (let d = R.spacing - carry; d < len; d += R.spacing) {
        const px = ax + (dx * d) / len;
        const pz = az + (dz * d) / len;
        offsets.forEach((o, row) => {
          const j = (hash2(Math.round(px), Math.round(pz), 47 + row) - 0.5) * 2 * R.jitter;
          const x = px + nx * o + (dx / len) * j;
          const z = pz + nz * o + (dz / len) * j;
          const c = Math.floor((x - box.minX) / COVER_STEP);
          const r = Math.floor((z - box.minZ) / COVER_STEP);
          if (c < 0 || r < 0 || c >= COVER_N || r >= COVER_N || drawCover[r * COVER_N + c] !== COVER.FIELD || !clear(x, z)) return;
          spots.push({ x, z, t: hash2(Math.round(x), Math.round(z), 53) });
        });
      }
      carry = (carry + len) % R.spacing;
    }
  });
  return spots;
}

/** Roadside trees (spots from roadTreeSpots) as one instanced mesh. */
export function roadTreeMesh(terrain, spots) {
  if (!spots.length) return null;
  const R = LOOK.roadTree;
  const mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.5, 0).translate(0, 0.5, 0), new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), spots.length);
  const m = new THREE.Matrix4();
  const colour = new THREE.Color();
  spots.forEach((s, n) => {
    const w = range(R.crown, s.t);
    m.makeScale(w, range(R.height, 1 - s.t), w);
    m.setPosition(s.x, terrain.height(s.x, s.z) - 0.5, s.z);
    mesh.setMatrixAt(n, m);
    mesh.setColorAt(n, colour.setHex(LOOK.treeColours[(n * 3) % LOOK.treeColours.length]));
  });
  return mesh;
}

export const ROAD_TREES = LOOK.roadTree;
export const RAIL_CLEARANCE = LOOK.railClearance;
