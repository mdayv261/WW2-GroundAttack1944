// Where a hit lands on an aircraft (Phase 5 part C; D62): simple boxes in body axes (+X forward,
// +Y up, +Z right; m from the centre of gravity) built from each aircraft's size and engine places,
// and what protection each has. Values traced to docs/AIRCRAFT_DATA.md. Pure.

import { sourced, estimate, unwrap } from '../aircraft/common.js';
import { rotateInv, vec } from '../core/math3.js';

const NOT_FOUND = (what) => estimate(false, `${what} not found in the sources read`);

/** Each aircraft's cooling, fuel and protection. */
export const PROTECTION = {
  p47d30: {
    cooling: sourced('radial', 'S23', 'R-2800 radial; oil coolers in the cowling'), fuel: estimate('fuselage', 'S23: main and auxiliary tanks under the cockpit'),
    selfSealing: sourced(true, 'S23', '"Both the main and auxiliary self-sealing fuel tanks were located under the cockpit"'),
    pilotArmour: sourced(true, 'S23', '"The armored cockpit"'), oilArmour: NOT_FOUND('Oil cooler armour'),
  },
  typhoon1b: {
    cooling: sourced('chin', 'S24', 'Liquid-cooled Sabre, the main radiator under the nose; "vulnerability of the ... cooling system to ground fire"'), fuel: estimate('wings', 'S24: inner wing main tanks and nose tanks'),
    selfSealing: NOT_FOUND('Self-sealing tanks'),
    pilotArmour: sourced(true, 'S24', 'Armoured headrest and armour for the cockpit, engine and radiator bath (about 350 kg)'), oilArmour: NOT_FOUND('Oil cooler armour'),
  },
  p38j25: {
    cooling: estimate('booms', 'Liquid-cooled Allisons; coolant radiators on the booms (S25 places the intercooler between the oil coolers); location not stated'), fuel: estimate('wings', 'Wing tanks; not stated'),
    selfSealing: sourced(true, 'S25', 'From the P-38D on: "self-sealing fuel tanks and armor"'),
    pilotArmour: sourced(true, 'S25', 'Cockpit armour from the P-38D on'), oilArmour: NOT_FOUND('Oil cooler armour'),
  },
  mosquitofb6: {
    cooling: sourced('innerWing', 'S26', '"The engine radiators were fitted in the inner wing"'), fuel: estimate('wings', 'S26: wing tanks'),
    selfSealing: NOT_FOUND('Self-sealing tanks'),
    pilotArmour: sourced(true, 'S26', 'Armoured windscreen'), oilArmour: NOT_FOUND('Oil cooler armour'),
  },
  bf109g6: {
    cooling: estimate('wingRadiators', 'Two coolant radiators with a cut-off (S27, read only in summary): under the wings'), fuel: estimate('fuselage', 'S27: L-shaped tank under and behind the cockpit'),
    selfSealing: NOT_FOUND('Self-sealing tanks'),
    pilotArmour: estimate(true, 'S27 (summary): "protected by armour-plate from the back"'), oilArmour: NOT_FOUND('Oil cooler armour'),
  },
  fw190a8: {
    cooling: estimate('radial', 'BMW 801 radial; ring oil cooler in the front cowling (Wikipedia, Fw 190; not in the source table)'), fuel: estimate('fuselage', 'Tanks under the cockpit; not stated'),
    selfSealing: NOT_FOUND('Self-sealing tanks'),
    pilotArmour: estimate(true, 'Cockpit armour; standard A-8 thickness not stated'), oilArmour: estimate(true, 'The front cowling ring round the oil cooler was armoured, 6 mm thickening to 10 mm (Wikipedia, Fw 190, read only in summary)'),
  },
  me262a1a: {
    cooling: estimate('jet', 'Jumo 004 turbojets: no coolant'), fuel: sourced('fuselage', 'S30', 'Two 900 l tanks fore and aft of the cockpit'),
    selfSealing: NOT_FOUND('Self-sealing tanks'),
    pilotArmour: NOT_FOUND('Pilot armour'), oilArmour: NOT_FOUND('Oil cooler armour'),
  },
};

/** A box: zone name, engine index (or null), and its bounds { x0, x1, y0, y1, z0, z1 }. */
const box = (zone, engine, x0, x1, y0, y1, z0, z1) => ({ zone, engine, x0, x1, y0, y1, z0, z1 });

