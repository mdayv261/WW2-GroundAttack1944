// Airfields on the terrain: each airfield's runway (src/world/airfields1944.js) in game metres, and a
// level area around it so the wheels and the runway mesh sit on flat ground at the field's height.
// The terrain (terrain.js) asks each flat whether a point is inside it, and for the surface there.

import { unwrap } from '../aircraft/common.js';
import { toGame } from './geo.js';
import { AIRFIELDS_1944 } from './airfields1944.js';

/** Display and ground-shaping choices (not historical data). */
export const FLAT = Object.freeze({
  endMargin: 250, // m of level grass beyond each runway end
  sideMargin: 150, // m of level grass either side of the runway (taxiways, dispersals)
  treeClearance: 500, // m from any point of a runway's centre line kept clear of trees (product owner, D53)
});
const RAD = Math.PI / 180;

/** An airfield in game terms: centre, unit vector along the runway, and its plain data. */
export function airfieldGeometry(data) {
  const a = unwrap(data);
  const c = toGame(a.lat, a.lon);
  const h = a.heading * RAD;
  return { ...a, x: c.x, z: c.z, dir: { x: Math.sin(h), z: -Math.cos(h) }, headingRad: h };
}

/** Runway-local coordinates of game point (x, z): along the runway and across it (m). */
export function runwayLocal(g, x, z) {
  const dx = x - g.x;
  const dz = z - g.z;
  return { along: dx * g.dir.x + dz * g.dir.z, across: dx * -g.dir.z + dz * g.dir.x };
}

/** Whether game point (x, z) lies within `dist` m of any point of the runway's centre line. */
export function nearRunway(g, x, z, dist) {
  const p = runwayLocal(g, x, z);
  const along = Math.max(0, Math.abs(p.along) - g.length / 2);
  return Math.hypot(along, p.across) < dist;
}

/**
 * A test for the area { minX, minZ, maxX, maxZ }: (x, z) => true where trees may stand, false within
 * FLAT.treeClearance of a runway (D53). Only airfields that can reach the area are checked.
 */
export function clearOfRunways(box, dist = FLAT.treeClearance) {
  const near = AIRFIELDS.filter((g) => {
    const reach = g.length / 2 + dist;
    return g.x + reach > box.minX && g.x - reach < box.maxX && g.z + reach > box.minZ && g.z - reach < box.maxZ;
  });
  if (!near.length) return () => true;
  return (x, z) => !near.some((g) => nearRunway(g, x, z, dist));
}

/**
 * A level area for one airfield at `height` (m), for terrain.addFlat. `pads` are its concrete
 * taxiways and aprons (airfieldLayout.concretePads), paved for the wheels.
 */
export function airfieldFlat(g, height, pads = []) {
  const halfL = g.length / 2;
  const halfW = g.width / 2;
  return {
    airfield: g,
    height,
    contains(x, z) {
      const p = runwayLocal(g, x, z);
      return Math.abs(p.along) <= halfL + FLAT.endMargin && Math.abs(p.across) <= halfW + FLAT.sideMargin;
    },
    surface(x, z) {
      const p = runwayLocal(g, x, z);
      if (Math.abs(p.along) <= halfL && Math.abs(p.across) <= halfW) return g.surface;
      const onPad = pads.some((q) => Math.abs(p.along - q.along) <= q.length / 2 && Math.abs(p.across - q.across) <= q.width / 2);
      return onPad ? 'paved' : 'grass';
    },
  };
}

/** All airfields, in game terms. */
export const AIRFIELDS = AIRFIELDS_1944.map(airfieldGeometry);

/** Add every airfield's level area to the terrain, at the ground height at its centre. */
export function addAirfieldFlats(terrain, padsOf = () => []) {
  for (const g of AIRFIELDS) terrain.addFlat(airfieldFlat(g, Math.round(terrain.height(g.x, g.z)), padsOf(g)));
}

/** Where a runway start begins: on the centre line, `back` m in from the threshold, facing along it. */
export function runwayStart(g, back = 60) {
  const d = g.length / 2 - back;
  return { x: g.x - g.dir.x * d, z: g.z - g.dir.z * d, heading: g.headingRad };
}
