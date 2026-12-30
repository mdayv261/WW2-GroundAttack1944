// Draws the streamed world (D43, Phase 4 part B): for each 10 km tile, a ground mesh coloured by land
// cover with the 1944 field patchwork (groundMaterial.js), rivers, railways and roads as ribbons laid
// on the ground, churches, and towns as simple blocks. Tiles next to the aircraft's own also get the
// near detail: houses instead of blocks, trees on the 1944 forest and along bocage field edges, road
// avenues and minor roads, with no tree on a railway (D52) or near a runway (D53),
// built one tile per frame and shown by distance in 2.5 km sub-blocks. A coarse mesh of the whole
// area (1 km) lies under the tiles out to the horizon.
// Reads the terrain (src/world/terrain.js); never changes it.

import * as THREE from 'three';
import { tileBounds, tileOf, toLatLon } from '../world/geo.js';
import { COVER, COVER_N, COVER_STEP } from '../world/tileFormat.js';
import { keepForest, inBocage } from '../world/countryside1944.js';
import { clearOfRunways } from '../world/airfieldFlats.js';
import { createGroundMaterial } from './groundMaterial.js';
import { townCells, houseMeshes, blockMesh, churchMeshes, stationMeshes } from './townMeshes.js';
import { treeMesh, fieldEdgeTreeMesh, roadTreeSpots, roadTreeMesh, railClear } from './countrysideMeshes.js';
import { TRACK, createRailTexture } from './railTexture.js';

/** Display choices (not geographical data). */
const LOOK = {
  cover: { [COVER.FIELD]: 0x7f9a55, [COVER.FOREST]: 0x3f5f30, [COVER.WATER]: 0x4f7896, [COVER.TOWN]: 0x9a8f80, [COVER.SEA]: 0x3d6a8c },
  meshStep: 100, // m between ground-mesh vertices (the elevation grid)
  farStep: 1000, // m, the horizon mesh
  farDrop: 4, // m the horizon mesh sits below the tiles
  ribbonLift: 0.6, // m above the ground
  ribbonStep: 100, // m: long segments are split so ribbons follow the ground
  river: { river: [28, 0x4f7896], canal: [14, 0x4f7896] },
  railKinds: ['main', 'siding'], // both drawn as track (railTexture.js, D51)
  road: { main: [9, 0x7d7d7d], secondary: [6, 0x858585], minor: [4, 0x8e8e8e] }, // mid grey (product owner, D50)
  sub: 25, // cells (100 m) along a sub-block's side: 2.5 km
  nearRing: 1, // tiles around the aircraft's own that get the near detail
  dropRing: 2, // near detail is dropped beyond this ring
  houseRange: 5000, // m from the aircraft to a sub-block's centre: houses within, blocks beyond
  treeRange: 7000,
};

/**
 * The 1944 land cover to draw: today's forest thinned (countryside1944.js) and cleared around the
 * airfields' runways (D53), drawn as farmland; everything else as mapped.
 */
export function drawnCover(terrain, tile) {
  const box = tileBounds(tile.i, tile.j);
  const clear = clearOfRunways(box);
  const isForest = (c, r) => {
    if (c >= 0 && r >= 0 && c < COVER_N && r < COVER_N) return tile.cover[r * COVER_N + c] === COVER.FOREST;
    return terrain.cover(box.minX + (c + 0.5) * COVER_STEP, box.minZ + (r + 0.5) * COVER_STEP) === COVER.FOREST;
  };
  const out = Uint8Array.from(tile.cover);
  for (let r = 0; r < COVER_N; r += 1) for (let c = 0; c < COVER_N; c += 1) {
    const k = r * COVER_N + c;
    if (out[k] !== COVER.FOREST) continue;
    const kept = keepForest(isForest, c, r, tile.i * COVER_N + c, tile.j * COVER_N + r);
    if (!kept || !clear(box.minX + (c + 0.5) * COVER_STEP, box.minZ + (r + 0.5) * COVER_STEP)) out[k] = COVER.FIELD;
  }
  return out;
}

