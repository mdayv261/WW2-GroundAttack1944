// Draws the streamed world (D43): for each 10 km tile, a ground mesh coloured by land cover that
// follows the terrain (including the level airfields), rivers, railways and roads as ribbons laid on
// the ground, and towns as simple blocks (detailed houses and spires come in Phase 4 part B). A coarse
// mesh of the whole area (1 km) lies under the tiles out to the horizon.
// Reads the terrain (src/world/terrain.js); never changes it.

import * as THREE from 'three';
import { tileBounds } from '../world/geo.js';
import { COVER, COVER_N, COVER_STEP } from '../world/tileFormat.js';

/** Display choices (not geographical data). */
const LOOK = {
  cover: { [COVER.FIELD]: 0x7f9a55, [COVER.FOREST]: 0x3f5f30, [COVER.WATER]: 0x4f7896, [COVER.TOWN]: 0x9a8f80, [COVER.SEA]: 0x3d6a8c },
  meshStep: 100, // m between ground-mesh vertices (the elevation grid)
  farStep: 1000, // m, the horizon mesh
  farDrop: 4, // m the horizon mesh sits below the tiles
  ribbonLift: 0.6, // m above the ground
  ribbonStep: 100, // m: long segments are split so ribbons follow the ground
  river: { river: [28, 0x4f7896], canal: [14, 0x4f7896] },
  rail: { main: [5, 0x4a4038], siding: [4, 0x5a5048] },
  road: { main: [9, 0xc8bfa8], secondary: [6, 0xbdb39a], minor: [4, 0xb0a890] },
  townBlocks: 2, // blocks per built-up cell
  townColours: [0x8c7f70, 0x9d8f7c, 0x7f7468],
};

function groundGeometry(terrain, box, step) {
  const n = Math.round((box.maxX - box.minX) / step) + 1;
  const pos = new Float32Array(n * n * 3);
  const col = new Float32Array(n * n * 3);
  const c = new THREE.Color();
  for (let r = 0; r < n; r += 1) {
    for (let k = 0; k < n; k += 1) {
      const x = box.minX + k * step;
      const z = box.minZ + r * step;
      const v = (r * n + k) * 3;
      pos[v] = x; pos[v + 1] = terrain.height(x, z); pos[v + 2] = z;
      const cover = terrain.cover(Math.min(x, box.maxX - 1), Math.min(z, box.maxZ - 1));
      c.setHex(LOOK.cover[cover ?? (pos[v + 1] <= 0 ? COVER.SEA : COVER.FIELD)]);
      col[v] = c.r; col[v + 1] = c.g; col[v + 2] = c.b;
    }
  }
  const index = [];
  for (let r = 0; r + 1 < n; r += 1) {
    for (let k = 0; k + 1 < n; k += 1) {
      const a = r * n + k;
      index.push(a, a + n, a + 1, a + 1, a + n, a + n + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** A flat ribbon along a polyline (game metres), laid on the ground. */
function ribbon(terrain, pts, width, out) {
  const dense = [];
  for (let i = 0; i + 1 < pts.length; i += 1) {
    const [x0, z0] = pts[i];
    const [x1, z1] = pts[i + 1];
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / LOOK.ribbonStep));
    for (let s = 0; s < n; s += 1) dense.push([x0 + ((x1 - x0) * s) / n, z0 + ((z1 - z0) * s) / n]);
  }
  dense.push(pts[pts.length - 1]);
  const base = out.pos.length / 3;
  for (let i = 0; i < dense.length; i += 1) {
    const a = dense[Math.max(0, i - 1)];
    const b = dense[Math.min(dense.length - 1, i + 1)];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = -(b[1] - a[1]) / len * (width / 2);
    const nz = (b[0] - a[0]) / len * (width / 2);
    const [x, z] = dense[i];
    const y = terrain.height(x, z) + LOOK.ribbonLift;
    out.pos.push(x + nx, y, z + nz, x - nx, y, z - nz);
    if (i > 0) {
      const v = base + 2 * i;
      out.index.push(v - 2, v - 1, v, v, v - 1, v + 1);
    }
  }
}

function linesMesh(terrain, tile, layer, styles) {
  const box = tileBounds(tile.i, tile.j);
  const group = new THREE.Group();
  for (const [kind, [width, colour]] of Object.entries(styles)) {
    const out = { pos: [], index: [] };
    for (const f of tile.features[layer] ?? []) {
      if (f.k !== kind) continue;
      const pts = [];
      for (let k = 0; k < f.p.length; k += 2) pts.push([box.minX + f.p[k], box.minZ + f.p[k + 1]]);
      if (pts.length > 1) ribbon(terrain, pts, width, out);
    }
    if (!out.index.length) continue;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(out.pos, 3));
    g.setIndex(out.index);
    g.computeVertexNormals();
    const mat = new THREE.MeshLambertMaterial({ color: colour, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    group.add(new THREE.Mesh(g, mat));
  }
  return group;
}

function townBlocks(terrain, tile) {
  const box = tileBounds(tile.i, tile.j);
  const cells = [];
  for (let k = 0; k < tile.cover.length; k += 1) if (tile.cover[k] === COVER.TOWN) cells.push(k);
  if (!cells.length) return null;
  const count = cells.length * LOOK.townBlocks;
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0xffffff }), count);
  const m = new THREE.Matrix4();
  const colour = new THREE.Color();
  let seed = tile.i * 7919 + tile.j * 104729 + 1;
  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  let n = 0;
  for (const k of cells) {
    for (let b = 0; b < LOOK.townBlocks; b += 1) {
      const x = box.minX + ((k % COVER_N) + 0.15 + 0.7 * rand()) * COVER_STEP;
      const z = box.minZ + (Math.floor(k / COVER_N) + 0.15 + 0.7 * rand()) * COVER_STEP;
      const w = 15 + 20 * rand();
      const h = 6 + 8 * rand();
      m.makeRotationY(rand() * Math.PI);
      m.scale(new THREE.Vector3(w, h, 10 + 15 * rand()));
      m.setPosition(x, terrain.height(x, z) + h / 2, z);
      mesh.setMatrixAt(n, m);
      mesh.setColorAt(n, colour.setHex(LOOK.townColours[n % LOOK.townColours.length]));
      n += 1;
    }
  }
  return mesh;
}

