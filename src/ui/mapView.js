// The 2D map (key M, or a joystick button; the Phase 7 briefing reuses it): the whole area from
// public/map/overview.json, drawn on a canvas. Drag to pan, mouse wheel to zoom, C to centre on the
// aircraft. A 10 km grid with letters (west to east) and numbers (north to south) matches the tiles.
// Reads the flight state; never changes it.

import { areaBounds, tileCount, TILE_SIZE } from '../world/geo.js';
import { AIRFIELDS } from '../world/airfieldFlats.js';

/** Display choices. */
const LOOK = {
  land: '#e8e2cc', sea: '#a9c6d8', water: '#7fa7c4', forest: '#b9cf9a', river: '#5b8bb0', rail: '#3b3532',
  road: '#c0703a', coast: '#5b8bb0', grid: 'rgba(80,80,80,0.25)', text: '#2a2620', german: '#9a1c1c', allied: '#1f3f8f',
  aircraft: '#d01818', target: '#e0201a', targetDone: '#7a7a7a', minZoom: 0.0006, maxZoom: 0.05, // pixels per metre
};

/** Grid reference of a tile column and row: letters A..Z, AA.. for columns, numbers from 1. */
export function gridLabel(i, j) {
  const letters = i < 26 ? String.fromCharCode(65 + i) : String.fromCharCode(64 + Math.floor(i / 26)) + String.fromCharCode(65 + (i % 26));
  return `${letters}${j + 1}`;
}

/** Map transform: game metres to canvas pixels and back. */
export function mapTransform(view, width, height) {
  return {
    toScreen: (x, z) => [width / 2 + (x - view.x) * view.zoom, height / 2 + (z - view.z) * view.zoom],
    toGame: (sx, sy) => [view.x + (sx - width / 2) / view.zoom, view.z + (sy - height / 2) / view.zoom],
  };
}

