// Undercarriage and ground contact. Each wheel (two mains, and a tailwheel or a nosewheel) is a spring and damper
// (the oleo leg and tyre) that pushes up when it touches the ground, with tyre friction:
//   - rolling resistance along the wheel, plus the wheel brake (differential: rudder pedal
//     direction decides which wheel brakes harder, as on the real aircraft's brake lever);
//   - side grip across the wheel, growing with the tyre's slip angle (the angle between where the
//     wheel points and where it is going) up to full grip at a few degrees, as real tyres do. A
//     castoring tail or nose wheel swivels freely (the pilot steers with differential brakes),
//     resisting sideways only as much as its centring spring or friction gives (castorGrip, a share of
//     full grip; D42); a steerable one turns with the rudder.
// Ground loops, nose-overs and weathercocking come from these forces, not from scripts.
// Crash rules: a wingtip, the propeller or the belly touching the ground, or touching down on
// the wheels faster than the gear can take.
// The ground: state.ground (src/world/terrain.js) gives the height and surface under each wheel and
// crash point; without it the ground is the flat plane y = 0 with the state's one surface (tests).
// Slopes are gentle on the 100 m elevation grid, so the ground under each point is treated as level.
// Touching water is a ditching.

import { vec, add, scale, cross, dot, rotate, rotateInv, normalize, clamp } from '../core/math3.js';

/**
 * Body-axis wheel and crash-point positions, and spring rates, from the gear data.
 * engines: [{ pos }] propeller hubs (for propeller-strike points); propDiameter 0 for a jet.
 * Tailwheel layout: main wheels ahead of the centre of gravity (mainRake), tailwheel at tailArm.
 * Nosewheel layout: main wheels behind it (mainRake), nosewheel at noseArm; the weight on each
 * follows from the lever arms.
 */
export function buildUndercarriage(d, mass, span, length, propDiameter, engines = [{ pos: vec() }]) {
  const g = d.gear;
  const h = g.cgHeight;
  const nose = g.layout === 'nosewheel';
  const xMain = (nose ? -1 : 1) * h * Math.tan(g.mainRake);
  const xTail = -g.tailArm * length;
  const xOther = nose ? g.noseArm * length : xTail;
  const yOther = -h + (xMain - xOther) * Math.tan(g.threePoint); // all wheels touch at the ground attitude
  const otherShare = nose ? -xMain / (xOther - xMain) : 0.1;
  const wheels = [
    { name: 'left', pos: vec(xMain, -h, -g.track / 2), share: (1 - otherShare) / 2, main: true },
    { name: 'right', pos: vec(xMain, -h, g.track / 2), share: (1 - otherShare) / 2, main: true },
    { name: nose ? 'nose' : 'tail', pos: vec(xOther, yOther, 0), share: otherShare, main: false },
  ];
  const weight = mass * 9.80665;
  for (const w of wheels) {
    w.k = (w.share * weight) / g.staticStroke; // spring: static share compresses it by the static stroke
    w.c = g.damping * 2 * Math.sqrt(w.k * w.share * mass); // damper as a fraction of critical
  }
  const yTail = nose ? -h * 0.35 : yOther; // a nosewheel aircraft's tail sits well clear (over-rotation strikes it)
  const crashPoints = [
    { name: 'left wingtip', pos: vec(0, -h * 0.35, -span / 2) },
    { name: 'right wingtip', pos: vec(0, -h * 0.35, span / 2) },
    { name: 'belly', pos: vec(0, -h * 0.55, 0) },
    { name: 'tail', pos: vec(xTail * 1.05, yTail + 0.1, 0) },
  ];
  const twin = engines.length > 1;
  for (const e of engines) {
    const side = e.pos.z < 0 ? 'left ' : e.pos.z > 0 ? 'right ' : '';
    if (propDiameter > 0) {
      crashPoints.push({ name: `${side}propeller`, pos: vec(twin ? e.pos.x : length * 0.5, e.pos.y - propDiameter / 2, e.pos.z) });
    } else crashPoints.push({ name: `${side}engine nacelle`, pos: vec(e.pos.x, -h * 0.6, e.pos.z) });
  }
  return { ...g, wheels, crashPoints, xMain };
}

/** World position and velocity of a body point. */
function pointState(state, r) {
  const p = add(state.pos, rotate(state.q, r));
  const v = add(state.vel, rotate(state.q, cross(state.omega, r)));
  return { p, v };
}

