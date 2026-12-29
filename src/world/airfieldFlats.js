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

/** A level area for one airfield at `height` (m), for terrain.addFlat. */
export function airfieldFlat(g, height) {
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
      return Math.abs(p.along) <= halfL && Math.abs(p.across) <= halfW ? g.surface : 'grass';
    },
  };
}

/** All airfields, in game terms. */
export const AIRFIELDS = AIRFIELDS_1944.map(airfieldGeometry);

/** Add every airfield's level area to the terrain, at the ground height at its centre. */
export function addAirfieldFlats(terrain) {
  for (const g of AIRFIELDS) terrain.addFlat(airfieldFlat(g, Math.round(terrain.height(g.x, g.z))));
}

/** Where a runway start begins: on the centre line, `back` m in from the threshold, facing along it. */
export function runwayStart(g, back = 60) {
  const d = g.length / 2 - back;
  return { x: g.x - g.dir.x * d, z: g.z - g.dir.z * d, heading: g.headingRad };
}