export function createMapView(container, baseUrl) {
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;display:none;z-index:20;cursor:grab;background:' + LOOK.sea;
  container.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  const view = { x: 0, z: 0, zoom: 0.005 };
  let data = null;
  let visible = false;
  let aircraft = null;
  let targetGroups = []; // ground targets (Phase 5 part B): [{ label, targets }]
  let drag = null;
  fetch(`${baseUrl}overview.json`).then((r) => r.json()).then((d) => { data = d; }).catch(() => {});

  canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; canvas.style.cursor = 'grabbing'; });
  window.addEventListener('pointerup', () => { drag = null; canvas.style.cursor = 'grab'; });
  window.addEventListener('pointermove', (e) => {
    if (!drag) return;
    view.x -= (e.clientX - drag.x) / view.zoom;
    view.z -= (e.clientY - drag.y) / view.zoom;
    drag = { x: e.clientX, y: e.clientY };
  });
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const t = mapTransform(view, canvas.clientWidth, canvas.clientHeight);
    const [gx, gz] = t.toGame(e.offsetX, e.offsetY);
    view.zoom = Math.min(LOOK.maxZoom, Math.max(LOOK.minZoom, view.zoom * (e.deltaY < 0 ? 1.25 : 0.8)));
    const after = mapTransform(view, canvas.clientWidth, canvas.clientHeight).toGame(e.offsetX, e.offsetY);
    view.x += gx - after[0];
    view.z += gz - after[1];
  }, { passive: false });
  window.addEventListener('keydown', (e) => {
    if (visible && e.code === 'KeyC' && aircraft) { view.x = aircraft.x; view.z = aircraft.z; e.stopPropagation(); }
  }, true);

  function poly(t, flatPts, unit, close) {
    ctx.beginPath();
    for (let k = 0; k < flatPts.length; k += 2) {
      const [sx, sy] = t.toScreen(flatPts[k] * unit, flatPts[k + 1] * unit);
      if (k === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
    }
    if (close) ctx.closePath();
  }

  function draw() {
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (canvas.width !== Math.round(w * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const t = mapTransform(view, w, h);
    const b = areaBounds();
    ctx.fillStyle = LOOK.sea;
    ctx.fillRect(0, 0, w, h);
    const [ax, ay] = t.toScreen(b.minX, b.minZ);
    const [bx, by] = t.toScreen(b.maxX, b.maxZ);
    ctx.fillStyle = LOOK.land;
    ctx.fillRect(ax, ay, bx - ax, by - ay);
    if (!data) { ctx.fillStyle = LOOK.text; ctx.fillText('Loading map…', 20, 30); return; }
    ctx.fillStyle = LOOK.forest;
    for (const f of data.forest) { poly(t, f, 10, true); ctx.fill(); }
    ctx.fillStyle = LOOK.water;
    for (const f of data.water) { poly(t, f, 10, true); ctx.fill(); }
    const stroke = (list, colour, width) => {
      ctx.strokeStyle = colour; ctx.lineWidth = width;
      for (const f of list) { poly(t, f.p, 10, false); ctx.stroke(); }
    };
    stroke(data.coast, LOOK.coast, 1.5);
    stroke(data.river, LOOK.river, view.zoom > 0.003 ? 2 : 1.2);
    stroke(data.road, LOOK.road, 1.2);
    ctx.setLineDash([6, 3]); stroke(data.rail, LOOK.rail, 1.6); ctx.setLineDash([]);

    // Grid: 10 km squares, matching the streamed tiles.
    const { cols, rows } = tileCount();
    ctx.strokeStyle = LOOK.grid; ctx.lineWidth = 1;
    ctx.fillStyle = 'rgba(60,60,60,0.6)'; ctx.font = '11px system-ui, sans-serif';
    for (let i = 0; i <= cols; i += 1) { const [x] = t.toScreen(b.minX + i * TILE_SIZE, 0); ctx.beginPath(); ctx.moveTo(x, ay); ctx.lineTo(x, by); ctx.stroke(); }
    for (let j = 0; j <= rows; j += 1) { const [, y] = t.toScreen(0, b.minZ + j * TILE_SIZE); ctx.beginPath(); ctx.moveTo(ax, y); ctx.lineTo(bx, y); ctx.stroke(); }
    if (view.zoom > 0.002) {
      for (let j = 0; j < rows; j += 1) for (let i = 0; i < cols; i += 1) {
        const [x, y] = t.toScreen(b.minX + i * TILE_SIZE, b.minZ + j * TILE_SIZE);
        if (x > -40 && x < w && y > -20 && y < h) ctx.fillText(gridLabel(i, j), x + 3, y + 12);
      }
    }

    // Towns: cities first, then towns when zoomed in; a name that would overlap one already drawn is
    // left out (the Paris suburbs would otherwise bury each other).
    ctx.fillStyle = LOOK.text;
    const taken = [];
    const free = (r) => !taken.some((o) => r.x < o.x + o.w && o.x < r.x + r.w && r.y < o.y + o.h && o.y < r.y + r.h);
    for (const kind of ['city', 'town']) {
      if (kind === 'town' && view.zoom < 0.0025) continue;
      const big = kind === 'city';
      ctx.font = `${big ? 'bold 13px' : '11px'} system-ui, sans-serif`;
      for (const p of data.places) {
        if (p.k !== kind) continue;
        const [x, y] = t.toScreen(p.x * 10, p.z * 10);
        if (x < -50 || x > w + 50 || y < -20 || y > h + 20) continue;
        const box = { x: x - 4, y: y - 10, w: ctx.measureText(p.n).width + 12, h: 16 };
        if (!free(box)) continue;
        taken.push(box);
        ctx.beginPath(); ctx.arc(x, y, big ? 4 : 2.5, 0, 2 * Math.PI); ctx.fill();
        ctx.fillText(p.n, x + 6, y + 4);
      }
    }
    // Airfields: a runway bar in the side's colour.
    for (const g of AIRFIELDS) {
      const [x, y] = t.toScreen(g.x, g.z);
      const half = Math.max(5, (g.length / 2) * view.zoom);
      ctx.strokeStyle = g.side === 'German' ? LOOK.german : LOOK.allied; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(x - g.dir.x * half, y - g.dir.z * half); ctx.lineTo(x + g.dir.x * half, y + g.dir.z * half); ctx.stroke();
      ctx.fillStyle = ctx.strokeStyle; ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.fillText(g.name, x + 8, y - 6);
    }
    // Ground targets: a red diamond for each group still standing (grey once all destroyed).
    for (const grp of targetGroups) {
      const live = grp.targets.filter((tg) => tg.state !== 'destroyed');
      const list = live.length ? live : grp.targets;
      const cx = list.reduce((a, tg) => a + tg.pos.x, 0) / list.length;
      const cz = list.reduce((a, tg) => a + tg.pos.z, 0) / list.length;
      const [x, y] = t.toScreen(cx, cz);
      ctx.fillStyle = live.length ? LOOK.target : LOOK.targetDone;
      ctx.beginPath(); ctx.moveTo(x, y - 7); ctx.lineTo(x + 7, y); ctx.lineTo(x, y + 7); ctx.lineTo(x - 7, y); ctx.closePath(); ctx.fill();
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.fillText(`${grp.label}${live.length ? '' : ' (destroyed)'}`, x + 10, y + 4);
    }
    // The aircraft: an arrow along its heading.
    if (aircraft) {
      const [x, y] = t.toScreen(aircraft.x, aircraft.z);
      ctx.save(); ctx.translate(x, y); ctx.rotate(aircraft.heading);
      ctx.fillStyle = LOOK.aircraft;
      ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(7, 9); ctx.lineTo(0, 4); ctx.lineTo(-7, 9); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    // Scale bar and help.
    const kmPx = 10000 * view.zoom;
    ctx.fillStyle = LOOK.text; ctx.fillRect(20, h - 30, kmPx, 4);
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText('10 km', 20, h - 36);
    ctx.fillText('M close · drag to move · wheel to zoom · C centre on aircraft · North is up', 20, 24);
  }

  return {
    get visible() { return visible; },
    /** The towns of overview.json once loaded (for the place names in the 3D view, D56). */
    get places() { return data?.places ?? null; },
    /** The target range's groups, to mark on the map. */
    setTargets(groups) { targetGroups = groups ?? []; },
    toggle(centreOn) {
      visible = !visible;
      canvas.style.display = visible ? 'block' : 'none';
      if (visible && centreOn) { view.x = centreOn.x; view.z = centreOn.z; }
    },
    /** Call each frame: { x, z, heading (rad, clockwise from north) }. */
    update(ac) {
      aircraft = ac;
      if (visible) draw();
    },
  };
}