/** The renderer side of the streamed world: add and drop tiles' meshes. */
export function createTerrainRenderer(scene, terrain) {
  const meshes = new Map();
  const groundMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  let far = null;
  return {
    /** The coarse whole-area mesh, from the overview grid. */
    addHorizon(overview) {
      const minX = overview.minX;
      const minZ = overview.minZ;
      const width = (overview.cols - 1) * overview.step;
      const depth = (overview.rows - 1) * overview.step;
      const cols = Math.round(width / LOOK.farStep) + 1;
      const rows = Math.round(depth / LOOK.farStep) + 1;
      const pos = new Float32Array(cols * rows * 3);
      const col = new Float32Array(cols * rows * 3);
      const c = new THREE.Color();
      for (let r = 0; r < rows; r += 1) {
        for (let k = 0; k < cols; k += 1) {
          const x = minX + k * LOOK.farStep;
          const z = minZ + r * LOOK.farStep;
          const h = terrain.height(x, z);
          const v = (r * cols + k) * 3;
          pos[v] = x; pos[v + 1] = h - LOOK.farDrop; pos[v + 2] = z;
          c.setHex(h <= 0 ? LOOK.cover[COVER.SEA] : LOOK.cover[COVER.FIELD]);
          col[v] = c.r; col[v + 1] = c.g; col[v + 2] = c.b;
        }
      }
      const index = [];
      for (let r = 0; r + 1 < rows; r += 1) for (let k = 0; k + 1 < cols; k += 1) {
        const a = r * cols + k;
        index.push(a, a + cols, a + 1, a + 1, a + cols, a + cols + 1);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      g.setIndex(index);
      g.computeVertexNormals();
      far = new THREE.Mesh(g, groundMat);
      scene.add(far);
    },
    addTile(tile) {
      const group = new THREE.Group();
      group.add(new THREE.Mesh(groundGeometry(terrain, tileBounds(tile.i, tile.j), LOOK.meshStep), groundMat));
      group.add(linesMesh(terrain, tile, 'river', LOOK.river));
      group.add(linesMesh(terrain, tile, 'rail', LOOK.rail));
      group.add(linesMesh(terrain, tile, 'road', { main: LOOK.road.main, secondary: LOOK.road.secondary }));
      const towns = townBlocks(terrain, tile);
      if (towns) group.add(towns);
      scene.add(group);
      meshes.set(`${tile.i},${tile.j}`, group);
    },
    dropTile(i, j) {
      const group = meshes.get(`${i},${j}`);
      if (!group) return;
      scene.remove(group);
      group.traverse((o) => { o.geometry?.dispose(); if (o.material && o.material !== groundMat) o.material.dispose(); });
      meshes.delete(`${i},${j}`);
    },
    get tileCount() { return meshes.size; },
  };
}
