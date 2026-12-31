// Views: cockpit (pilot's eye, looks around with the hat), chase (behind the aircraft), free look
// (orbits the aircraft: hat or mouse drag) and weapon (follows the last bomb or rocket released down
// to the ground; Phase 5) and target (from behind the aircraft towards the chosen ground target;
// Tab picks the next; Phase 5 part B). Button 10 or V changes view.

import * as THREE from 'three';
import { createChaseCamera } from './chaseCamera.js';
import { EYE } from '../weapons/armament.js';

export const VIEWS = ['cockpit', 'chase', 'free', 'weapon', 'target'];

/** Display choices for the views (not physical data). */
const LOOK = {
  eyeAboveCg: EYE.aboveCg, // m, pilot's eye above the centre of gravity (also the gunsight's eye)
  eyeBehindCg: EYE.behindCgFraction, // fraction of fuselage length the eye sits behind the centre of gravity
  weaponBack: 30, weaponUp: 8, // m behind and above a falling bomb or rocket
  impactBack: 180, impactUp: 70, // m back from where it struck, to watch it go off
  targetBack: 30, targetUp: 6, // m behind and above the aircraft, looking at the target
  hatYaw: Math.PI / 2, // hat left / right: look 90° to the side
  hatBack: (160 * Math.PI) / 180, // hat down: look back over the shoulder
  hatUp: (40 * Math.PI) / 180, // hat up: look up
  lookRate: 4, // how quickly the head turns towards the hat direction (per second)
  freeDistance: 28, // m, free-look orbit radius
  freeDragRate: 0.006, // radians per pixel of mouse drag
  freeHatRate: 1.5, // radians per second with the hat held
};

// The eight hat directions (0 = up, clockwise) as head yaw (left +) and pitch (up +).
function hatLook(dir) {
  if (dir === null || dir === undefined) return { yaw: 0, pitch: 0 };
  const yaw = [0, -LOOK.hatYaw / 2, -LOOK.hatYaw, -LOOK.hatBack, LOOK.hatBack, LOOK.hatBack, LOOK.hatYaw, LOOK.hatYaw / 2][dir];
  const pitch = [LOOK.hatUp, LOOK.hatUp / 2, 0, 0, 0, 0, 0, LOOK.hatUp / 2][dir];
  return { yaw: dir === 4 ? LOOK.hatBack : yaw, pitch };
}

export function createCameraRig(camera, domElement) {
  const chase = createChaseCamera(camera);
  let view = 'chase';
  const head = { yaw: 0, pitch: 0 };
  const orbit = { yaw: Math.PI, pitch: 0.25 };
  // Camera looks along its -Z; the body's forward is +X: turn -90° about the up axis.
  const base = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2);
  const tmpQ = new THREE.Quaternion();
  const tmpV = new THREE.Vector3();

  let dragging = null;
  domElement.addEventListener('pointerdown', (e) => { if (view === 'free') dragging = { x: e.clientX, y: e.clientY }; });
  window.addEventListener('pointerup', () => { dragging = null; });
  window.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    orbit.yaw -= (e.clientX - dragging.x) * LOOK.freeDragRate;
    orbit.pitch = Math.max(-1.2, Math.min(1.4, orbit.pitch + (e.clientY - dragging.y) * LOOK.freeDragRate));
    dragging = { x: e.clientX, y: e.clientY };
  });

  return {
    get view() { return view; },
    next() {
      view = VIEWS[(VIEWS.indexOf(view) + 1) % VIEWS.length];
      chase.reset();
      return view;
    },
    set(name) { if (VIEWS.includes(name)) view = name; },
    /** A new flight: the chase camera jumps straight to its place behind the aircraft. */
    reset() { chase.reset(); },
    /**
     * aircraft: the Object3D at the aircraft's position and orientation; model: for its length;
     * weapon: { pos, vel } of the bomb or rocket to follow in the weapon view (else it acts as chase).
     */
    update(aircraft, model, hat, dt, weapon = null, target = null) {
      if (view === 'target' && target) {
        const v = tmpV.set(aircraft.position.x - target.x, 0, aircraft.position.z - target.z);
        if (v.lengthSq() < 1) v.set(0, 0, 1);
        v.normalize().multiplyScalar(LOOK.targetBack);
        camera.position.set(aircraft.position.x + v.x, aircraft.position.y + LOOK.targetUp, aircraft.position.z + v.z);
        camera.up.set(0, 1, 0);
        camera.lookAt(target.x, target.y, target.z);
        return undefined;
      }
      if (view === 'weapon' && weapon) {
        const v = tmpV.set(weapon.vel.x, 0, weapon.vel.z);
        if (v.lengthSq() < 1) v.set(1, 0, 0);
        v.normalize().multiplyScalar(-(weapon.landed ? LOOK.impactBack : LOOK.weaponBack));
        camera.position.set(weapon.pos.x + v.x, weapon.pos.y + (weapon.landed ? LOOK.impactUp : LOOK.weaponUp), weapon.pos.z + v.z);
        camera.up.set(0, 1, 0);
        camera.lookAt(weapon.pos.x, weapon.pos.y, weapon.pos.z);
        return undefined;
      }
      if (view === 'chase' || view === 'weapon' || view === 'target') return chase.update(aircraft, dt);
      if (view === 'cockpit') {
        const want = hatLook(hat);
        const k = Math.min(1, LOOK.lookRate * dt);
        head.yaw += (want.yaw - head.yaw) * k;
        head.pitch += (want.pitch - head.pitch) * k;
        tmpV.set(-LOOK.eyeBehindCg * model.length, LOOK.eyeAboveCg, 0).applyQuaternion(aircraft.quaternion);
        camera.position.copy(aircraft.position).add(tmpV);
        tmpQ.setFromEuler(new THREE.Euler(0, head.yaw, head.pitch, 'YZX'));
        camera.quaternion.copy(aircraft.quaternion).multiply(tmpQ).multiply(base);
        return undefined;
      }
      // Free look: orbit in world axes; the hat turns the orbit too.
      if (hat !== null && hat !== undefined) {
        const h = hatLook(hat);
        orbit.yaw += Math.sign(h.yaw) * LOOK.freeHatRate * dt;
        orbit.pitch = Math.max(-1.2, Math.min(1.4, orbit.pitch + Math.sign(h.pitch) * LOOK.freeHatRate * dt));
      }
      tmpV.set(Math.cos(orbit.pitch) * Math.cos(orbit.yaw), Math.sin(orbit.pitch), Math.cos(orbit.pitch) * Math.sin(orbit.yaw))
        .multiplyScalar(LOOK.freeDistance);
      camera.position.copy(aircraft.position).add(tmpV);
      camera.up.set(0, 1, 0);
      camera.lookAt(aircraft.position);
      return undefined;
    },
  };
}
