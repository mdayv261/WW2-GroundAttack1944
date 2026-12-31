// Place names over the 3D view (D56): towns white with a dark outline (cities larger), airfields
// in their side's colour with a small aircraft mark. A fixed size on screen, placed above the
// ground at each place; hidden behind the camera. Reads src/world/placeNames.js.

import * as THREE from 'three';

/** Display choices. */
const LOOK = {
  lift: { city: 150, town: 100, airfield: 60 }, // m above the ground
  font: { city: 'bold 15px', town: '13px', airfield: 'bold 13px' },
  colour: { city: '#ffffff', town: '#f2f2f2', German: '#ffe27a', Allied: '#9fd4ff' },
  max: 60, // most names drawn at once (nearest first)
};

export function createPlaceLabels(parent) {
  const layer = document.createElement('div');
  Object.assign(layer.style, { position: 'fixed', inset: '0', pointerEvents: 'none', zIndex: 4, overflow: 'hidden' });
  parent.appendChild(layer);
  const pool = [];
  const p = new THREE.Vector3();
  let shown = true;
  const label = (k) => {
    while (pool.length <= k) {
      const el = document.createElement('div');
      Object.assign(el.style, { position: 'absolute', left: '0', top: '0', whiteSpace: 'nowrap', fontFamily: 'system-ui, sans-serif',
        textShadow: '0 0 3px #000, 0 0 2px #000, 1px 1px 2px #000', transform: 'translate(-50%, -100%)' });
      layer.appendChild(el);
      pool.push(el);
    }
    return pool[k];
  };
  return {
    get shown() { return shown; },
    toggle() { shown = !shown; layer.style.display = shown ? '' : 'none'; return shown; },
    /** names: from namesInRange; heightOf(x, z): the ground height. */
    update(camera, names, heightOf) {
      let n = 0;
      if (shown) {
        const w = window.innerWidth;
        const h = window.innerHeight;
        for (const item of names.slice(0, LOOK.max)) {
          p.set(item.x, heightOf(item.x, item.z) + LOOK.lift[item.kind], item.z).project(camera);
          if (p.z > 1 || p.z < -1 || Math.abs(p.x) > 1.1 || Math.abs(p.y) > 1.1) continue;
          const el = label(n);
          const text = item.kind === 'airfield' ? `${item.name} ✈` : item.name;
          if (el.textContent !== text) el.textContent = text;
          el.style.font = `${LOOK.font[item.kind]} system-ui, sans-serif`;
          el.style.color = item.kind === 'airfield' ? LOOK.colour[item.side] : LOOK.colour[item.kind];
          el.style.opacity = String(item.opacity);
          el.style.left = `${((p.x + 1) * w) / 2}px`;
          el.style.top = `${((1 - p.y) * h) / 2}px`;
          el.style.display = '';
          n += 1;
        }
      }
      for (let k = n; k < pool.length; k += 1) pool[k].style.display = 'none';
    },
  };
}
