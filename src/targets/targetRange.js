// The target range (Phase 5 part B; D58): ground targets placed around the chosen airfield from the
// real map, for trying each weapon on each target until the missions (Phase 7). Within about 15 km:
//   - a train (locomotive, tender, ten wagons) running on the nearest railway;
//   - a rail yard: wagons on sidings and a goods shed beside the nearest station;
//   - a bridge where the nearest railway or main road crosses a river;
//   - a tank column moving along the nearest main road, and a few vehicles parked beside it;
//   - parked aircraft at the airfield (in the pens at a Luftwaffe field, in a line at a landing ground);
//   - light flak (Part C, D62) at the bridge, the yard and the airfield, and a Flakvierling with the column.
// Pure: takes the loaded map tiles; returns targets and convoys.

import { unwrap } from '../aircraft/common.js';
import { AIRCRAFT } from '../aircraft/index.js';
import { worldLines, crossings } from '../world/crossings.js';
import { tileBounds } from '../world/geo.js';
import { airfieldLayout } from '../world/airfieldLayout.js';
import { createTarget } from './damage.js';
import { createConvoy, CONVOY } from './convoys.js';
import { flakGun } from '../flak/flak.js';

/** Layout choices (illustrative). */
export const RANGE = Object.freeze({
  reach: 15000, // m from the airfield
  stitch: 3, // m: line pieces cut at tile edges whose ends lie this close are joined
  wagons: 10, couplingGap: 1, // m between vehicles of a train
  sidings: [-8, -12.5, -17], sidingWagons: 6, shedOffset: -30,
  column: ['tiger', 'tiger', 'panther', 'panther', 'pz4', 'pz4', 'halftrack', 'halftrack', 'truck', 'truck', 'truck', 'truck'],
  columnGap: 20, // m between vehicles on the road
  parked: ['panther', 'pz4', 'truck'], parkedOffset: 60, parkedSpacing: 15,
  aircraftLine: 60, // m from the runway edge at a landing ground
  aircraftSpacing: 55,
  flakOffset: 60, // m from a bridge or yard to its guns
});

/** A flak gun: a ground target that also fires (src/flak/flak.js). */
function flakSite(type, x, z, heading, heightOf) {
  const target = createTarget('flak', x, heightOf(x, z), z, heading, { name: flakGun(type).name, flakType: type });
  return { type, target, timer: 0, seen: 0 };
}

const dist2 = (p, x, z) => (p[0] - x) ** 2 + (p[1] - z) ** 2;

/** Join line pieces cut at tile edges into longer polylines, starting from `first`. */
function stitch(first, lines) {
  let pts = [...first.pts];
  const used = new Set([first]);
  for (let grow = 0; grow < 40; grow += 1) {
    const end = pts[pts.length - 1];
    const next = lines.find((l) => !used.has(l) && (dist2(l.pts[0], ...end) < RANGE.stitch ** 2 || dist2(l.pts[l.pts.length - 1], ...end) < RANGE.stitch ** 2));
    if (!next) break;
    used.add(next);
    pts = pts.concat(dist2(next.pts[0], ...end) < RANGE.stitch ** 2 ? next.pts.slice(1) : [...next.pts].reverse().slice(1));
  }
  return pts;
}

/** The point of a polyline nearest (x, z): { index of segment, distance along, gap }. */
function nearestOn(pts, x, z) {
  let best = { gap: Infinity, along: 0 };
  let run = 0;
  for (let k = 0; k + 1 < pts.length; k += 1) {
    const [ax, az] = pts[k];
    const dx = pts[k + 1][0] - ax;
    const dz = pts[k + 1][1] - az;
    const len = Math.hypot(dx, dz);
    if (len > 0) {
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (len * len)));
      const gap = Math.hypot(ax + dx * t - x, az + dz * t - z);
      if (gap < best.gap) best = { gap, along: run + len * t };
    }
    run += len;
  }
  return { ...best, total: run };
}

/** The nearest line (stitched) to (x, z) within reach, as a path heading the longer way from the nearest point. */
function nearestPath(lines, x, z, reach) {
  let best = null;
  for (const l of lines) {
    const n = nearestOn(l.pts, x, z);
    if (n.gap < reach && (!best || n.gap < best.n.gap)) best = { l, n };
  }
  if (!best) return null;
  // Stitch both ways, then run from the nearest point towards the longer end.
  const forward = stitch(best.l, lines);
  const whole = stitch({ pts: [...forward].reverse() }, lines);
  const n = nearestOn(whole, x, z);
  const path = n.along > n.total / 2 ? [...whole].reverse() : whole;
  return { path, start: n.along > n.total / 2 ? n.total - n.along : n.along };
}

