// The target marker (D60, a sighting aid, not historical): the chosen target's name and distance
// with a downward arrowhead pointing at it; when it is off screen, an arrow at the screen edge
// pointing the way to turn. Drawn over every view.

import * as THREE from 'three';

/** Display choices. */
const LOOK = { colour: '#ffd23a', done: '#ff7a5a', edge: 44, bottom: 140, above: 4, mile: 1609.344 }; // bottom: clear of the instruments

export function createTargetMarker(parent) {
  const label = document.createElement('div');
  const arrow = document.createElement('div');
  for (const el of [label, arrow]) {
    Object.assign(el.style, { position: 'fixed', left: '0', top: '0', pointerEvents: 'none', zIndex: 6, display: 'none' });
    parent.appendChild(el);
  }
  Object.assign(label.style, { font: 'bold 14px system-ui, sans-serif', whiteSpace: 'nowrap', textShadow: '0 0 3px #000, 1px 1px 2px #000', transform: 'translate(-50%, -100%)' });
  // A downward triangle; rotated to point at an off-screen target.
  Object.assign(arrow.style, { width: '0', height: '0', borderLeft: '9px solid transparent', borderRight: '9px solid transparent', borderTop: '14px solid', transformOrigin: '50% 0' });
  const p = new THREE.Vector3();
  const hide = () => { label.style.display = 'none'; arrow.style.display = 'none'; };
  return {
    /** pick: { target, destroyed } or null; from: the aircraft's position; units: 'mi' or 'km'. */
    update(camera, pick, from, units) {
      if (!pick) return hide();
      const t = pick.target;
      const d = Math.hypot(t.pos.x - from.x, t.pos.z - from.z);
      const dist = units === 'mi' ? `${(d / LOOK.mile).toFixed(1)} mi` : `${(d / 1000).toFixed(1)} km`;
      const name = `${t.name[0].toUpperCase()}${t.name.slice(1)}`;
      label.textContent = pick.destroyed ? `${name} destroyed` : `${name} · ${dist}`;
      const colour = pick.destroyed ? LOOK.done : LOOK.colour;
      label.style.color = colour;
      arrow.style.borderTopColor = colour;
      const w = window.innerWidth;
      const h = window.innerHeight;
      p.set(t.pos.x, t.pos.y + t.size.h + LOOK.above, t.pos.z).project(camera);
      const behind = p.z > 1;
      let sx = ((p.x + 1) * w) / 2;
      let sy = ((1 - p.y) * h) / 2;
      const onScreen = !behind && sx > LOOK.edge && sx < w - LOOK.edge && sy > LOOK.edge && sy < h - LOOK.bottom;
      label.style.display = '';
      arrow.style.display = '';
      if (onScreen) {
        // Arrowhead tip just above the target, the label above the arrowhead.
        arrow.style.transform = 'translate(-50%, -100%)';
        arrow.style.left = `${sx}px`;
        arrow.style.top = `${sy}px`;
        label.style.left = `${sx}px`;
        label.style.top = `${sy - 18}px`;
        return undefined;
      }
      // Off screen: an arrow on the edge, pointing the way to the target.
      let dx = sx - w / 2;
      let dy = sy - h / 2;
      if (behind) { dx = -dx; dy = -dy; }
      if (Math.abs(dx) < 1e-6 && Math.abs(dy) < 1e-6) dy = 1;
      const k = Math.min((w / 2 - LOOK.edge) / Math.abs(dx || 1e-6), (h / 2 - (dy > 0 ? LOOK.bottom : LOOK.edge)) / Math.abs(dy || 1e-6));
      sx = w / 2 + dx * k;
      sy = h / 2 + dy * k;
      const angle = Math.atan2(dy, dx) - Math.PI / 2; // the triangle points down (+y) when unrotated
      arrow.style.left = `${sx}px`;
      arrow.style.top = `${sy}px`;
      arrow.style.transform = `translate(-50%, 0) rotate(${angle}rad)`;
      label.style.left = `${sx - Math.sign(dx) * 20}px`;
      label.style.top = `${sy - Math.sign(dy) * 22 + (dy < 0 ? 30 : 0)}px`;
      return undefined;
    },
  };
}
