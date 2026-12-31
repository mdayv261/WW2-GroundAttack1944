// The ground targets on screen (Phase 5 part B): simple low-polygon models sized from each target
// (src/targets/targetTypes.js), following the convoys as they move. A damaged target smokes; a
// destroyed one blackens, burns and smokes (a bridge loses its middle span). Reads the targets; changes nothing.

import * as THREE from 'three';
import { AIRCRAFT } from '../aircraft/index.js';
import { buildModel } from '../physics/aircraftModel.js';
import { createAircraftPlaceholder } from './aircraftPlaceholder.js';

/** Display choices. */
const LOOK = {
  tank: 0x9a8d58, track: 0x3a3830, halftrack: 0x8d8457, cab: 0x5c5f45, canvas: 0x7d7a5a,
  loco: 0x1e1e1e, wheel: 0x6a2020, wagon: 0x6e4b30, roof: 0x55524c, stone: 0x8c8578, brick: 0x8a5a44,
  burnt: 0x1c1b19, flame: 0xff8a30,
  gun: { tiger: 0.55, panther: 0.6, pz4: 0.5 }, // barrel length beyond the hull, × hull length
  smokeEvery: 0.3, // s between smoke puffs from a damaged or burning target
};

const box = (w, h, d, colour, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color: colour }));
  m.position.set(x, y, z);
  return m;
};
const cyl = (r, len, colour, x, y, z, along = 'x') => {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 10), new THREE.MeshLambertMaterial({ color: colour }));
  if (along === 'x') m.rotation.z = Math.PI / 2;
  m.position.set(x, y, z);
  return m;
};

/** A model in target axes: +x forward (along), +y up, +z across (right). */
function build(t) {
  const g = new THREE.Group();
  const { l, w, h } = t.size;
  switch (t.type) {
    case 'tiger': case 'panther': case 'pz4': {
      g.add(box(l, h * 0.45, w * 0.7, LOOK.tank, 0, h * 0.35, 0));
      for (const s of [-1, 1]) g.add(box(l * 0.98, h * 0.32, w * 0.16, LOOK.track, 0, h * 0.16, s * w * 0.42));
      g.add(box(l * 0.42, h * 0.3, w * 0.6, LOOK.tank, l * 0.04, h * 0.72, 0));
      const gl = l * LOOK.gun[t.type];
      g.add(cyl(0.07, gl, LOOK.tank, l * 0.25 + gl / 2, h * 0.74, 0));
      break;
    }
    case 'halftrack':
      g.add(box(l * 0.35, h * 0.6, w * 0.8, LOOK.halftrack, l * 0.3, h * 0.45, 0));
      g.add(box(l * 0.62, h * 0.75, w, LOOK.halftrack, -l * 0.18, h * 0.5, 0));
      g.add(box(l * 0.55, h * 0.3, w * 1.02, LOOK.track, -l * 0.2, h * 0.15, 0));
      break;
    case 'truck':
      g.add(box(l * 0.3, h * 0.75, w * 0.95, LOOK.cab, l * 0.33, h * 0.45, 0));
      g.add(box(l * 0.62, h * 0.8, w, LOOK.canvas, -l * 0.17, h * 0.55, 0));
      break;
    case 'locomotive':
      g.add(box(l, 1.0, 2.6, LOOK.loco, 0, 0.9, 0));
      g.add(cyl(0.85, l * 0.62, LOOK.loco, l * 0.12, 2.3, 0));
      g.add(box(l * 0.22, 2.6, 2.9, LOOK.loco, -l * 0.36, 2.4, 0));
      g.add(cyl(0.3, 1.0, LOOK.loco, l * 0.36, 3.4, 0, 'y'));
      for (let k = 0; k < 4; k += 1) for (const s of [-1, 1]) g.add(cyl(0.72, 0.15, LOOK.wheel, -l * 0.15 + k * 1.6, 0.72, s * 1.3, 'z'));
      break;
    case 'tender':
      g.add(box(l, h * 0.75, w * 0.95, LOOK.loco, 0, h * 0.5, 0));
      break;
    case 'wagon':
      g.add(box(l, h * 0.78, w, LOOK.wagon, 0, h * 0.55, 0));
      g.add(box(l * 1.02, h * 0.06, w * 1.04, LOOK.roof, 0, h * 0.97, 0));
      break;
    case 'bridge': {
      // Three deck sections (the middle falls when it is destroyed), parapets and two piers.
      const deck = 1.0;
      const parts = [-1, 0, 1].map((k) => box(l / 3, deck, w, LOOK.stone, k * l / 3, 0.8, 0));
      for (const p of parts) g.add(p);
      g.userData.middle = parts[1];
      g.userData.ends = [parts[0], parts[2]];
      for (const s of [-1, 1]) g.add(box(l, 0.8, 0.4, LOOK.stone, 0, 1.7, s * (w / 2 - 0.2)));
      for (const k of [-1, 1]) g.add(box(2.5, 8, w * 0.9, LOOK.stone, k * l / 6, -3.6, 0));
      break;
    }
    case 'shed':
      g.add(box(l, h * 0.7, w, LOOK.brick, 0, h * 0.35, 0));
      g.add(box(l * 1.02, h * 0.3, w * 0.7, LOOK.roof, 0, h * 0.85, 0));
      break;
    case 'flak': {
      // A gun on a cross mount, barrels raised; four for the Flakvierling, a shield for the 2 cm.
      g.add(box(l * 0.6, 0.4, w, LOOK.track, 0, 0.2, 0));
      g.add(box(1.2, 1.0, 1.2, LOOK.cab, 0, 0.9, 0));
      const barrels = t.flakType === 'flakvierling' || t.flakType === 'm45' ? [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]] : [[0, 0]];
      const len = t.flakType === 'flak36' || t.flakType === 'bofors' ? 3.2 : 2.3;
      for (const [dy, dz] of barrels) {
        const b = cyl(0.06, len, LOOK.loco, len * 0.35, 1.6 + dy + len * 0.35, dz);
        b.rotation.z = Math.PI / 2 - 0.8; // raised about 45°
        g.add(b);
      }
      break;
    }
    case 'aircraft': {
      const plane = createAircraftPlaceholder(buildModel(AIRCRAFT[t.aircraftId]));
      if (plane.userData.gear) plane.userData.gear.visible = true;
      plane.position.y = 2.0; // standing on its wheels (roughly)
      g.add(plane);
      break;
    }
    default:
      g.add(box(l, h, w, LOOK.burnt, 0, h / 2, 0));
  }
  return g;
}