const at = (g, along, across) => ({ x: g.x + g.dir.x * along - g.dir.z * across, z: g.z + g.dir.z * along + g.dir.x * across });

/** Parked aircraft at an airfield: in the pens (Luftwaffe) or in a line (landing ground), facing the runway. */
function parkedAircraft(g, heightOf) {
  const types = g.side === 'German' ? ['fw190a8', 'bf109g6'] : ['typhoon1b', 'p47d30'];
  const spots = g.side === 'German'
    ? airfieldLayout(g).filter((i) => i.type === 'pen').map((p) => ({ along: p.along, across: p.across }))
    : Array.from({ length: 8 }, (_, k) => ({ along: (k - 3.5) * RANGE.aircraftSpacing, across: -(g.width / 2 + RANGE.aircraftLine) }));
  return spots.map((s, k) => {
    const id = types[k % 2];
    const d = unwrap(AIRCRAFT[id].dimensions);
    const p = at(g, s.along, s.across);
    // Nose towards the runway.
    return createTarget('aircraft', p.x, heightOf(p.x, p.z), p.z, g.headingRad + (s.across < 0 ? Math.PI / 2 : -Math.PI / 2), { length: d.length, width: d.span, aircraftId: id, side: g.side });
  });
}

/** Place the target range around airfield g (airfieldFlats.AIRFIELDS entry) from the loaded tiles. */
export function buildTargetRange(g, tiles, heightOf) {
  const targets = [];
  const convoys = [];
  const groups = [];
  const flak = [];
  /** Flak guns around a point (x, z) along heading h: [[type, along, across], ...]. */
  const guns = (x, z, h, list) => {
    const ux = Math.sin(h);
    const uz = -Math.cos(h);
    for (const [type, along, across] of list) {
      const s = flakSite(type, x + ux * along - uz * across, z + uz * along + ux * across, h, heightOf);
      flak.push(s);
      targets.push(s.target);
    }
  };
  const near = tiles.filter((t) => { const b = tileBounds(t.i, t.j); return g.x > b.minX - RANGE.reach && g.x < b.maxX + RANGE.reach && g.z > b.minZ - RANGE.reach && g.z < b.maxZ + RANGE.reach; });
  const add = (group, list) => { targets.push(...list); groups.push({ label: group, targets: list }); };

  // Train on the nearest railway.
  const rails = near.flatMap((t) => worldLines(t, 'rail', ['main']));
  const railPath = nearestPath(rails, g.x, g.z, RANGE.reach);
  if (railPath) {
    const parts = ['locomotive', 'tender', ...Array(RANGE.wagons).fill('wagon')].map((type) => createTarget(type, 0, 0, 0, 0));
    let behind = 0;
    const vehicles = parts.map((t) => { const v = { target: t, behind: behind + t.size.l / 2 }; behind += t.size.l + RANGE.couplingGap; return v; });
    convoys.push(createConvoy(railPath.path, railPath.start + behind, CONVOY.trainSpeed, vehicles, 'train'));
    add('Train', parts);
  }

  // Rail yard at the nearest station with a railway beside it.
  const nearestRail = (x, z) => rails.reduce((best, r) => {
    const q = nearestOn(r.pts, x, z);
    return !best || q.gap < best.q.gap ? { r, q } : best;
  }, null);
  let yard = null;
  for (const t of near) {
    const b = tileBounds(t.i, t.j);
    const st = t.features.stations ?? [];
    for (let k = 0; k + 2 < st.length; k += 3) {
      if (!st[k + 2]) continue; // halts have no yard
      const x = b.minX + st[k];
      const z = b.minZ + st[k + 1];
      const d = Math.hypot(x - g.x, z - g.z);
      if (d > RANGE.reach || (yard && d >= yard.d)) continue;
      const track = nearestRail(x, z);
      if (track && track.q.gap < 150) yard = { d, track };
    }
  }
  if (yard) {
    const { x: px, z: pz, heading } = pointOn(yard.track.r.pts, yard.track.q.along);
    const ux = Math.sin(heading);
    const uz = -Math.cos(heading);
    const list = [];
    for (const off of RANGE.sidings) {
      for (let k = 0; k < RANGE.sidingWagons; k += 1) {
        const along = (k - (RANGE.sidingWagons - 1) / 2) * 9;
        const x = px + ux * along - uz * off;
        const z = pz + uz * along + ux * off;
        list.push(createTarget('wagon', x, heightOf(x, z), z, heading));
      }
    }
    const sx = px - uz * RANGE.shedOffset;
    const sz = pz + ux * RANGE.shedOffset;
    list.push(createTarget('shed', sx, heightOf(sx, sz), sz, heading));
    add('Rail yard', list);
    guns(px, pz, heading, [['flak36', 0, -RANGE.flakOffset], ['flak38', 80, 25], ['flak38', -80, -25]]);
  }

  // Bridge at the nearest crossing.
  const cross = near.flatMap((t) => crossings(t)).map((c) => ({ ...c, d: Math.hypot(c.x - g.x, c.z - g.z) })).filter((c) => c.d < RANGE.reach).sort((a, b) => a.d - b.d)[0];
  if (cross) {
    add('Bridge', [createTarget('bridge', cross.x, heightOf(cross.x, cross.z), cross.z, cross.heading, { carries: cross.kind })]);
    guns(cross.x, cross.z, cross.heading, [['flak38', 0, RANGE.flakOffset], ['flak38', 0, -RANGE.flakOffset], ['flakvierling', 90, 30]]);
  }

  // Tank column on the nearest main road, and vehicles parked beside it.
  const roads = near.flatMap((t) => worldLines(t, 'road', ['main']));
  const roadPath = nearestPath(roads, g.x, g.z, RANGE.reach);
  if (roadPath) {
    const parts = RANGE.column.map((type) => createTarget(type, 0, 0, 0, 0));
    // A Flakvierling rides with the column (on a half-track; drawn as the gun).
    const columnFlak = flakSite('flakvierling', 0, 0, 0, () => 0);
    flak.push(columnFlak);
    parts.splice(6, 0, columnFlak.target);
    const vehicles = parts.map((t, k) => ({ target: t, behind: k * RANGE.columnGap }));
    convoys.push(createConvoy(roadPath.path, roadPath.start + vehicles.length * RANGE.columnGap, CONVOY.columnSpeed, vehicles, 'column'));
    add('Tank column', parts);
    const p = pointOn(roadPath.path, roadPath.start);
    const ux = Math.sin(p.heading);
    const uz = -Math.cos(p.heading);
    add('Parked vehicles', RANGE.parked.map((type, k) => {
      const along = k * RANGE.parkedSpacing;
      const x = p.x + ux * along - uz * RANGE.parkedOffset;
      const z = p.z + uz * along + ux * RANGE.parkedOffset;
      return createTarget(type, x, heightOf(x, z), z, p.heading + Math.PI / 2);
    }));
  }

  add('Parked aircraft', parkedAircraft(g, heightOf));
  // Flak round the airfield: Luftwaffe guns at a German field, Allied guns at a landing ground.
  const half = g.length / 2;
  const side = g.width / 2 + 200;
  const fieldGuns = g.side === 'German'
    ? [['flak36', half + 150, 0], ['flak36', -half - 150, 0], ['flakvierling', 0, side], ['flakvierling', 0, -side], ['flak38', 350, side], ['flak38', -350, -side]]
    : [['bofors', half + 150, 0], ['bofors', -half - 150, 0], ['m45', 0, side], ['m45', 0, -side]];
  guns(g.x, g.z, g.headingRad, fieldGuns);
  targets.forEach((t, k) => { t.id = k + 1; });
  return { targets, convoys, groups, flak };
}

/** Position and heading at distance s along a polyline. */
function pointOn(pts, s) {
  let run = 0;
  for (let k = 0; k + 1 < pts.length; k += 1) {
    const dx = pts[k + 1][0] - pts[k][0];
    const dz = pts[k + 1][1] - pts[k][1];
    const len = Math.hypot(dx, dz);
    if (run + len >= s || k + 2 === pts.length) {
      const f = len ? Math.min(1, (s - run) / len) : 0;
      return { x: pts[k][0] + dx * f, z: pts[k][1] + dz * f, heading: Math.atan2(dx, -dz) };
    }
    run += len;
  }
  return { x: pts[0][0], z: pts[0][1], heading: 0 };
}