/** The hit boxes of an aircraft (built model), first match wins, so smaller vital parts come first. */
export function damageZones(model) {
  const p = unwrap(PROTECTION[model.id] ?? PROTECTION.p47d30);
  const L = model.length;
  const S = model.span;
  const chord = model.wingArea / S;
  const zones = [];
  const twin = model.engines.length > 1;
  // Cockpit, around the pilot's eye.
  zones.push(box('cockpit', null, -0.12 * L - 0.7, -0.12 * L + 0.6, 0, 1.1, -0.45, 0.45));
  // Engines (and radiators and oil coolers beside them).
  model.engines.forEach((e, i) => {
    const x = twin ? e.pos.x : 0.3 * L;
    const z = twin ? e.pos.z : 0;
    const len = twin ? 0.3 * L : 0.25 * L;
    if (p.cooling === 'chin') zones.push(box('radiator', i, x - len / 2, x + len / 2, -1.0, -0.45, z - 0.45, z + 0.45));
    if (p.cooling === 'booms') zones.push(box('radiator', i, x - len, x - len / 2, -0.4, 0.5, z - 0.4, z + 0.4));
    if (p.cooling === 'radial') zones.push(box('oil', i, x + len / 2 - 0.25, x + len / 2, -0.7, 0.7, z - 0.7, z + 0.7));
    else zones.push(box('oil', i, x - len / 2, x - len / 2 + 0.3, -0.5, 0.2, z - 0.4, z + 0.4));
    zones.push(box('engine', i, x - len / 2, x + len / 2, -0.6, 0.6, z - 0.6, z + 0.6));
  });
  if (p.cooling === 'innerWing' || p.cooling === 'wingRadiators') {
    const engines = model.engines.length;
    for (const side of [-1, 1]) {
      const i = engines > 1 ? (side < 0 ? 0 : 1) : 0; // the radiator cools the engine on its side (or the only one)
      const zIn = p.cooling === 'innerWing' ? 0.6 : 0.2 * S / 2;
      zones.push(box('radiator', i, -chord * 0.3, chord * 0.4, -0.4, 0.15, side < 0 ? -(zIn + 1.2) : zIn, side < 0 ? -zIn : zIn + 1.2));
    }
  }
  // Fuel tanks.
  if (p.fuel === 'fuselage') zones.push(box('fuel', null, -0.12 * L - 1.6, -0.12 * L + 0.8, -0.8, 0.0, -0.5, 0.5));
  else for (const side of [-1, 1]) zones.push(box('fuel', null, -chord * 0.4, chord * 0.3, -0.3, 0.15, side < 0 ? -2.8 : 0.8, side < 0 ? -0.8 : 2.8));
  // Wings (left and right), tail, and the rest of the fuselage.
  zones.push(box('leftWing', null, -chord * 0.6, chord * 0.5, -0.35, 0.35, -S / 2, -0.5));
  zones.push(box('rightWing', null, -chord * 0.6, chord * 0.5, -0.35, 0.35, 0.5, S / 2));
  zones.push(box('tail', null, -0.6 * L, -0.3 * L, -0.5, 1.5, -0.25 * S, 0.25 * S));
  zones.push(box('fuselage', null, -0.6 * L, 0.5 * L, -0.8, 1.0, -0.6, 0.6));
  return { zones, protection: p };
}

/**
 * The zone a segment a→b (body axes) strikes: the first in the list it passes through (vital parts
 * are listed first, as a shell bursting near them does its harm there): { zone, engine, t } or null.
 */
export function zoneHit(zones, a, b) {
  for (const z of zones) {
    let tin = 0;
    let tout = 1;
    let ok = true;
    for (const [k, lo, hi] of [['x', z.x0, z.x1], ['y', z.y0, z.y1], ['z', z.z0, z.z1]]) {
      const d = b[k] - a[k];
      if (Math.abs(d) < 1e-12) { if (a[k] < lo || a[k] > hi) { ok = false; break; } continue; }
      let t0 = (lo - a[k]) / d;
      let t1 = (hi - a[k]) / d;
      if (t0 > t1) [t0, t1] = [t1, t0];
      tin = Math.max(tin, t0);
      tout = Math.min(tout, t1);
      if (tin > tout) { ok = false; break; }
    }
    if (ok) return { zone: z.zone, engine: z.engine, t: tin };
  }
  return null;
}

/**
 * A shell's path over one step (world from → to) in the aircraft's body axes, allowing for the
 * aircraft's own movement over the step (it was at pos − vel·dt when the shell was at `from`).
 */
export function bodySegment(state, from, to, dt) {
  const { pos, vel, q } = state;
  const a = rotateInv(q, vec(from.x - (pos.x - vel.x * dt), from.y - (pos.y - vel.y * dt), from.z - (pos.z - vel.z * dt)));
  const b = rotateInv(q, vec(to.x - pos.x, to.y - pos.y, to.z - pos.z));
  return { a, b };
}

