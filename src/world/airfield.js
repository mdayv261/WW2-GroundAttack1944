// Temporary airfield for Phase 2 take-offs and landings, on the flat ground: a paved runway with
// threshold bars and a centre line, a grass strip beside it, a windsock, hangars and trees. The real
// 1944 airfields replace it with the France map (Phase 4). Built in code, low-polygon; Country
// Airfield was the guide for the scenery (no code copied).
// Layout: the runway runs north from its start point at the world origin (heading 0 = north = -Z).

import * as THREE from 'three';

/** Size and placing (display choices for a generic 1944 airfield; the real ones come in Phase 4). */
export const AIRFIELD = Object.freeze({
  runway: { length: 1600, width: 50 }, // paved runway, m
  grass: { length: 1200, width: 80, offset: 90 }, // grass strip east of the runway: centre line offset, m
  startBack: 60, // m of runway behind the start point (the runway's south end is at +60 m)
  windsock: { x: -80, z: -300, pole: 8 },
  hangars: [{ x: -170, z: -250 }, { x: -170, z: -330 }, { x: -170, z: -410 }],
});

const MARK = 0xe8e6dc;

function box(w, h, d, color) {
  return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color, flatShading: true }));
}

export function createAirfield() {
  const group = new THREE.Group();
  const { runway, grass } = AIRFIELD;
  const midZ = AIRFIELD.startBack - runway.length / 2;

  const paved = box(runway.width, 0.05, runway.length, 0x77736b);
  paved.position.set(0, 0.03, midZ);
  group.add(paved);
  const strip = box(grass.width, 0.03, grass.length, 0x5f8a3e);
  strip.position.set(grass.offset, 0.02, midZ);
  group.add(strip);

  // Threshold bars at both ends and a dashed centre line.
  for (const zEnd of [AIRFIELD.startBack - 15, AIRFIELD.startBack - runway.length + 15]) {
    for (let i = -4; i <= 4; i += 1) {
      if (i === 0) continue;
      const bar = box(2.5, 0.06, 24, MARK);
      bar.position.set(i * 5, 0.06, zEnd);
      group.add(bar);
    }
  }
  for (let z = AIRFIELD.startBack - 60; z > AIRFIELD.startBack - runway.length + 60; z -= 50) {
    const dash = box(0.9, 0.06, 25, MARK);
    dash.position.set(0, 0.06, z);
    group.add(dash);
  }

  // Windsock: pole and an orange cone pointing downwind (calm air: hanging along the runway).
  const { windsock } = AIRFIELD;
  const pole = box(0.25, windsock.pole, 0.25, 0xcccccc);
  pole.position.set(windsock.x, windsock.pole / 2, windsock.z);
  group.add(pole);
  const sock = new THREE.Mesh(new THREE.ConeGeometry(0.8, 4, 10, 1, true), new THREE.MeshLambertMaterial({ color: 0xff7a1a, side: THREE.DoubleSide }));
  sock.rotation.x = Math.PI / 2;
  sock.position.set(windsock.x, windsock.pole - 0.5, windsock.z + 2);
  group.add(sock);

  // Hangars and a few trees.
  for (const h of AIRFIELD.hangars) {
    const hangar = box(40, 12, 30, 0x6b6a58);
    hangar.position.set(h.x, 6, h.z);
    group.add(hangar);
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(20, 20, 30, 12, 1, false, 0, Math.PI), new THREE.MeshLambertMaterial({ color: 0x55584a, flatShading: true }));
    roof.rotation.x = Math.PI / 2;
    roof.rotation.z = Math.PI / 2;
    roof.position.set(h.x, 12, h.z);
    group.add(roof);
  }
  let seed = 11;
  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 60; i += 1) {
    const x = (rand() < 0.5 ? -1 : 1) * (220 + rand() * 400);
    const z = AIRFIELD.startBack - rand() * (runway.length + 400);
    const tree = new THREE.Mesh(new THREE.ConeGeometry(4 + rand() * 3, 12 + rand() * 8, 7), new THREE.MeshLambertMaterial({ color: 0x3f5f2c, flatShading: true }));
    tree.position.set(x, 8, z);
    group.add(tree);
  }
  return group;
}