function groundGeometry(terrain, box, step, drawCover) {
  const n = Math.round((box.maxX - box.minX) / step) + 1;
  const pos = new Float32Array(n * n * 3);
  const col = new Float32Array(n * n * 3);
  const field = new Float32Array(n * n);
  const bocage = new Float32Array(n * n);
  const c = new THREE.Color();
  for (let r = 0; r < n; r += 1) {
    for (let k = 0; k < n; k += 1) {
      const x = box.minX + k * step;
      const z = box.minZ + r * step;
      const v = (r * n + k) * 3;
      pos[v] = x; pos[v + 1] = terrain.height(x, z); pos[v + 2] = z;
      const cell = Math.min(COVER_N - 1, Math.floor((z - box.minZ) / COVER_STEP)) * COVER_N + Math.min(COVER_N - 1, Math.floor((x - box.minX) / COVER_STEP));
      const cover = drawCover[cell];
      c.setHex(LOOK.cover[cover]);
      col[v] = c.r; col[v + 1] = c.g; col[v + 2] = c.b;
      field[r * n + k] = cover === COVER.FIELD ? 1 : 0;
      const ll = toLatLon(x, z);
      bocage[r * n + k] = inBocage(ll.lat, ll.lon) ? 1 : 0;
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
  g.setAttribute('field', new THREE.BufferAttribute(field, 1));
  g.setAttribute('bocage', new THREE.BufferAttribute(bocage, 1));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/**
 * A flat ribbon along a polyline (game metres), laid on the ground. Its triangles face upwards (wound
 * anticlockwise seen from above); facing down, they were culled and never drawn (fixed in D50).
 * If `out.uv` is given, each vertex also gets texture coordinates: u 0 and 1 on the two edges, v the
 * distance along the ribbon divided by `repeat` m (for the railway track image, D51).
 */
export function ribbon(terrain, pts, width, out, repeat = 1) {
  const dense = [];
  for (let i = 0; i + 1 < pts.length; i += 1) {
    const [x0, z0] = pts[i];
    const [x1, z1] = pts[i + 1];
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / LOOK.ribbonStep));
    for (let s = 0; s < n; s += 1) dense.push([x0 + ((x1 - x0) * s) / n, z0 + ((z1 - z0) * s) / n]);
  }
  dense.push(pts[pts.length - 1]);
  const base = out.pos.length / 3;
  let along = 0;
  for (let i = 0; i < dense.length; i += 1) {
    if (i > 0) along += Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]);
    if (out.uv) out.uv.push(0, along / repeat, 1, along / repeat);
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
      out.index.push(v - 2, v, v - 1, v, v + 1, v - 1);
    }
  }
}

/** Ribbons of one map layer. A style is [width, colour], or [width, texture] for the railway track. */
function linesMesh(terrain, tile, layer, styles) {
  const box = tileBounds(tile.i, tile.j);
  const group = new THREE.Group();
  for (const [kind, [width, look]] of Object.entries(styles)) {
    const textured = look instanceof THREE.Texture;
    const out = { pos: [], index: [], uv: textured ? [] : null };
    for (const f of tile.features[layer] ?? []) {
      if (f.k !== kind) continue;
      const pts = [];
      for (let k = 0; k < f.p.length; k += 2) pts.push([box.minX + f.p[k], box.minZ + f.p[k + 1]]);
      if (pts.length > 1) ribbon(terrain, pts, width, out, textured ? TRACK.pitch : 1);
    }
    if (!out.index.length) continue;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(out.pos, 3));
    if (textured) g.setAttribute('uv', new THREE.Float32BufferAttribute(out.uv, 2));
    g.setIndex(out.index);
    g.computeVertexNormals();
    const paint = textured ? { map: look } : { color: look };
    const mat = new THREE.MeshLambertMaterial({ ...paint, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    group.add(new THREE.Mesh(g, mat));
  }
  return group;
}

/** Sub-blocks of a tile (2.5 km squares) with their far town blocks. */
function subBlocks(terrain, tile, drawCover, group) {
  const box = tileBounds(tile.i, tile.j);
  const subs = [];
  for (let r0 = 0; r0 < COVER_N; r0 += LOOK.sub) for (let c0 = 0; c0 < COVER_N; c0 += LOOK.sub) {
    const cells = townCells(drawCover, c0, r0, LOOK.sub);
    const blocks = blockMesh(terrain, tile, cells);
    if (blocks) group.add(blocks);
    subs.push({
      c0, r0, cells, blocks, houses: null, trees: null, edgeTrees: null,
      x: box.minX + (c0 + LOOK.sub / 2) * COVER_STEP, z: box.minZ + (r0 + LOOK.sub / 2) * COVER_STEP,
    });
  }
  return subs;
}

/** Build the near detail of a tile: houses, trees and minor roads. */
function buildDetail(terrain, rec) {
  const { tile, drawCover } = rec;
  const box = tileBounds(tile.i, tile.j);
  const detail = new THREE.Group();
  const isBocageField = (x, z) => {
    const c = Math.floor((x - box.minX) / COVER_STEP);
    const r = Math.floor((z - box.minZ) / COVER_STEP);
    const cover = c >= 0 && r >= 0 && c < COVER_N && r < COVER_N ? drawCover[r * COVER_N + c] : terrain.cover(x, z);
    if (cover !== COVER.FIELD) return false;
    const ll = toLatLon(x, z);
    return inBocage(ll.lat, ll.lon);
  };
  // Roadside avenues: placed for the whole tile, then shared out to the sub-blocks.
  // No tree on a railway (D52) or within 500 m of a runway (D53).
  const offRail = railClear(tile);
  const offRunway = clearOfRunways(box);
  const clear = (x, z) => offRail(x, z) && offRunway(x, z);
  const roadSpots = rec.subs.map(() => []);
  for (const p of roadTreeSpots(tile, drawCover, (kind) => LOOK.road[kind][0] / 2, clear)) {
    const c = Math.min(COVER_N - 1, Math.floor((p.x - box.minX) / COVER_STEP));
    const r = Math.min(COVER_N - 1, Math.floor((p.z - box.minZ) / COVER_STEP));
    roadSpots[Math.floor(r / LOOK.sub) * (COVER_N / LOOK.sub) + Math.floor(c / LOOK.sub)].push(p);
  }
  rec.subs.forEach((s, k) => {
    s.roadTrees = roadTreeMesh(terrain, roadSpots[k]);
    if (s.roadTrees) { s.roadTrees.visible = false; detail.add(s.roadTrees); }
  });
  for (const s of rec.subs) {
    s.houses = houseMeshes(terrain, tile, s.cells);
    s.trees = treeMesh(terrain, tile, drawCover, s.c0, s.r0, LOOK.sub, clear);
    s.edgeTrees = fieldEdgeTreeMesh(terrain, tile, isBocageField, s.c0, s.r0, LOOK.sub, clear);
    for (const m of [s.houses, s.trees, s.edgeTrees]) if (m) { m.visible = false; detail.add(m); }
  }
  detail.add(linesMesh(terrain, tile, 'road', { minor: LOOK.road.minor }));
  rec.group.add(detail);
  rec.detail = detail;
}

function dropDetail(rec) {
  if (!rec.detail) return;
  rec.group.remove(rec.detail);
  rec.detail.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); });
  rec.detail = null;
  for (const s of rec.subs) {
    s.houses = s.trees = s.edgeTrees = s.roadTrees = null;
    if (s.blocks) s.blocks.visible = true;
  }
}

