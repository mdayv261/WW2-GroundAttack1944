// Weapons on screen (Phase 5): tracers, rockets (drawn longer, with their motor flame while it burns
// and a white smoke trail for the whole flight, D57) and bombs in
// flight, the stores hanging under the aircraft, and the effects: dust or spray where rounds strike,
// flash and smoke where bombs and rockets go off. Reads src/weapons/projectiles.js; changes nothing.

import * as THREE from 'three';
import { unwrap } from '../aircraft/common.js';
import { BOMBS, ROCKETS } from '../weapons/weaponData.js';

/** Display choices (not weapon data). */
const LOOK = {
  maxTracers: 1500, tracerSeconds: 0.04, tracerColour: 0xffc060, tracerHead: 3.5, // px: the burning tracer seen at any range
  maxBodies: 200, bomb: 0x3f4434, rocket: 0x6a6f64, flame: 0xffa040,
  maxEffects: 3000,
  rocketLength: 1.5, // rockets drawn this much longer than their size (D57), so they show from the cockpit
  flameLength: 1.5, // × the rocket's drawn length, capped at flameMax
  flameMax: 3, // m
  trail: { size: 0.55, seconds: 0.8, colour: 0xf6f6f4, spacing: 1.2, opacity: 0.45, nearCamera: 20 }, // m: puffs closer than this are not drawn // m between puffs, so the trail looks continuous // white smoke puffs laid each frame behind a rocket
  dust: { size: 3, seconds: 0.8, colour: 0x8a7a5a }, spray: { size: 3, seconds: 0.8, colour: 0xe8eef2 },
  spark: { size: 0.9, seconds: 0.25, colour: 0xffd080 }, // a round striking a target
  flakPuff: { size: 2.5, seconds: 2.5, colour: 0x3c3c3c }, // a flak shell bursting as it self-destructs (Part C)
  glycol: { size: 0.8, seconds: 1.8, colour: 0xf0f2f2 }, // coolant streaming from a hit radiator
  oilsmoke: { size: 1.1, seconds: 2.5, colour: 0x202020 }, // oil smoke from a hit engine
  flash: { perKgCubeRoot: 2.5, seconds: 0.5, colour: 0xffb040 },
  smoke: { perKgCubeRoot: 4, seconds: 8, colour: 0x4a4640, rise: 3 },
};

const UP = new THREE.Vector3(0, 1, 0);

