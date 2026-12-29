// The flight model: one 120 Hz step for one aircraft. The player, the AI and the tests all call
// the same functions with the same ControlInput, so nobody gets different physics (D3).
//
// Each step:
//   1. air data (height, density, speed of sound) and the aircraft's velocity in body axes;
//   2. engine power → propeller thrust, slipstream and torque;
//   3. forces from each lifting surface (wings, tail, fin), plus parasite drag, compressibility;
//   4. Newton's laws: linear and angular acceleration, then integrate (semi-implicit Euler).
// Axes: world +X east, +Y up, +Z south; body +X forward, +Y up, +Z right (DECISIONS).

import { vec, add, sub, scale, cross, dot, length, rotate, rotateInv, qIntegrate, qFromHeadingPitchBank, clamp } from '../core/math3.js';
import { G0, UNIT } from '../core/units.js';
import { atmosphere } from './atmosphere.js';
import { surfaceForces } from './aero.js';
import { createEngine, engineStep } from './engine.js';
import { propellerThrust, slipstreamVelocity } from './propeller.js';
import { compressibility } from './compressibility.js';
import { checkStructure } from './structure.js';
import { groundForces, restingHeight } from './undercarriage.js';
import { createPilot, updatePilot } from './pilot.js';

/** Below this height (m) the wheels and crash points are checked against the ground. */
const GROUND_CHECK_HEIGHT = 20;
/** The undercarriage stays locked down until the wheels have been off the ground this long (s). */
const WEIGHT_ON_WHEELS_DELAY = 1;

/**
 * New flight state. options: { altitude (m), speed (m/s true), heading (rad), pitch, bank, mass (kg),
 * stores: ['gondolas', ...], onGround (runway start: at rest on the wheels), x, z (m), surface }.
 */
export function createFlightState(model, options = {}) {
  const heading = options.heading ?? 0;
  const onGround = Boolean(options.onGround);
  const pitch = onGround ? model.undercarriage.threePoint : options.pitch ?? 0;
  const q = qFromHeadingPitchBank(heading, pitch, options.bank ?? 0);
  const speed = onGround ? 0 : options.speed ?? 100;
  const forward = rotate(q, vec(1, 0, 0));
  // A runway start begins settled on the legs (compressed by their static stroke).
  const altitude = onGround ? restingHeight(model.undercarriage, q) - model.undercarriage.staticStroke : options.altitude ?? 3000;
  return {
    pos: vec(options.x ?? 0, altitude, options.z ?? 0),
    vel: scale(forward, speed),
    q,
    omega: vec(),
    mass: options.mass ?? model.mass.reference,
    stores: options.stores ?? [],
    flaps: 0,
    gearPos: onGround ? 1 : 0, // 0 up .. 1 down and locked
    surface: options.surface ?? 'paved',
    onGround,
    sinceOnGround: onGround ? 0 : Infinity, // seconds since the wheels last carried weight
    crashReason: null,
    engine: createEngine(model.engine),
    wingCl: 0.3, // last wing lift coefficient, for downwash at the tail
    structure: { overstressCount: 0, overstressed: false, broken: false, maxG: 1, minG: 1 },
    pilot: createPilot(), // vision: grey (blackout) and red (redout), 0..1
    crashed: false,
    time: 0,
    out: {}, // readouts for the display and tests (see computeForces)
  };
}

/** Total store mass and drag area for the stores carried. */
function storeLoad(model, state) {
  let dragArea = 0;
  for (const name of state.stores) dragArea += model.stores[name]?.dragArea ?? 0;
  return dragArea;
}

/**
 * Forces (N) and moments (N m) on the aircraft in body axes, about the centre of gravity, for the
 * current state and controls. Does not change the state, except the readouts in state.out.
 */
