// A simple low-polygon stand-in for each aircraft, sized from its data, so attitude and
// movement are easy to judge. Proper models with 1944 markings come later.
// Built in body axes (+X forward, +Y up, +Z right); the flight model's orientation quaternion
// is copied straight onto it.
//   - single-engine fighters: fuselage, wing, tail, propeller disc on the nose;
//   - twins: an engine nacelle and propeller disc at each engine (the P-38: twin booms and fins);
//   - the jet: an engine pod under each wing, no propeller.
// The wheels stand at the undercarriage's real positions (main wheels and the tail or nose wheel)
// and are shown only when the gear is down (group.userData.gear).

import * as THREE from 'three';

const COLOURS = {
  Allied: { body: 0x5b6348, roundel: 0x1f3f8f, stripe: 0xffffff },
  German: { body: 0x6b7560, roundel: 0x111111, stripe: 0xd8d0a0 },
};
// Shape proportions of the stand-in (display only).
const FUSELAGE_DEPTH = 0.12; // × length
const WING_THICKNESS = 0.12; // m
const TAIL_SPAN = 0.36; // × wing span
const NACELLE_LENGTH = 0.38; // × length
const WHEEL_RADIUS = 0.35; // m
/** Aircraft drawn with twin booms in place of a rear fuselage (display only). */
const TWIN_BOOM = new Set(['p38j25']);

const along = (mesh) => { mesh.rotation.z = Math.PI / 2; return mesh; }; // a cylinder laid along X

function propeller(group, model, x, y, z, dark) {
  const d = FUSELAGE_DEPTH * model.length;
  const spinner = new THREE.Mesh(new THREE.ConeGeometry(d * 0.3, d * 0.6, 8), dark);
  spinner.rotation.z = -Math.PI / 2;
  spinner.position.set(x + d * 0.3, y, z);
  group.add(spinner);
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(model.propeller.diameter / 2, 24),
    new THREE.MeshBasicMaterial({ color: 0x222222, transparent: true, opacity: 0.18, side: THREE.DoubleSide }),
  );
  disc.rotation.y = Math.PI / 2;
  disc.position.set(x + 0.05, y, z);
  group.add(disc);
}

export function createAircraftPlaceholder(model) {
  const colours = COLOURS[model.side] ?? COLOURS.Allied;
  const group = new THREE.Group();
  const body = new THREE.MeshLambertMaterial({ color: colours.body, flatShading: true });
  const dark = new THREE.MeshLambertMaterial({ color: colours.roundel, flatShading: true });
  const light = new THREE.MeshLambertMaterial({ color: colours.stripe, flatShading: true });

  const L = model.length;
  const d = FUSELAGE_DEPTH * L;
  const twin = model.engines.length > 1;
  const boom = TWIN_BOOM.has(model.id);

  // Fuselage (the P-38's is a short central nacelle).
  const fuselageLength = boom ? 0.55 * L : L;
  const fuselage = along(new THREE.Mesh(new THREE.CylinderGeometry(d * 0.35, d * 0.55, fuselageLength, 8), body));
  fuselage.position.x = boom ? 0.22 * L : 0;
  group.add(fuselage);

  const wing = new THREE.Mesh(new THREE.BoxGeometry(model.chord, WING_THICKNESS, model.span), body);
  wing.position.set(0.1 * L, -d * 0.3, 0);
  group.add(wing);
  // Wing-tip markers so the bank angle is easy to read: dark left, light right.
  for (const [z, mat] of [[-0.45 * model.span, dark], [0.45 * model.span, light]]) {
    const tip = new THREE.Mesh(new THREE.BoxGeometry(model.chord * 0.6, WING_THICKNESS * 1.5, 0.1 * model.span), mat);
    tip.position.set(0.1 * L, -d * 0.3, z);
    group.add(tip);
  }

  // Tail: one fin on the fuselage, or (P-38) a tailplane between the booms with a fin on each.
  const tailSpan = boom ? 2 * Math.abs(model.engines[0].pos.z) : TAIL_SPAN * model.span;
  const tail = new THREE.Mesh(new THREE.BoxGeometry(model.chord * 0.6, WING_THICKNESS * 0.8, tailSpan), body);
  tail.position.set(-0.45 * L, 0, 0);
  group.add(tail);
  const finHeight = TAIL_SPAN * model.span * 0.45;
  for (const z of boom ? model.engines.map((e) => e.pos.z) : [0]) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(model.chord * 0.6, finHeight, WING_THICKNESS * 0.8), body);
    fin.position.set(-0.45 * L, finHeight * 0.45, z);
    group.add(fin);
  }

  // Engines.
  if (!twin) propeller(group, model, 0.5 * L, 0, 0, dark);
  for (const e of twin ? model.engines : []) {
    const { x, y, z } = e.pos;
    const length = boom ? 0.95 * L : NACELLE_LENGTH * L;
    const radius = model.jet ? d * 0.38 : d * 0.32;
    const nacelle = along(new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.8, radius, length, 8), body));
    nacelle.position.set(x - length / 2 + 0.1 * L, y, z);
    group.add(nacelle);
    if (model.jet) {
      const intake = along(new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.7, radius * 0.7, 0.05, 8), dark));
      intake.position.set(x + 0.1 * L + 0.02, y, z);
      group.add(intake);
    } else propeller(group, model, x + 0.1 * L, y, z, dark);
  }

  // Wheels, at the undercarriage's positions (contact point + radius).
  const gear = new THREE.Group();
  const tyre = new THREE.MeshLambertMaterial({ color: 0x1a1a1a, flatShading: true });
  for (const w of model.undercarriage.wheels) {
    const r = w.main ? WHEEL_RADIUS : WHEEL_RADIUS * 0.6;
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.2, 10), tyre);
    wheel.rotation.x = Math.PI / 2; // axle along Z
    wheel.position.set(w.pos.x, w.pos.y + r, w.pos.z);
    gear.add(wheel);
  }
  group.add(gear);
  group.userData.gear = gear;
  return group;
}