/**
 * Ground forces and moments (body axes, about the centre of gravity) for the current state.
 * gearPos 0 (up) .. 1 (down and locked): the wheels touch only when locked down.
 * runways: { paved: { rolling }, grass: { rolling } }, the surface table from the aircraft data.
 * Returns { force, moment, onGround (any wheel loaded), loads: [N per wheel], sink (m/s at the
 * first wheel touching), crash (reason or null) }.
 */
export function groundForces(uc, state, controls, runways) {
  const groundY = (p) => state.ground?.height(p.x, p.z) ?? 0;
  const surfaceAt = (p) => state.ground?.surface(p.x, p.z) ?? state.surface;
  let force = vec();
  let moment = vec();
  const loads = [];
  let maxSink = 0;
  let crash = null;
  const forward = rotate(state.q, vec(1, 0, 0));
  const fh = normalize(vec(forward.x, 0, forward.z));

  if (state.gearPos >= 1) {
    for (const w of uc.wheels) {
      const { p, v } = pointState(state, w.pos);
      const depth = groundY(p) - p.y;
      if (depth <= 0) { loads.push(0); continue; }
      const surfaceName = surfaceAt(p);
      if (surfaceName === 'water') { crash ??= 'the aircraft ditched in water'; loads.push(0); continue; }
      const surface = runways[surfaceName] ?? runways.grass;
      maxSink = Math.max(maxSink, -v.y);
      const n = Math.max(0, w.k * depth - w.c * v.y);
      // Rolling direction: the nose's heading; a steerable tailwheel turns with the rudder.
      let roll = fh;
      if (!w.main && uc.tailwheel === 'steerable') { // (the steering type applies to a nosewheel too)
        const a = -clamp(controls.yaw ?? 0, -1, 1) * uc.steerAngle; // right rudder turns the nose right
        roll = vec(fh.x * Math.cos(a) - fh.z * Math.sin(a), 0, fh.x * Math.sin(a) + fh.z * Math.cos(a));
      }
      const side = vec(-roll.z, 0, roll.x);
      const vLong = dot(v, roll);
      const vSide = dot(v, side);
      const brake = w.main ? wheelBrake(controls, w.name) : 0;
      const mu = surface.rolling + brake * uc.brakeFriction;
      const fLong = -mu * n * Math.tanh(vLong / uc.slipSpeed);
      const sideGrip = !w.main && uc.tailwheel === 'castor' ? (uc.castorGrip ?? 0) * uc.sideFriction : uc.sideFriction;
      const slipAngle = Math.atan2(vSide, Math.abs(vLong) + uc.slipSpeed);
      const fSide = -sideGrip * n * Math.tanh(slipAngle / uc.slipAngle);
      const fWorld = add(add(vec(0, n, 0), scale(roll, fLong)), scale(side, fSide));
      const fBody = rotateInv(state.q, fWorld);
      force = add(force, fBody);
      moment = add(moment, cross(w.pos, fBody));
      loads.push(n);
    }
  }
  const onGround = loads.some((n) => n > 0);
  if (onGround && maxSink > uc.maxSink) crash = 'hard landing: the undercarriage collapsed';
  for (const c of uc.crashPoints) {
    if (state.gearPos >= 1 && c.name === 'tail' && uc.layout !== 'nosewheel') continue; // the tailwheel takes the tail's weight
    const { p } = pointState(state, c.pos);
    if (p.y < groundY(p)) crash ??= `the ${c.name} struck the ground`;
  }
  return { force, moment, onGround, loads, sink: maxSink, crash };
}

/**
 * Brake on one main wheel, 0..1. Two ways to brake, whichever is harder wins:
 *   - the brake lever, steered by the rudder pedals (as in British and German fighters): full right
 *     rudder brakes only the right wheel, full left only the left, centred both equally;
 *   - a separate left and right brake (toe brakes, as in US fighters; D41).
 */
export function wheelBrake(controls, side) {
  const b = clamp(controls.brake ?? 0, 0, 1);
  const yaw = clamp(controls.yaw ?? 0, -1, 1);
  const lever = side === 'right' ? b * Math.min(1, 1 + yaw) : b * Math.min(1, 1 - yaw);
  const own = clamp((side === 'right' ? controls.brakeRight : controls.brakeLeft) ?? 0, 0, 1);
  return Math.max(lever, own);
}

/** Height of the centre of gravity that puts the aircraft at rest on its wheels at its ground attitude. */
export function restingHeight(uc, q) {
  const main = rotate(q, uc.wheels[0].pos);
  return -main.y;
}
