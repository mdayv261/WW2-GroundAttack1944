// The 1944 airfields drawn on the terrain: each runway as a strip at the airfield's level height
// (src/world/airfieldFlats.js): concrete toned down with sprayed patches and painted hedge lines
// (moderate camouflage, D54, S65; no painted markings, which are post-war), or the laid track of a landing
// ground (D53): square mesh on grass (green with a faint grid), hessian (dark brown) or pierced steel
// planking (grey, plank seams); and the buildings and equipment of
// src/world/airfieldLayout.js (illustrative layouts): concrete taxiways and aprons, hangars, control
// building, dispersal pens, tents and a windsock. Parts of the same colour are merged, so each airfield costs few draw calls.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { AIRFIELDS } from '../world/airfieldFlats.js';
import { airfieldLayout, concretePads } from '../world/airfieldLayout.js';
import { hash2 } from '../world/countryside1944.js';

/** Display choices (not historical data). */
const LOOK = {
  grass: 0x5d7a3e, apron: 0x7a9450, lift: 0.08,
  taxiway: 0x6e6a60, // concrete, toned down like the runway
  // Moderate camouflage (product owner, D54): S65 lists brown, light green and yellow sprayed over the
  // landing ground and hedges painted on; here about a third of the runway is patched, half-strength,
  // and a dark hedge line crosses it every 150-300 m, so it still reads as a runway on finals.
  camo: {
    base: 0x6f6b61, colours: ['#6b5a3e', '#6e7d48', '#958a55'], patchAlpha: 0.5, patchesPer100m: 2.2,
    hedge: '#3a4a2a', hedgeWidth: 3, hedgeEvery: [150, 300], pxPerM: [1.5, 0.75], // across, along
  },
  hangar: 0x6f6a5c, roof: 0x4f5048, control: 0xb8b0a0, earth: 0x6b5a3e, tent: 0x6b6b45, pole: 0xdddddd, sock: 0xe2701c,
};

/** Looks of the landing-ground tracks: base colour, line colour, line pattern, metres per image. */
const TRACKS = {
  smt: { base: 0x5d7a3e, line: 0x4a5f34, pattern: 'grid', size: 4 },
  phs: { base: 0x4a3c2c, line: 0x3e3225, pattern: 'seams', size: 12 },
  psp: { base: 0x8b8e8c, line: 0x5f6260, pattern: 'planks', size: 3 },
};

/** A small repeating image of a track surface, painted in code. */
function trackTexture(kind) {
  const t = TRACKS[kind];
  const n = 32;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = n;
  const ctx = canvas.getContext('2d');
  const hex = (c) => `#${c.toString(16).padStart(6, '0')}`;
  ctx.fillStyle = hex(t.base);
  ctx.fillRect(0, 0, n, n);
  ctx.fillStyle = hex(t.line);
  if (t.pattern === 'grid') { ctx.fillRect(0, 0, n, 2); ctx.fillRect(0, 0, 2, n); }
  if (t.pattern === 'seams') ctx.fillRect(0, 0, n, 1);
  if (t.pattern === 'planks') {
    ctx.fillRect(0, 0, n, 2); // seam between planks, across the runway
    for (let k = 0; k < 4; k += 1) ctx.fillRect(4 + k * 8, 10, 3, 12); // the lightening holes
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

function strip(length, width, colour, y) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(width, 0.05, length), new THREE.MeshLambertMaterial({ color: colour }));
  m.position.y = y;
  return m;
}

