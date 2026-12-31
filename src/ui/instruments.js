// Instrument panel: a row of round gauges along the bottom of the screen, in the aircraft's
// nation's units (D19). Reads the flight state; never changes it. Period cockpits come later.

import { UNIT } from '../core/units.js';
import { equivalentAirspeed } from '../physics/atmosphere.js';
import { manifoldPressure } from '../physics/engine.js';
import { engineControls } from '../physics/powerplant.js';
import { atmosphere } from '../physics/atmosphere.js';
import { rotate, vec } from '../core/math3.js';
import {
  needleAngle, altimeterAngles, drawFace, drawScale, drawNeedle, drawReadout, drawHorizon, drawTurnSlip, drawCompass,
  drawRedArc, NEEDLE_RIGHT,
} from './gauges.js';

const DEG = 180 / Math.PI;
const SWEEP = (300 * Math.PI) / 180; // usual dial sweep
const START = (-150 * Math.PI) / 180;

/** Display units and dial ranges for each nation (D19). */
export const PANEL_UNITS = {
  US: { speed: [UNIT.MPH, 'MPH', 500, 50], height: [UNIT.FT, 'FEET', 1000], climb: [UNIT.FPM, 'FT/MIN', 4000], boost: 'inHg' },
  GB: { speed: [UNIT.MPH, 'MPH', 500, 50], height: [UNIT.FT, 'FEET', 1000], climb: [UNIT.FPM, 'FT/MIN', 4000], boost: 'lb' },
  DE: { speed: [UNIT.KMH, 'KM/H', 900, 100], height: [1, 'M', 1000], climb: [1, 'M/S', 30], boost: 'ata' },
};

/** Boost dial for each unit: [min, max, label step, convert from Pa absolute]. */
export const BOOST_DIALS = {
  inHg: { min: 10, max: 80, step: 10, title: 'IN HG', from: (pa) => pa / UNIT.INHG },
  lb: { min: -8, max: 16, step: 4, title: 'BOOST LB', from: (pa) => (pa - 101325) / UNIT.PSI },
  ata: { min: 0.6, max: 2.0, step: 0.2, title: 'ATA', from: (pa) => pa / UNIT.ATA },
};

/** Attitude and heading from the orientation quaternion (degrees). */
export function attitude(q) {
  const f = rotate(q, vec(1, 0, 0));
  const right = rotate(q, vec(0, 0, 1));
  const up = rotate(q, vec(0, 1, 0));
  return {
    pitch: Math.asin(Math.max(-1, Math.min(1, f.y))),
    bank: Math.atan2(-right.y, up.y), // full ±180°, so inverted flight reads correctly
    heading: (Math.atan2(f.x, -f.z) * DEG + 360) % 360,
  };
}

const labels = (min, max, step, scale = 1, digits = 0) => {
  const out = [];
  for (let v = min; v <= max + 1e-9; v += step) out.push([v, (v / scale).toFixed(digits)]);
  return out;
};

