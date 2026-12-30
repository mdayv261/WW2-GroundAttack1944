// The reflector gunsight (Phase 5), drawn over the cockpit view: a ring and centre dot on the sight
// line (the aircraft's datum through the pilot's eye), at the ring size of the aircraft's sight
// (src/weapons/weaponData.js SIGHTS). It sits on the sight line however the head turns, so it slides
// out of view when the pilot looks away. Fixed sights only: the gyro sights came later (S73).

import * as THREE from 'three';
import { unwrap } from '../aircraft/common.js';
import { SIGHTS } from '../weapons/weaponData.js';

/** Display choices: reticle colours by sight. */
const LOOK = {
  colour: { 'Revi 16B': 'rgba(255, 150, 60, 0.9)', 'GM.2': 'rgba(255, 190, 80, 0.9)', 'N-3B': 'rgba(255, 120, 60, 0.9)' },
  line: 1.6, dot: 2, ahead: 1000, // m: a point on the sight line, far ahead
};

export function createGunsight(parent) {
  const canvas = document.createElement('canvas');
  Object.assign(canvas.style, { position: 'fixed', inset: '0', width: '100%', height: '100%', pointerEvents: 'none', zIndex: 5 });
  parent.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  const centre = new THREE.Vector3();
  const edge = new THREE.Vector3();
  const along = new THREE.Vector3();
  const side = new THREE.Vector3();
  return {
    /** eye: world position of the pilot's eye; q: the aircraft's orientation (THREE.Quaternion). */
    update(camera, show, eye, q, sight) {
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      ctx.clearRect(0, 0, w, h);
      if (!show || !sight) return;
      const ring = unwrap(SIGHTS[sight] ?? SIGHTS['Revi 16B']).ring;
      along.set(1, 0, 0).applyQuaternion(q);
      side.set(0, 1, 0).applyQuaternion(q);
      centre.copy(eye).addScaledVector(along, LOOK.ahead);
      edge.copy(centre).addScaledVector(side, Math.tan(ring) * LOOK.ahead);
      centre.project(camera);
      edge.project(camera);
      if (centre.z > 1 || centre.z < -1) return; // behind the camera
      const x = (centre.x + 1) * w / 2;
      const y = (1 - centre.y) * h / 2;
      const r = Math.hypot((edge.x - centre.x) * w / 2, (edge.y - centre.y) * h / 2);
      ctx.strokeStyle = LOOK.colour[sight] ?? LOOK.colour['N-3B'];
      ctx.fillStyle = ctx.strokeStyle;
      ctx.lineWidth = LOOK.line;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y, LOOK.dot, 0, 2 * Math.PI);
      ctx.fill();
      // Short cross bars inside the ring (Revi style), clear of the centre.
      ctx.beginPath();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        ctx.moveTo(x + dx * r * 0.3, y + dy * r * 0.3);
        ctx.lineTo(x + dx * r * 0.75, y + dy * r * 0.75);
      }
      ctx.stroke();
    },
  };
}
