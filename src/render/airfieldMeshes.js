// The 1944 airfields drawn on the terrain: each runway as a strip at the airfield's level height
// (src/world/airfieldFlats.js), concrete grey with threshold bars, or the laid track of a landing
// ground (D53): square mesh on grass (green with a faint grid), hessian (dark brown) or pierced steel
// planking (grey, plank seams); and the buildings and equipment of
// src/world/airfieldLayout.js (illustrative layouts): hangars, control building, dispersal pens,
// tents and a windsock. Parts of the same colour are merged, so each airfield costs few draw calls.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { AIRFIELDS } from '../world/airfieldFlats.js';
import { airfieldLayout } from '../world/airfieldLayout.js';

/** Display choices (not historical data). */
const LOOK = {
  paved: 0x77736b, grass: 0x5d7a3e, apron: 0x7a9450, bars: 0xe8e6dc, lift: 0.08,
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
  for (const g of AIRFIELDS) {
    const field = new THREE.Group();
    const y = heightOf(g) + LOOK.lift;
    field.add(strip(g.length + 200, g.width + 120, LOOK.apron, y - 0.03));
    if (g.track && TRACKS[g.track]) field.add(trackStrip(g, y));
    else field.add(strip(g.length, g.width, g.surface === 'paved' ? LOOK.paved : LOOK.grass, y));
    if (g.surface === 'paved') {
      for (const end of [-1, 1]) {
        for (let k = -3; k <= 3; k += 1) {
          if (k === 0) continue;
          const bar = strip(20, 2.5, LOOK.bars, y + 0.03);
          bar.position.set(k * (g.width / 8), y + 0.03, end * (g.length / 2 - 15));
          field.add(bar);
        }
      }
    }
    const parts = {};
    for (const item of airfieldLayout(g)) itemParts(item, y, parts);
    for (const [colour, list] of Object.entries(parts)) {
      field.add(new THREE.Mesh(mergeGeometries(list.map((p) => p.toNonIndexed())), new THREE.MeshLambertMaterial({ color: Number(colour) })));
    }
    // The strips run along local Z; turn them so local -Z points along the runway heading.
    field.rotation.y = -g.headingRad;
    field.position.set(g.x, 0, g.z);
    all.add(field);
  }
  return all;
}
