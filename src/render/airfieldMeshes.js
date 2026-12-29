// The 1944 airfields drawn on the terrain: each runway as a strip at the airfield's level height
// (src/world/airfieldFlats.js), concrete grey or the darker green of a square-mesh track, with
// threshold bars on the concrete runways. Hangars, dispersals and windsocks come in Phase 4 part B.

import * as THREE from 'three';
import { AIRFIELDS } from '../world/airfieldFlats.js';

/** Display choices (not historical data). */
const LOOK = { paved: 0x77736b, grass: 0x5d7a3e, apron: 0x7a9450, bars: 0xe8e6dc, lift: 0.08 };

function strip(length, width, colour, y) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(width, 0.05, length), new THREE.MeshLambertMaterial({ color: colour }));
  m.position.y = y;
  return m;
}

/** A group for every airfield; `heightOf(g)` gives its level height (the terrain's flat). */
export function createAirfieldMeshes(heightOf) {
  const all = new THREE.Group();
  for (const g of AIRFIELDS) {
    const field = new THREE.Group();
    const y = heightOf(g) + LOOK.lift;
    field.add(strip(g.length + 200, g.width + 120, LOOK.apron, y - 0.03));
    field.add(strip(g.length, g.width, g.surface === 'paved' ? LOOK.paved : LOOK.grass, y));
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
    // The strips run along local Z; turn them so local -Z points along the runway heading.
    field.rotation.y = -g.headingRad;
    field.position.set(g.x, 0, g.z);
    all.add(field);
  }
  return all;
}