/** Meshes for a set of targets; update(dt) follows them and shows damage. puff(kind, pos, size): smoke and fire effects. */
export function createTargetMeshes(scene, targets, puff) {
  const items = targets.map((t) => {
    const group = build(t);
    scene.add(group);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(1, 2.5, 7), new THREE.MeshBasicMaterial({ color: LOOK.flame }));
    flame.visible = false;
    group.add(flame);
    return { t, group, flame, shown: 'intact', smoke: Math.random() * LOOK.smokeEvery };
  });
  const burnt = new THREE.Color(LOOK.burnt);
  return {
    update(dt) {
      for (const it of items) {
        const { t, group } = it;
        // Target axes: +x along its heading. Its heading turns clockwise from north (-z).
        group.position.set(t.pos.x, t.pos.y, t.pos.z);
        group.rotation.y = Math.PI / 2 - t.heading;
        if (t.state !== it.shown) {
          it.shown = t.state;
          if (t.state === 'destroyed') {
            group.traverse((o) => { if (o.material && o !== it.flame) o.material.color?.lerp(burnt, 0.75); });
            if (t.type === 'bridge') {
              group.userData.middle.visible = false;
              group.userData.ends.forEach((e, k) => { e.rotation.z = (k ? -1 : 1) * 0.25; e.position.y -= 1.5; });
            } else if (t.type !== 'aircraft') group.rotation.z = 0.04;
            if (t.type !== 'bridge') it.flame.visible = true;
            it.flame.position.set(0, t.size.h + 1, 0);
          }
        }
        if (t.state === 'intact') continue;
        if (it.flame.visible) it.flame.scale.setScalar(0.7 + 0.5 * Math.random());
        it.smoke -= dt;
        if (it.smoke <= 0) {
          it.smoke = LOOK.smokeEvery;
          puff('smoke', { x: t.pos.x, y: t.pos.y + t.size.h + 1, z: t.pos.z }, t.state === 'destroyed' ? 3 : 1.5);
        }
      }
    },
    dispose() {
      for (const it of items) {
        scene.remove(it.group);
        it.group.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); });
      }
    },
  };
}