export function createInstruments(canvas) {
  const ctx = canvas.getContext('2d');
  let visible = true;
  // The g meter has its own small canvas on top of the blackout and redout (D64), so the pilot can
  // always read his g; it sits exactly over the ninth gauge's place.
  const gCanvas = document.createElement('canvas');
  Object.assign(gCanvas.style, { position: 'fixed', pointerEvents: 'none', zIndex: 20 });
  document.body.appendChild(gCanvas);
  const gctx = gCanvas.getContext('2d');

  function layout() {
    const dpr = window.devicePixelRatio || 1;
    const w = Math.min(window.innerWidth, 1180);
    const h = Math.round(w / 9);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { w, h };
  }
  let size = layout();
  window.addEventListener('resize', () => { size = layout(); });

  function update(model, state, controls) {
    if (!visible || !state?.out?.air) return;
    const { w, h } = size;
    ctx.clearRect(0, 0, w, h);
    const r = h * 0.44;
    const xs = Array.from({ length: 9 }, (_, i) => (w / 9) * (i + 0.5));
    const cy = h / 2;
    const u = PANEL_UNITS[model.nation] ?? PANEL_UNITS.US;
    const o = state.out;
    const att = attitude(state.q);

    // 1 Airspeed (indicated).
    const [sk, su, smax, sstep] = u.speed;
    const ias = equivalentAirspeed(o.speed, state.pos.y) / sk;
    drawFace(ctx, xs[0], cy, r, 'AIRSPEED', su);
    drawScale(ctx, xs[0], cy, r, { min: 0, max: smax, start: START, sweep: SWEEP, labels: labels(0, smax, sstep * 2), minor: sstep });
    drawNeedle(ctx, xs[0], cy, r, needleAngle(ias, 0, smax, START, SWEEP));

    // 2 Horizon. 3 Altimeter.
    drawHorizon(ctx, xs[1], cy, r, att.pitch, att.bank);
    const [hk, hu, perRev] = u.height;
    const alt = altimeterAngles(state.pos.y / hk, perRev);
    drawFace(ctx, xs[2], cy, r, 'ALT', hu);
    drawScale(ctx, xs[2], cy, r, { min: 0, max: 10, start: 0, sweep: 2 * Math.PI, labels: labels(0, 9, 1), minor: 0.5 });
    drawNeedle(ctx, xs[2], cy, r, alt.short, 0.5, 0.09);
    drawNeedle(ctx, xs[2], cy, r, alt.long, 0.82);
    drawReadout(ctx, xs[2], cy, r, Math.round(state.pos.y / hk).toLocaleString());

    // 4 Climb (VSI): zero at 9 o'clock.
    const [ck, cu, cmax] = u.climb;
    drawFace(ctx, xs[3], cy, r, 'CLIMB', cu);
    const vsiStart = -Math.PI / 2 - (170 * Math.PI) / 180;
    drawScale(ctx, xs[3], cy, r, { min: -cmax, max: cmax, start: vsiStart, sweep: (340 * Math.PI) / 180, labels: labels(-cmax, cmax, cmax / 2, cmax >= 1000 ? 1000 : 1), minor: cmax / 4 });
    drawNeedle(ctx, xs[3], cy, r, needleAngle(state.vel.y / ck, -cmax, cmax, vsiStart, (340 * Math.PI) / 180));

    // 5 Compass. 6 Turn and slip.
    drawCompass(ctx, xs[4], cy, r, att.heading);
    const worldRate = rotate(state.q, state.omega);
    drawTurnSlip(ctx, xs[5], cy, r, -worldRate.y * DEG, o.sideG ?? 0);

    // Twins: one needle per engine on the rpm and boost dials (left white, right amber).
    const engines = o.engines ?? [];
    const colour = (i) => (i === 0 ? undefined : NEEDLE_RIGHT);
    if (model.jet) {
      // 7 Jet rpm (to 10,000). 8 Exhaust temperature with the 650 °C limit (S47).
      drawFace(ctx, xs[6], cy, r, 'U/MIN', '×1000');
      drawScale(ctx, xs[6], cy, r, { min: 0, max: 10000, start: START, sweep: SWEEP, labels: labels(0, 10000, 2000, 1000), minor: 500 });
      engines.forEach((e, i) => drawNeedle(ctx, xs[6], cy, r, needleAngle(e.rpm, 0, 10000, START, SWEEP), 0.8 - 0.1 * i, 0.06, colour(i)));
      const egtDial = { min: 0, max: 800, start: START, sweep: SWEEP };
      drawFace(ctx, xs[7], cy, r, 'GAS °C', '');
      drawRedArc(ctx, xs[7], cy, r, egtDial, model.engine.egt.limit, 800);
      drawScale(ctx, xs[7], cy, r, { ...egtDial, labels: labels(0, 800, 200), minor: 50 });
      engines.forEach((e, i) => drawNeedle(ctx, xs[7], cy, r, needleAngle(e.egt, 0, 800, START, SWEEP), 0.8 - 0.1 * i, 0.06, colour(i)));
    } else {
      // 7 RPM: the constant-speed propeller's governor holds the rating's rpm.
      drawFace(ctx, xs[6], cy, r, 'RPM', '×100');
      drawScale(ctx, xs[6], cy, r, { min: 0, max: 4000, start: START, sweep: SWEEP, labels: labels(0, 4000, 1000, 100), minor: 250 });
      engines.forEach((e, i) => drawNeedle(ctx, xs[6], cy, r, needleAngle(e.rpm ?? 0, 0, 4000, START, SWEEP), 0.8 - 0.1 * i, 0.06, colour(i)));

      // 8 Boost (manifold pressure); a stopped engine reads the outside air pressure.
      const dial = BOOST_DIALS[u.boost];
      drawFace(ctx, xs[7], cy, r, dial.title, '');
      drawScale(ctx, xs[7], cy, r, { min: dial.min, max: dial.max, start: START, sweep: SWEEP, labels: labels(dial.min, dial.max, dial.step * 2, 1, dial.step < 1 ? 1 : 0), minor: dial.step });
      state.engines.forEach((eng, i) => {
        const mp = engines[i]?.running === false ? atmosphere(state.pos.y).pressure
          : manifoldPressure(eng, engineControls(controls, i), state.pos.y, o.qDyn);
        if (mp !== null) drawNeedle(ctx, xs[7], cy, r, needleAngle(dial.from(mp), dial.min, dial.max, START, SWEEP), 0.8 - 0.1 * i, 0.06, colour(i));
      });
    }

    // 9 g meter, on its own canvas above the blackout and redout (D64).
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const side = Math.ceil(2 * r + 6);
    if (gCanvas.width !== Math.round(side * dpr)) {
      gCanvas.width = Math.round(side * dpr);
      gCanvas.height = Math.round(side * dpr);
      gCanvas.style.width = `${side}px`;
      gCanvas.style.height = `${side}px`;
    }
    gCanvas.style.left = `${rect.left + xs[8] - side / 2}px`;
    gCanvas.style.top = `${rect.top + cy - side / 2}px`;
    gCanvas.style.display = '';
    gctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    gctx.clearRect(0, 0, side, side);
    drawFace(gctx, side / 2, side / 2, r, 'G', '');
    drawScale(gctx, side / 2, side / 2, r, { min: -4, max: 12, start: START, sweep: SWEEP, labels: labels(-4, 12, 4), minor: 1 });
    drawNeedle(gctx, side / 2, side / 2, r, needleAngle(o.nz ?? 1, -4, 12, START, SWEEP));
  }

  return {
    update,
    toggle() {
      visible = !visible;
      canvas.style.display = visible ? 'block' : 'none';
      gCanvas.style.display = visible ? '' : 'none';
    },
  };
}

