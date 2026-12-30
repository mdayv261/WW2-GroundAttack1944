// Trees and hedgerows near the aircraft (Phase 4 part B). Trees stand on the 1944 forest cells (the
// mapped forest thinned by src/world/countryside1944.js); hedgerows line the small fields of the
// bocage, on the same 110 m grid the ground shader paints (src/render/groundMaterial.js). Both are
// instanced meshes built per sub-block of a tile, so distant ones can be hidden cheaply.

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
  hedgeWidth: 2.5, // m
  hedgeColour: 0x3c5a2a,
  gateChance: 0.25, // share of hedge lengths left open (gateways, gaps, merged fields)
  hedgeTrees: 3, // most trees standing in one hedge length
  hedgeTreeHeight: [10, 18],
  hedgeTreeCrown: [6, 10],
};

const range = ([a, b], t) => a + (b - a) * t;

/** Trees on the forest cells (drawCover) of a tile inside a sub-block. */
export function treeMesh(terrain, tile, drawCover, c0, r0, size) {
  const box = tileBounds(tile.i, tile.j);
  const spots = [];
  for (let r = r0; r < r0 + size; r += 1) for (let c = c0; c < c0 + size; c += 1) {
    if (drawCover[r * COVER_N + c] !== COVER.FOREST) continue;
    const gi = tile.i * COVER_N + c;
    const gj = tile.j * COVER_N + r;
    for (let k = 0; k < LOOK.treesPerCell; k += 1) {
      spots.push({ x: box.minX + (c + hash2(gi, gj * 13 + k, 21)) * COVER_STEP, z: box.minZ + (r + hash2(gi * 7 + k, gj, 23)) * COVER_STEP, t: hash2(gi + k, gj - k, 29) });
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
 * Hedgerows on the bocage grid within a sub-block, with trees standing in them: along every field
 * edge between bocage farmland, with a share left open. `isBocageField(x, z)` says whether a point
 * is bocage farmland. Rows of fields are staggered (countryside1944.bocageRowOffset), matching the
 * ground shader.
 */
export function hedgeMesh(terrain, tile, isBocageField, c0, r0, size) {
  const box = tileBounds(tile.i, tile.j);
  const step = COUNTRYSIDE.bocageField;
  const x0 = box.minX + c0 * COVER_STEP;
  const z0 = box.minZ + r0 * COVER_STEP;
  const x1 = x0 + size * COVER_STEP;
  const z1 = z0 + size * COVER_STEP;
  const segs = [];
  for (let row = Math.floor(z0 / step); row * step < z1; row += 1) {
    const off = bocageRowOffset(row);
    const zTop = row * step;
    for (let k = Math.floor((x0 + off) / step); k * step - off < x1; k += 1) {
      const xl = k * step - off;
      // The hedge along the top of this field (east-west) and down its west side (north-south).
      const edges = [
        { x: xl + step / 2, z: zTop, alongX: true, salt: 31 },
        { x: xl, z: zTop + step / 2, alongX: false, salt: 37 },
      ];
      for (const e of edges) {
        if (e.x < x0 || e.x >= x1 || e.z < z0 || e.z >= z1) continue;
        if (!isBocageField(e.x, e.z)) continue;
        if (hash2(k, row, e.salt) < LOOK.gateChance) continue;
        segs.push({ ...e, k, row });
      }
    }
  }
  if (!segs.length) return null;
  const group = new THREE.Group();
  const hedges = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new THREE.MeshLambertMaterial({ color: LOOK.hedgeColour }), segs.length);
  const m = new THREE.Matrix4();
  const h = COUNTRYSIDE.hedgeHeight;
  const trees = [];
  segs.forEach((s, n) => {
    m.makeScale(s.alongX ? step : LOOK.hedgeWidth, h, s.alongX ? LOOK.hedgeWidth : step);
    m.setPosition(s.x, terrain.height(s.x, s.z) - 0.3, s.z);
    hedges.setMatrixAt(n, m);
    const count = Math.floor(hash2(s.k, s.row, s.salt + 1) * (LOOK.hedgeTrees + 1));
    for (let t = 0; t < count; t += 1) {
      const u = hash2(s.k * 3 + t, s.row, s.salt + 2) - 0.5;
      trees.push({ x: s.x + (s.alongX ? u * step : 0), z: s.z + (s.alongX ? 0 : u * step), t: hash2(s.k, s.row * 5 + t, 41) });
    }
  });
  group.add(hedges);
  if (trees.length) {
    const crowns = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.5, 0).translate(0, 0.5, 0), new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), trees.length);
    const colour = new THREE.Color();
    trees.forEach((t, n) => {
      const w = range(LOOK.hedgeTreeCrown, t.t);
      m.makeScale(w, range(LOOK.hedgeTreeHeight, 1 - t.t), w);
      m.setPosition(t.x, terrain.height(t.x, t.z) - 0.5, t.z);
      crowns.setMatrixAt(n, m);
      crowns.setColorAt(n, colour.setHex(LOOK.treeColours[n % LOOK.treeColours.length]));
    });
    group.add(crowns);
  }
  return group;
}