/** The renderer side of the streamed world: add and drop tiles' meshes. */
export function createTerrainRenderer(scene, terrain) {
  const meshes = new Map(); // "i,j" -> { tile, drawCover, group, subs, detail }
  const groundMat = createGroundMaterial();
  const track = createRailTexture();
  const railStyles = Object.fromEntries(LOOK.railKinds.map((k) => [k, [TRACK.width, track]]));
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
      const drawCover = drawnCover(terrain, tile);
      group.add(new THREE.Mesh(groundGeometry(terrain, tileBounds(tile.i, tile.j), LOOK.meshStep, drawCover), groundMat));
      group.add(linesMesh(terrain, tile, 'river', LOOK.river));
      group.add(linesMesh(terrain, tile, 'rail', railStyles));
      group.add(linesMesh(terrain, tile, 'road', { main: LOOK.road.main, secondary: LOOK.road.secondary }));
      const churches = churchMeshes(terrain, tile);
      if (churches) group.add(churches);
      const stations = stationMeshes(terrain, tile);
      if (stations) group.add(stations);
      const subs = subBlocks(terrain, tile, drawCover, group);
      scene.add(group);
      meshes.set(`${tile.i},${tile.j}`, { tile, drawCover, group, subs, detail: null });
    },
    dropTile(i, j) {
      const rec = meshes.get(`${i},${j}`);
      if (!rec) return;
      scene.remove(rec.group);
      rec.group.traverse((o) => { o.geometry?.dispose(); if (o.material && o.material !== groundMat) o.material.dispose(); });
      meshes.delete(`${i},${j}`);
    },
    /**
     * Call each frame with the aircraft's position: builds the near detail of at most one tile per
     * call, drops it from tiles left behind, and shows houses and trees by distance.
     */
    update(x, z) {
      const here = tileOf(x, z);
      let built = false;
      for (const rec of meshes.values()) {
        const ring = Math.max(Math.abs(rec.tile.i - here.i), Math.abs(rec.tile.j - here.j));
        if (ring <= LOOK.nearRing && !rec.detail && !built) { buildDetail(terrain, rec); built = true; }
        else if (ring > LOOK.dropRing && rec.detail) dropDetail(rec);
        if (!rec.detail) continue;
        for (const s of rec.subs) {
          const d = Math.hypot(s.x - x, s.z - z);
          const houses = Boolean(s.houses) && d < LOOK.houseRange;
          if (s.houses) s.houses.visible = houses;
          if (s.blocks) s.blocks.visible = !houses;
          if (s.trees) s.trees.visible = d < LOOK.treeRange;
          if (s.roadTrees) s.roadTrees.visible = d < LOOK.treeRange;
          if (s.edgeTrees) s.edgeTrees.visible = d < LOOK.treeRange;
        }
      }
    },
    get tileCount() { return meshes.size; },
  };
}
