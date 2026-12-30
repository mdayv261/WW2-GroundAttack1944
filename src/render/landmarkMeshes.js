// The 1944 landmarks (src/world/landmarks1944.js) as simple recognisable shapes: a cathedral's nave
// and roof, its west towers with their spires (as they stood in 1944) and any crossing spire; the
// Eiffel Tower as three tapering stages. Each sits on the ground under it, set again whenever a
// detailed map tile arrives (setHeights).

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { LANDMARKS } from '../world/landmarks1944.js';

/** Shape choices (not historical data): proportions of the simplified models. */
const LOOK = {
  stone: 0xd4cbb6, roof: 0x5c5e62, iron: 0x5a4a3c,
  naveWidth: 0.22, // of the length
  roofRise: 0.45, // roof height as a share of the nave width
  tower: 0.11, // tower width as a share of the length
  frontTowerSpacing: 0.18, // towers either side of the axis, as a share of the length
  crossing: 0.15, // crossing spire base width as a share of the length
  eiffelStages: [[1, 0.42, 0.19], [0.42, 0.18, 0.38], [0.18, 0.03, 1]], // base and top widths (share of the base), top height (share)
};

const plain = (g) => (g.index ? g.toNonIndexed() : g);

/** A cathedral's stone and roof geometries, west front at -x and choir to the east (+x). */
function cathedral(l) {
  const L = l.length;
  const W = L * LOOK.naveWidth;
  const stone = [new THREE.BoxGeometry(L, l.nave, W).translate(0, l.nave / 2, 0)];
  const roof = [];
  const shape = new THREE.Shape([new THREE.Vector2(-W / 2, 0), new THREE.Vector2(W / 2, 0), new THREE.Vector2(0, W * LOOK.roofRise)]);
  roof.push(new THREE.ExtrudeGeometry(shape, { depth: L, bevelEnabled: false }).translate(0, 0, -L / 2).rotateY(Math.PI / 2).translate(0, l.nave, 0));
  const t = L * LOOK.tower;
  for (const tw of l.westTowers) {
    const z = (tw.side === 'north' ? -1 : 1) * L * LOOK.frontTowerSpacing * (l.westTowers.length > 1 ? 1 : 0);
    stone.push(new THREE.BoxGeometry(t, tw.body, t).translate(-L / 2 + t / 2, tw.body / 2, z));
    if (tw.top > tw.body + 1) {
      const h = tw.top - tw.body;
      roof.push(new THREE.ConeGeometry(t * 0.6, h, 8).translate(-L / 2 + t / 2, tw.body + h / 2, z));
    }
  }
  if (l.crossingSpire) {
    const base = l.nave + W * LOOK.roofRise;
    const h = l.crossingSpire - base;
    roof.push(new THREE.ConeGeometry(L * LOOK.crossing * 0.4, h, 8).translate(L * 0.1, base + h / 2, 0));
  }
  return { stone: mergeGeometries(stone.map(plain)), roof: mergeGeometries(roof.map(plain)) };
}

/** The Eiffel Tower as three tapering square stages. */
function eiffel(l) {
  let y = 0;
  const parts = LOOK.eiffelStages.map(([bottom, top, upTo]) => {
    const h = l.height * upTo - y;
    const g = new THREE.CylinderGeometry((top * l.base) / Math.SQRT2, (bottom * l.base) / Math.SQRT2, h, 4, 1, true).rotateY(Math.PI / 4).translate(0, y + h / 2, 0);
    y += h;
    return plain(g);
  });
  return mergeGeometries(parts);
}

export function createLandmarkMeshes(heightOf) {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshLambertMaterial({ color: LOOK.stone });
  const roofMat = new THREE.MeshLambertMaterial({ color: LOOK.roof });
  const ironMat = new THREE.MeshLambertMaterial({ color: LOOK.iron, side: THREE.DoubleSide });
  const items = LANDMARKS.map((l) => {
    const holder = new THREE.Group();
    if (l.kind === 'cathedral') {
      const g = cathedral(l);
      holder.add(new THREE.Mesh(g.stone, stoneMat), new THREE.Mesh(g.roof, roofMat));
      holder.rotation.y = -(l.axis - 90) * (Math.PI / 180); // the model's +x (east) along the axis
    } else holder.add(new THREE.Mesh(eiffel(l), ironMat));
    holder.position.set(l.x, heightOf(l.x, l.z), l.z);
    group.add(holder);
    return { l, holder };
  });
  return {
    group,
    /** Sit each landmark on the ground again (after a detailed tile arrives). */
    setHeights() { for (const { l, holder } of items) holder.position.y = heightOf(l.x, l.z); },
  };
}
