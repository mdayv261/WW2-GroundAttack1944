// Instrument panel: a row of round gauges along the bottom of the screen, in the aircraft's
// nation's units (D19). Reads the flight state; never changes it. Period cockpits come later.

import { UNIT } from '../core/units.js';
import { equivalentAirspeed } from '../physics/atmosphere.js';
import { manifoldPressure } from '../physics/engine.js';
import { rotate, vec } from '../core/math3.js';
import {
  needleAngle, altimeterAngles, drawFace, drawScale, drawNeedle, drawReadout, drawHorizon, drawTurnSlip, drawCompass,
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

    // 7 RPM: the constant-speed propeller's governor holds the rating's rpm.
    drawFace(ctx, xs[6], cy, r, 'RPM', '×100');
    drawScale(ctx, xs[6], cy, r, { min: 0, max: 4000, start: START, sweep: SWEEP, labels: labels(0, 4000, 1000, 100), minor: 250 });
    drawNeedle(ctx, xs[6], cy, r, needleAngle(o.rpm ?? 0, 0, 4000, START, SWEEP));

    // 8 Boost (manifold pressure).
    const dial = BOOST_DIALS[u.boost];
    const mp = manifoldPressure(state.engine, controls, state.pos.y, o.qDyn);
    drawFace(ctx, xs[7], cy, r, dial.title, '');
    drawScale(ctx, xs[7], cy, r, { min: dial.min, max: dial.max, start: START, sweep: SWEEP, labels: labels(dial.min, dial.max, dial.step * 2, 1, dial.step < 1 ? 1 : 0), minor: dial.step });
    if (mp !== null) drawNeedle(ctx, xs[7], cy, r, needleAngle(dial.from(mp), dial.min, dial.max, START, SWEEP));

    // 9 g meter.
    drawFace(ctx, xs[8], cy, r, 'G', '');
    drawScale(ctx, xs[8], cy, r, { min: -4, max: 12, start: START, sweep: SWEEP, labels: labels(-4, 12, 4), minor: 1 });
    drawNeedle(ctx, xs[8], cy, r, needleAngle(o.nz ?? 1, -4, 12, START, SWEEP));
  }

  return {
    update,
    toggle() {
      visible = !visible;
      canvas.style.display = visible ? 'block' : 'none';
    },
  };
}

