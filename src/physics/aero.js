// Aerodynamic surfaces. The aircraft is built from separate lifting surfaces (left wing, right
// wing, tailplane, fin). Each one sees its own local airflow, which includes the aircraft's
// rotation and sideslip, so stability, damping, wing drop at the stall and spins come from the
// physics instead of being scripted.
//
// Lift curve of one surface, in plain terms:
//   - straight line (slope from aspect ratio) up to 85% of its maximum lift coefficient;
//   - a rounded "knee" that reaches the maximum (CLmax) smoothly;
//   - past the stall the lift collapses over a few degrees to that of a flat plate, and drag
//     rises steeply. This sudden loss is what drops a wing and starts a spin.

import { vec, add, cross, dot, scale, normalize, length, clamp } from '../core/math3.js';

// Shape constants of the lift curve (a modelling choice, not aircraft data).
const KNEE_START = 0.85; // knee begins at 85% of CLmax
// Linear lift would reach 115% of CLmax where the curve tops out. KNEE_END - KNEE_START =
// 2 (1 - KNEE_START) keeps the slope continuous where the knee begins.
const KNEE_END = 1.15;
const STALL_WIDTH = 0.25; // lift collapse completes over this further fraction (about 4-5°)
const FLAT_PLATE_LIFT = 0.95; // CL = 0.95 sin 2α for a flat plate at high angle
const FLAT_PLATE_DRAG = 1.9; // CD = 1.9 sin² α

/** Lift-curve slope (per radian) of a finite wing from its aspect ratio (Helmbold's formula). */
export function liftSlope(aspectRatio, sectionSlope = 2 * Math.PI) {
  const k = sectionSlope / (Math.PI * aspectRatio);
  return sectionSlope / (Math.sqrt(1 + k * k) + k);
}

const smoothstep = (t) => {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
};

/**
 * Lift and extra (post-stall) drag coefficients of a surface at angle of attack alpha (rad).
 * `s` holds: slope (per rad), alpha0 (zero-lift angle, rad), clMax (> 0), clMin (< 0).
 * Returns { cl, cdStall, stalled (0..1) }.
 */
export function liftCurve(s, alpha) {
  const x = alpha - s.alpha0;
  const limit = x >= 0 ? s.clMax : -s.clMin;
  const sign = x >= 0 ? 1 : -1;
  const u = Math.abs((s.slope * x) / limit); // fraction of CLmax that straight-line lift would give
  let pre;
  if (u <= KNEE_START) pre = u;
  else if (u <= KNEE_END) {
    const r = (KNEE_END - u) / (KNEE_END - KNEE_START);
    pre = KNEE_START + (1 - KNEE_START) * (1 - r * r);
  } else pre = 1;
  const stalled = u > KNEE_END ? smoothstep((u - KNEE_END) / STALL_WIDTH) : 0;
  const plate = FLAT_PLATE_LIFT * Math.sin(2 * alpha);
  const cl = (1 - stalled) * sign * pre * limit + stalled * plate;
  const cdStall = stalled * FLAT_PLATE_DRAG * Math.sin(alpha) ** 2;
  return { cl, cdStall, stalled };
}

/**
 * Force and moment (body axes, about the centre of gravity) from one surface.
 *   surface: { pos, chordAxis, normalAxis, area, aspect, oswald, slope, alpha0, clMax, clMin,
 *              incidence, slipstreamShare, swirlShare }
 *   flow:    { vBody, omega, rho, slipstream (m/s added along +X), swirl (m/s sideways at the fin),
 *              alphaShift (rad, from controls, flaps and downwash), clMaxAdd }
 */
export function surfaceForces(surface, flow) {
  // Velocity of this surface through the air, in body axes.
  let v = add(flow.vBody, cross(flow.omega, surface.pos));
  v = add(v, vec(surface.slipstreamShare * flow.slipstream, 0, 0));
  v = add(v, scale(surface.normalAxis, -surface.swirlShare * flow.swirl));

  const spanAxis = normalize(cross(surface.chordAxis, surface.normalAxis));
  // Remove the spanwise component: only flow across the chord makes lift.
  const vPlane = add(v, scale(spanAxis, -dot(v, spanAxis)));
  const speed = length(vPlane);
  if (speed < 0.5) return { force: vec(), moment: vec(), cl: 0, alpha: 0, stalled: 0, q: 0 };

  const alphaGeo = Math.atan2(-dot(vPlane, surface.normalAxis), dot(vPlane, surface.chordAxis));
  const alpha = alphaGeo + surface.incidence + (flow.alphaShift || 0);
  const curve = liftCurve(
    { slope: surface.slope, alpha0: surface.alpha0, clMax: surface.clMax + (flow.clMaxAdd || 0), clMin: surface.clMin },
    alpha,
  );
  const q = 0.5 * flow.rho * speed * speed;
  const cdInduced = (curve.cl * curve.cl * (1 - curve.stalled)) / (Math.PI * surface.aspect * surface.oswald);
  const cd = cdInduced + curve.cdStall;

  const dragDir = scale(vPlane, -1 / speed);
  const liftDir = normalize(cross(spanAxis, vPlane));
  const force = add(scale(liftDir, q * surface.area * curve.cl), scale(dragDir, q * surface.area * cd));
  return { force, moment: cross(surface.pos, force), cl: curve.cl, alpha, stalled: curve.stalled, q };
}
