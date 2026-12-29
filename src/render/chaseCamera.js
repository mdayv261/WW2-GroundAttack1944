// Phase 1 chase camera: follows behind and a little above the aircraft, smoothing its movement
// so the aircraft's own motion stays visible. Phase 2 adds cockpit, free look and other views.

import * as THREE from 'three';

const BACK = 22; // metres behind
const UP = 6; // metres above
const FOLLOW = 4; // how quickly the camera catches up (per second)

export function createChaseCamera(camera) {
  const wanted = new THREE.Vector3();
  const look = new THREE.Vector3();
  let first = true;

  /** aircraft: THREE.Object3D placed at the aircraft's position and orientation. */
  function update(aircraft, dt) {
    const back = new THREE.Vector3(-BACK, UP, 0).applyQuaternion(aircraft.quaternion);
    // Keep the camera upright-ish: blend the aircraft's up with world up.
    back.y = Math.abs(back.y) + UP * 0.5;
    wanted.copy(aircraft.position).add(back);
    if (first) {
      camera.position.copy(wanted);
      first = false;
    } else camera.position.lerp(wanted, Math.min(1, FOLLOW * dt));
    look.copy(aircraft.position);
    camera.up.set(0, 1, 0);
    camera.lookAt(look);
  }
  return { update, reset: () => { first = true; } };
}