/** Tracers, rockets and bombs in flight, and the effects. */
export function createWeaponMeshes(scene) {
  // Tracers: one line segment per tracer round, from where it is back along its path.
  const tracerPos = new Float32Array(LOOK.maxTracers * 6);
  const tracerGeo = new THREE.BufferGeometry();
  tracerGeo.setAttribute('position', new THREE.BufferAttribute(tracerPos, 3).setUsage(THREE.DynamicDrawUsage));
  const tracers = new THREE.LineSegments(tracerGeo, new THREE.LineBasicMaterial({ color: LOOK.tracerColour }));
  tracers.frustumCulled = false;
  scene.add(tracers);
  // The bright head of each tracer: a few pixels wide at any distance.
  const headPos = new Float32Array(LOOK.maxTracers * 3);
  const headGeo = new THREE.BufferGeometry();
  headGeo.setAttribute('position', new THREE.BufferAttribute(headPos, 3).setUsage(THREE.DynamicDrawUsage));
  const heads = new THREE.Points(headGeo, new THREE.PointsMaterial({ color: LOOK.tracerColour, size: LOOK.tracerHead, sizeAttenuation: false }));
  heads.frustumCulled = false;
  scene.add(heads);

  // Rockets and bombs: unit shapes scaled to each weapon's size, laid along their flight.
  const body = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.5, 0.5, 1, 8).rotateZ(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0xffffff }), LOOK.maxBodies);
  const flames = new THREE.InstancedMesh(new THREE.ConeGeometry(0.5, 1, 6).rotateZ(Math.PI / 2), new THREE.MeshBasicMaterial({ color: LOOK.flame }), LOOK.maxBodies);
  for (const m of [body, flames]) { m.frustumCulled = false; m.count = 0; scene.add(m); }

  // Effects: spheres that grow and fade (shrinking colour towards the sky is enough at a distance).
  const effects = [];
  const fx = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 }), LOOK.maxEffects);
  fx.frustumCulled = false;
  fx.count = 0;
  scene.add(fx);
  // Rocket smoke trails: their own see-through puffs.
  const trailFx = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: LOOK.trail.opacity, depthWrite: false }), LOOK.maxEffects);
  trailFx.frustumCulled = false;
  trailFx.count = 0;
  scene.add(trailFx);
  const add = (kind, pos, size) => {
    if (effects.length >= LOOK.maxEffects) effects.shift();
    effects.push({ kind, pos: new THREE.Vector3(pos.x, pos.y, pos.z), size, age: 0 });
  };

  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  const p = new THREE.Vector3();
  const dir = new THREE.Vector3();
  const colour = new THREE.Color();

  return {
    /** One effect: 'smoke' (size m) for burning targets, and the others by kind. */
    puff(kind, pos, size) { add(kind, pos, size); },
    /** Effects for this frame's events (from stepProjectiles, gathered over the frame's steps). */
    addEvents(events) {
      for (const e of events) {
        if (e.type === 'impact' && e.kind === 'bullet') add(e.surface === 'water' ? 'spray' : 'dust', e.pos, 1);
        if (e.type === 'hit' && e.kind === 'bullet') add('spark', e.pos, 1);
        if (e.type === 'airburst') add('flakPuff', e.pos, 1);
        if (e.type === 'aircraftHit') add('spark', e.pos, 1);
        if (e.type === 'explosion') {
          const k = Math.cbrt(Math.max(1, e.filling));
          add('flash', e.pos, k * LOOK.flash.perKgCubeRoot);
          add('smoke', e.pos, k * LOOK.smoke.perKgCubeRoot);
        }
      }
    },
    /** camera: trail puffs right beside it are left out, so the pilot does not look through them. */
    update(world, dt, camera = null) {
      let t = 0;
      let b = 0;
      let f = 0;
      // In flight, then any bomb lying where it struck until its delayed fuze fires.
      for (const pr of [...world.list, ...world.fuzes.map((f) => f.p)]) {
        if (pr.kind === 'bullet' || pr.kind === 'shell') {
          if (!pr.tracer || t >= LOOK.maxTracers) continue;
          const k = t * 6;
          tracerPos[k] = pr.pos.x; tracerPos[k + 1] = pr.pos.y; tracerPos[k + 2] = pr.pos.z;
          tracerPos[k + 3] = pr.pos.x - pr.vel.x * LOOK.tracerSeconds;
          tracerPos[k + 4] = pr.pos.y - pr.vel.y * LOOK.tracerSeconds;
          tracerPos[k + 5] = pr.pos.z - pr.vel.z * LOOK.tracerSeconds;
          headPos[t * 3] = pr.pos.x; headPos[t * 3 + 1] = pr.pos.y; headPos[t * 3 + 2] = pr.pos.z;
          t += 1;
        } else if (b < LOOK.maxBodies) {
          const w = unwrap(pr.kind === 'bomb' ? BOMBS[pr.type] : ROCKETS[pr.type]);
          const len = (w.length ?? w.diameter * 7) * (pr.kind === 'rocket' ? LOOK.rocketLength : 1);
          dir.set(pr.vel.x, pr.done ? 0 : pr.vel.y, pr.vel.z).normalize();
          q.setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir);
          m.compose(p.set(pr.pos.x, pr.pos.y, pr.pos.z), q, s.set(len, w.diameter, w.diameter));
          body.setMatrixAt(b, m);
          body.setColorAt(b, colour.setHex(pr.kind === 'bomb' ? LOOK.bomb : LOOK.rocket));
          b += 1;
          if (pr.kind === 'rocket' && !pr.done) {
            const tail = p.clone().addScaledVector(dir, -len * 0.5);
            // White smoke for the whole flight: puffs every few metres from where the last one was laid.
            const last = pr.trailFrom ?? tail.clone();
            const gap = tail.distanceTo(last);
            const steps = Math.min(400, Math.floor(gap / LOOK.trail.spacing));
            for (let k = 1; k <= steps; k += 1) add('trail', last.clone().lerp(tail, k / steps), 1);
            pr.trailFrom = steps > 0 || !pr.trailFrom ? tail.clone() : last;
            if (pr.age < pr.round.thrust.burn) { // flame only while the motor burns (S37, S69)
              const fl = Math.min(LOOK.flameMax, len * LOOK.flameLength);
              p.copy(tail).addScaledVector(dir, -fl / 2);
              m.compose(p, q, s.set(fl, w.diameter * 0.9, w.diameter * 0.9));
              flames.setMatrixAt(f, m);
              f += 1;
            }
          }
        }
      }
      tracerGeo.setDrawRange(0, t * 2);
      tracerGeo.attributes.position.needsUpdate = true;
      headGeo.setDrawRange(0, t);
      headGeo.attributes.position.needsUpdate = true;
      body.count = b;
      flames.count = f;
      body.instanceMatrix.needsUpdate = true;
      if (body.instanceColor) body.instanceColor.needsUpdate = true;
      flames.instanceMatrix.needsUpdate = true;

      let n = 0;
      let tn = 0;
      for (const e of effects) e.age += dt;
      for (let k = effects.length - 1; k >= 0; k -= 1) if (effects[k].age > LOOK[effects[k].kind].seconds) effects.splice(k, 1);
      for (const e of effects) {
        const L = LOOK[e.kind];
        const life = e.age / L.seconds;
        if (life > 1) continue;
        const grow = e.kind === 'smoke' ? 0.4 + 0.6 * Math.sqrt(life) : e.kind === 'trail' ? 1 + 2 * life : 0.5 + life;
        const fixed = ['dust', 'spray', 'trail', 'spark', 'flakPuff', 'glycol', 'oilsmoke'].includes(e.kind);
        const size = (fixed ? L.size : e.size) * grow * (e.kind === 'flash' ? 1 - life * 0.5 : 1);
        p.copy(e.pos);
        if (e.kind === 'smoke') p.addScaledVector(UP, L.rise * e.age);
        m.compose(p, q.identity(), s.set(size, size, size));
        if (e.kind === 'trail') {
          if (camera && p.distanceTo(camera.position) < L.nearCamera) continue;
          trailFx.setMatrixAt(tn, m);
          trailFx.setColorAt(tn, colour.setHex(L.colour));
          tn += 1;
          continue;
        }
        fx.setMatrixAt(n, m);
        // Fade towards a pale haze colour as the effect dies.
        fx.setColorAt(n, colour.setHex(L.colour).lerp(new THREE.Color(0xc8d0d8), life * 0.8));
        n += 1;
      }
      fx.count = n;
      fx.instanceMatrix.needsUpdate = true;
      if (fx.instanceColor) fx.instanceColor.needsUpdate = true;
      trailFx.count = tn;
      trailFx.instanceMatrix.needsUpdate = true;
      if (trailFx.instanceColor) trailFx.instanceColor.needsUpdate = true;
    },
  };
}

/** The stores under an aircraft (body axes), to add to its mesh; refresh() hides those gone. */
export function createStoreMeshes(arm) {
  const group = new THREE.Group();
  const items = arm.stations.map((st) => {
    const w = unwrap(st.store === 'bomb' ? BOMBS[st.type] : ROCKETS[st.type]);
    const len = w.length ?? w.diameter * 7;
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(w.diameter / 2, w.diameter / 2, len, 8).rotateZ(Math.PI / 2),
      new THREE.MeshLambertMaterial({ color: st.store === 'bomb' ? LOOK.bomb : LOOK.rocket }));
    mesh.position.set(st.pos.x, st.pos.y, st.pos.z);
    group.add(mesh);
    return { st, mesh };
  });
  return {
    group,
    refresh() { for (const { st, mesh } of items) mesh.visible = !st.gone; },
  };
}