/** A concrete runway's camouflage, painted in code, the same each time for each airfield (`seed`). */
function camoTexture(g, seed) {
  const C = LOOK.camo;
  const w = Math.round(g.width * C.pxPerM[0]);
  const h = Math.round(g.length * C.pxPerM[1]);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = `#${C.base.toString(16).padStart(6, '0')}`;
  ctx.fillRect(0, 0, w, h);
  const rnd = (k, salt) => hash2(seed, k, salt);
  ctx.globalAlpha = C.patchAlpha;
  const patches = Math.round((g.length / 100) * C.patchesPer100m);
  for (let k = 0; k < patches; k += 1) {
    ctx.fillStyle = C.colours[Math.floor(rnd(k, 61) * C.colours.length)];
    ctx.beginPath();
    ctx.ellipse(rnd(k, 62) * w, rnd(k, 63) * h, (0.3 + 0.5 * rnd(k, 64)) * w, (15 + 45 * rnd(k, 65)) * C.pxPerM[1], rnd(k, 66) * Math.PI, 0, 2 * Math.PI);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = C.hedge;
  ctx.lineWidth = C.hedgeWidth * C.pxPerM[1];
  for (let along = C.hedgeEvery[0] * rnd(0, 67), k = 0; along < g.length; k += 1) {
    const slant = (rnd(k, 68) - 0.5) * 40; // m, so the line crosses at a slant like a field boundary
    ctx.beginPath();
    ctx.moveTo(0, (along - slant / 2) * C.pxPerM[1]);
    ctx.lineTo(w, (along + slant / 2) * C.pxPerM[1]);
    ctx.stroke();
    along += C.hedgeEvery[0] + (C.hedgeEvery[1] - C.hedgeEvery[0]) * rnd(k, 69);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** A concrete runway, camouflaged. */
function concreteStrip(g, y, seed) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(g.width, 0.05, g.length), new THREE.MeshLambertMaterial({ map: camoTexture(g, seed) }));
  m.position.y = y;
  return m;
}

/** A landing ground's runway, textured with its track. */
function trackStrip(g, y) {
  const tex = trackTexture(g.track);
  tex.repeat.set(g.width / TRACKS[g.track].size, g.length / TRACKS[g.track].size);
  const m = new THREE.Mesh(new THREE.BoxGeometry(g.width, 0.05, g.length), new THREE.MeshLambertMaterial({ map: tex }));
  m.position.y = y;
  return m;
}

/** A geometry moved to runway-local (across, y, along) and turned `turn` about the vertical. */
function placed(geometry, across, y, along, turn = 0) {
  geometry.rotateY(turn);
  geometry.translate(across, y, along);
  return geometry;
}

/** The geometries of one layout item, sorted by colour. */
function itemParts(item, y, parts) {
  const add = (colour, g) => { (parts[colour] ??= []).push(g); };
  // Runway-local z runs towards the far end (along), so negate `along` for the strip frame below.
  const z = -item.along;
  const x = item.across;
  if (item.type === 'hangar') {
    add(LOOK.hangar, placed(new THREE.BoxGeometry(item.depth, item.height * 0.6, item.width), x, y + item.height * 0.3, z));
    const roof = new THREE.CylinderGeometry(item.depth / 2, item.depth / 2, item.width, 12, 1, false, 0, Math.PI);
    roof.rotateZ(Math.PI / 2);
    roof.rotateY(Math.PI / 2);
    roof.scale(1, (item.height * 0.4) / (item.depth / 2), 1);
    add(LOOK.roof, placed(roof, x, y + item.height * 0.6, z, Math.PI / 2));
  } else if (item.type === 'control') {
    add(LOOK.control, placed(new THREE.BoxGeometry(item.depth, item.height, item.width), x, y + item.height / 2, z));
  } else if (item.type === 'pen') {
    // Back wall away from the runway, two side walls; open towards the runway.
    const s = Math.sign(item.across);
    add(LOOK.earth, placed(new THREE.BoxGeometry(item.wall, item.wall, item.width), x + s * item.depth / 2, y + item.wall / 2, z));
    for (const e of [-1, 1]) add(LOOK.earth, placed(new THREE.BoxGeometry(item.depth, item.wall, item.wall), x, y + item.wall / 2, z + e * item.width / 2));
  } else if (item.type === 'tent') {
    add(LOOK.tent, placed(new THREE.ConeGeometry(item.size * 0.7, item.size * 0.8, 4), x, y + item.size * 0.4, z, Math.PI / 4));
  } else if (item.type === 'windsock') {
    add(LOOK.pole, placed(new THREE.CylinderGeometry(0.15, 0.15, item.height, 6), x, y + item.height / 2, z));
    const sock = new THREE.ConeGeometry(0.6, 3, 8, 1, true);
    sock.rotateZ(Math.PI / 2); // streaming out sideways
    add(LOOK.sock, placed(sock, x + 1.5, y + item.height - 0.6, z));
  }
}

/** A group for every airfield; `heightOf(g)` gives its level height (the terrain's flat). */
export function createAirfieldMeshes(heightOf) {
  const all = new THREE.Group();
  AIRFIELDS.forEach((g, n) => {
    const field = new THREE.Group();
    const y = heightOf(g) + LOOK.lift;
    field.add(strip(g.length + 200, g.width + 120, LOOK.apron, y - 0.03));
    if (g.track && TRACKS[g.track]) field.add(trackStrip(g, y));
    else if (g.surface === 'paved') field.add(concreteStrip(g, y, n + 1));
    else field.add(strip(g.length, g.width, LOOK.grass, y));
    const parts = {};
    // Taxiways and aprons, just below the runway so the runway is drawn over any overlap.
    for (const p of concretePads(g)) (parts[LOOK.taxiway] ??= []).push(placed(new THREE.BoxGeometry(p.width, 0.05, p.length), p.across, y - 0.01, -p.along));
    for (const item of airfieldLayout(g)) itemParts(item, y, parts);
    for (const [colour, list] of Object.entries(parts)) {
      field.add(new THREE.Mesh(mergeGeometries(list.map((p) => p.toNonIndexed())), new THREE.MeshLambertMaterial({ color: Number(colour) })));
    }
    // The strips run along local Z; turn them so local -Z points along the runway heading.
    field.rotation.y = -g.headingRad;
    field.position.set(g.x, 0, g.z);
    all.add(field);
  });
  return all;
}