export function computeForces(model, state, controls, dt = 0) {
  const air = atmosphere(state.pos.y);
  const vBody = rotateInv(state.q, state.vel);
  const speed = length(vBody);
  const mach = speed / air.speedOfSound;
  const qDyn = 0.5 * air.density * speed * speed;

  // Engine and propeller.
  const eng = engineStep(state.engine, controls, state.pos.y, qDyn, dt);
  const thrust = propellerThrust(model.propeller, eng.power, vBody.x, air.density);
  const slip = slipstreamVelocity(model.propeller, thrust, vBody.x, air.density);
  const propOmega = eng.rpm * UNIT.RPM * model.engine.reduction;
  const torque = propOmega > 0 ? eng.power / propOmega : 0;

  // Control and configuration effects on each surface.
  const comp = compressibility(model, mach, controls.diveFlaps);
  const c = model.controls;
  const elevator = (-clamp(controls.pitch, -1, 1) - c.trim * clamp(controls.pitchTrim, -1, 1)) * c.elevator * comp.elevatorFactor;
  const aileron = clamp(controls.roll, -1, 1) * c.aileron + model.rigAileron; // stick plus fixed rigging tab
  const rudderTrim = model.hasRudderTrim ? c.rudderTrim * clamp(controls.rudderTrim ?? 0, -1, 1) : 0;
  const rudder = -(clamp(controls.yaw, -1, 1) + rudderTrim) * c.rudder;
  const flapLift = (state.flaps * model.flaps.clAdd) / model.slope; // flap lift as an angle shift
  const downwash = (2 * state.wingCl) / (Math.PI * model.aspect);
  const flowBase = { vBody, omega: state.omega, rho: air.density, slipstream: slip, swirl: slip };

  const broken = state.structure.broken;
  const parts = {
    wingLeft: surfaceForces(model.surfaces.wingLeft, { ...flowBase, alphaShift: flapLift + aileron, clMaxAdd: state.flaps * model.flaps.clMaxAdd }),
    wingRight: surfaceForces(model.surfaces.wingRight, { ...flowBase, alphaShift: flapLift - aileron, clMaxAdd: state.flaps * model.flaps.clMaxAdd }),
    tail: surfaceForces(model.surfaces.tail, { ...flowBase, alphaShift: elevator - downwash }),
    fin: surfaceForces(model.surfaces.fin, { ...flowBase, alphaShift: rudder }),
  };
  if (broken) {
    // A broken airframe: the wings no longer carry load.
    parts.wingLeft = { ...parts.wingLeft, force: vec(), moment: vec() };
    parts.wingRight = { ...parts.wingRight, force: vec(), moment: vec() };
  }

  let force = vec(thrust, 0, 0);
  let moment = vec(-model.engine.rotation * torque, 0, 0); // torque reaction opposes the propeller
  for (const p of Object.values(parts)) {
    force = add(force, p.force);
    moment = add(moment, p.moment);
  }

  // Parasite drag of the whole aircraft, along the airflow, at the centre of gravity.
  const cdParasite = model.cd0 + comp.cd
    + state.flaps * model.flaps.cd + state.gearPos * model.gearDrag
    + clamp(controls.coolingFlaps ?? 0, 0, 1) * model.coolingDrag;
  const dragArea = cdParasite * model.wingArea + storeLoad(model, state);
  if (speed > 0.5) force = add(force, scale(vBody, (-qDyn * dragArea) / speed));
  // Compressibility tuck: nose-down pitching moment above the critical Mach number.
  moment = add(moment, vec(0, 0, comp.cm * qDyn * model.wingArea * model.chord));

  // Wheels and crash points near the ground.
  let ground = null;
  if (state.pos.y < GROUND_CHECK_HEIGHT) {
    ground = groundForces(model.undercarriage, state, controls, model.runway[state.surface] ?? model.runway.paved);
    force = add(force, ground.force);
    moment = add(moment, ground.moment);
  }

  const wingCl = (parts.wingLeft.cl + parts.wingRight.cl) / 2;
  state.out = {
    ground,
    air, vBody, speed, mach, qDyn, thrust, power: eng.power, rating: eng.rating, rpm: eng.rpm,
    alpha: Math.atan2(-vBody.y, vBody.x), beta: Math.asin(clamp(vBody.z / Math.max(speed, 1e-6), -1, 1)),
    wingCl, stalled: Math.max(parts.wingLeft.stalled, parts.wingRight.stalled), slip, torque, propOmega,
    lift: parts.wingLeft.force.y + parts.wingRight.force.y + parts.tail.force.y,
    drag: speed > 0.5 ? -dot(force, scale(vBody, 1 / speed)) + thrust * (vBody.x / Math.max(speed, 1e-6)) : 0,
    parts,
  };
  return { force, moment, wingCl, propOmega };
}

/** Advance one fixed step dt (s). Changes `state`. */
export function step(model, state, controls, dt) {
  if (state.crashed) return state;
  // Flaps and undercarriage move at a finite rate. The gear will not retract with weight on the
  // wheels (the real aircraft had a safety switch or simply could not lift the weight).
  const flapTarget = clamp(controls.flaps, 0, 1);
  const flapStep = model.controls.flapRate * dt;
  state.flaps += clamp(flapTarget - state.flaps, -flapStep, flapStep);
  const weightOnWheels = state.sinceOnGround < WEIGHT_ON_WHEELS_DELAY;
  const gearTarget = controls.gearDown || weightOnWheels ? 1 : 0;
  const gearStep = dt / model.undercarriage.retractTime;
  state.gearPos += clamp(gearTarget - state.gearPos, -gearStep, gearStep);

  const { force, moment, wingCl, propOmega } = computeForces(model, state, controls, dt);
  state.wingCl = wingCl;

  // Linear motion (world axes). Gravity acts at the centre of gravity.
  const accel = add(scale(rotate(state.q, force), 1 / state.mass), vec(0, -G0, 0));
  state.vel = add(state.vel, scale(accel, dt));
  state.pos = add(state.pos, scale(state.vel, dt));

  // Angular motion (body axes): I ω̇ = M − ω × (I ω + H), H = propeller angular momentum.
  const I = model.inertiaFor(state.mass);
  const h = vec(model.engine.rotation * model.propeller.inertia * propOmega, 0, 0);
  const iw = vec(I.x * state.omega.x, I.y * state.omega.y, I.z * state.omega.z);
  const gyro = cross(state.omega, add(iw, h));
  const net = sub(moment, gyro);
  state.omega = add(state.omega, vec((net.x / I.x) * dt, (net.y / I.y) * dt, (net.z / I.z) * dt));
  state.q = qIntegrate(state.q, state.omega, dt);

  // Load factor felt by the pilot and the airframe: non-gravity force along body "up", in g.
  const nz = force.y / (state.mass * G0);
  checkStructure(model, state, nz);
  updatePilot(state.pilot, nz, dt);
  state.out.nz = nz;
  state.out.sideG = force.z / (state.mass * G0); // sideways force, for the slip ball

  // Fuel burn.
  const fuelUsed = model.engine.sfc * state.out.power * dt;
  state.mass = Math.max(model.mass.empty, state.mass - fuelUsed);

  // Ground: the wheels carry the aircraft; anything else touching ends the flight.
  const ground = state.out.ground;
  state.onGround = Boolean(ground?.onGround);
  state.sinceOnGround = state.onGround ? 0 : state.sinceOnGround + dt;
  const crash = ground?.crash ?? (state.pos.y < 0 ? 'the aircraft struck the ground' : null);
  if (crash) {
    state.crashed = true;
    state.crashReason = crash;
    state.vel = vec();
    state.omega = vec();
  }
  state.time += dt;
  return state;
}
