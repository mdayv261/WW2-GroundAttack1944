// Screen effects of the pilot's g (D15): greying narrows the view to a tunnel and darkens to a
// blackout; negative g washes the view red. Driven by the pilot's vision state (physics/pilot.js).
// In the cockpit view a simple gunsight and canopy frame are drawn over the scene.

export function createVisionEffects(container) {
  const tunnel = document.createElement('div');
  const red = document.createElement('div');
  const sight = document.createElement('div');
  for (const el of [tunnel, red, sight]) {
    el.style.cssText = 'position:fixed;inset:0;pointer-events:none;';
    container.appendChild(el);
  }
  red.style.background = 'rgb(150,0,0)';
  red.style.mixBlendMode = 'multiply';

  function setSight(side) {
    // Simplified reflector sights: German Revi (circle with a broken cross), Allied ring and bead.
    const ring = side === 'German'
      ? '<circle cx="50" cy="50" r="30" fill="none" stroke="#ffb347" stroke-width="1.2"/><path d="M50 14v28M50 58v28M14 50h28M58 50h28" stroke="#ffb347" stroke-width="1.2"/>'
      : '<circle cx="50" cy="50" r="32" fill="none" stroke="#ffb347" stroke-width="1.2"/><circle cx="50" cy="50" r="1.8" fill="#ffb347"/><path d="M8 50h20M72 50h20" stroke="#ffb347" stroke-width="1.2"/>';
    // Canopy frame: windscreen posts and the arch above.
    const frame = '<path d="M17 0L20 0L27 70L24 70Z M83 0L80 0L73 70L76 70Z" fill="#20241f" opacity="0.9"/>'
      + '<path d="M18 2Q50 9 82 2" stroke="#20241f" stroke-width="1.6" fill="none" opacity="0.9"/>';
    sight.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%">${frame}</svg>`
      + `<svg viewBox="0 0 100 100" style="position:absolute;left:50%;top:45%;width:min(26vw,26vh);height:min(26vw,26vh);transform:translate(-50%,-50%);opacity:0.85">${ring}</svg>`;
  }

  let sightSide = null;
  return {
    update(pilot, view, side) {
      const g = pilot?.grey ?? 0;
      const r = pilot?.red ?? 0;
      // Tunnel: the clear centre shrinks and the edge darkens as g builds; full blackout at 1.
      const clear = Math.max(0, 70 - 70 * g);
      tunnel.style.background = g <= 0 ? 'none'
        : `radial-gradient(circle at 50% 50%, rgba(0,0,0,${0.6 * g}) ${clear}%, rgba(0,0,0,${Math.min(1, 0.4 + g)}) ${clear + 30}%)`;
      if (g >= 0.98) tunnel.style.background = 'black';
      // While incapacitated the red wash is at full strength.
      red.style.opacity = String(pilot?.out === 'redout' ? 1 : 0.85 * r);
      if (view === 'cockpit') {
        if (sightSide !== side) { setSight(side); sightSide = side; }
        sight.style.display = 'block';
      } else sight.style.display = 'none';
    },
  };
}
