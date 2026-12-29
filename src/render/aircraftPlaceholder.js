// A simple low-polygon stand-in for each aircraft, sized from its data, so attitude and
// movement are easy to judge in Phase 1. Proper models with 1944 markings come later.
// Built in body axes (+X forward, +Y up, +Z right); the flight model's orientation quaternion
// is copied straight onto it.

import * as THREE from 'three';

const COLOURS = {
  Allied: { body: 0x5b6348, roundel: 0x1f3f8f, stripe: 0xffffff },
  German: { body: 0x6b7560, roundel: 0x111111, stripe: 0xd8d0a0 },
};
// Shape proportions of the stand-in (display only).
const FUSELAGE_DEPTH = 0.12; // × length
const WING_THICKNESS = 0.12; // m
const TAIL_SPAN = 0.36; // × wing span

export function createAircraftPlaceholder(model) {
  const colours = COLOURS[model.side] ?? COLOURS.Allied;
  const group = new THREE.Group();
  const body = new THREE.MeshLambertMaterial({ color: colours.body, flatShading: true });
  const dark = new THREE.MeshLambertMaterial({ color: colours.roundel, flatShading: true });
  const light = new THREE.MeshLambertMaterial({ color: colours.stripe, flatShading: true });

  const L = model.length;
  const d = FUSELAGE_DEPTH * L;
  const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(d * 0.35, d * 0.55, L, 8), body);
  fuselage.rotation.z = Math.PI / 2; // cylinder along X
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

  const tailSpan = TAIL_SPAN * model.span;
  const tail = new THREE.Mesh(new THREE.BoxGeometry(model.chord * 0.6, WING_THICKNESS * 0.8, tailSpan), body);
  tail.position.set(-0.45 * L, 0, 0);
  group.add(tail);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(model.chord * 0.6, tailSpan * 0.45, WING_THICKNESS * 0.8), body);
  fin.position.set(-0.45 * L, tailSpan * 0.22, 0);
  group.add(fin);

  const spinner = new THREE.Mesh(new THREE.ConeGeometry(d * 0.3, d * 0.6, 8), dark);
  spinner.rotation.z = -Math.PI / 2;
  spinner.position.set(0.5 * L + d * 0.3, 0, 0);
  group.add(spinner);
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(model.propeller.diameter / 2, 24),
    new THREE.MeshBasicMaterial({ color: 0x222222, transparent: true, opacity: 0.18, side: THREE.DoubleSide }),
  );
  disc.rotation.y = Math.PI / 2;
  disc.position.set(0.5 * L + 0.05, 0, 0);
  group.add(disc);
  return group;
}
