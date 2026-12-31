// The flight model: one 120 Hz step for one aircraft. The player, the AI and the tests all call
// the same functions with the same ControlInput, so nobody gets different physics (D3).
//
// Each step:
//   1. air data (height, density, speed of sound) and the aircraft's velocity in body axes;
//   2. engines (src/physics/powerplant.js): thrust at each engine, slipstreams, torque;
//   3. forces from each lifting surface (wings, tail, fin), plus parasite drag, compressibility;
//   4. Newton's laws: linear and angular acceleration, then integrate (semi-implicit Euler).
// Axes: world +X east, +Y up, +Z south; body +X forward, +Y up, +Z right (DECISIONS).

import { vec, add, sub, scale, cross, dot, length, rotate, rotateInv, qIntegrate, qFromHeadingPitchBank, clamp } from '../core/math3.js';
import { G0 } from '../core/units.js';
import { atmosphere, SEA_LEVEL } from './atmosphere.js';
import { surfaceForces } from './aero.js';
import { createEngines, powerplantStep } from './powerplant.js';
import { compressibility } from './compressibility.js';
import { checkStructure } from './structure.js';
import { groundForces, restingHeight } from './undercarriage.js';
import { createPilot, updatePilot, pilotControls } from './pilot.js';
import { createFlapDamage, flapTarget, updateFlapDamage, flapSides } from './flapDamage.js';
import { createDamage, stepDamage, damagedControls, DAMAGE_RULES } from './damage.js';

/** Below this height above the ground (m) the wheels and crash points are checked against it. */
const GROUND_CHECK_HEIGHT = 20;
/** Automatic slats open (or close) fully in this time (s), and close below this share of their opening lift. */
const SLAT_TIME = 0.5;
const SLAT_CLOSE = 0.85;
/** The undercarriage stays locked down until the wheels have been off the ground this long (s). */
const WEIGHT_ON_WHEELS_DELAY = 1;
const MAX_BODY_ALPHA = 0.35; // rad: the fuselage's nose-up moment stops growing beyond about 20° (separated flow)
const INITIAL_GROUND_CL = 0.3; // wing lift coefficient assumed for the downwash before the first step on the ground

/**
 * New flight state. options: { altitude (m), speed (m/s true), heading (rad), pitch, bank, mass (kg),
 * stores: ['gondolas', ...], onGround (runway start: at rest on the wheels), x, z (m), surface,
 * enginesRunning (default true), ground (src/world/terrain.js: height and surface under a point;
 * default the flat plane y = 0) }. An air start's altitude is above sea level.
 */
export function createFlightState(model, options = {}) {
  const heading = options.heading ?? 0;
  const onGround = Boolean(options.onGround);
  const pitch = onGround ? model.undercarriage.threePoint : options.pitch ?? 0;
  const q = qFromHeadingPitchBank(heading, pitch, options.bank ?? 0);
  const speed = onGround ? 0 : options.speed ?? 100;
  const forward = rotate(q, vec(1, 0, 0));
  // A runway start begins settled on the legs (compressed by their static stroke).
  const groundHere = options.ground?.height(options.x ?? 0, options.z ?? 0) ?? 0;
  const altitude = onGround ? groundHere + restingHeight(model.undercarriage, q) - model.undercarriage.staticStroke : options.altitude ?? 3000;
  const engines = createEngines(model, options.enginesRunning ?? true);
  if (onGround) for (const e of engines) if (e.jet && e.lit) { e.rpm = model.engine.idleRpm; e.egt = model.engine.egt.idle; }
  return {
    pos: vec(options.x ?? 0, altitude, options.z ?? 0),
    vel: scale(forward, speed),
    q,
    omega: vec(),
    mass: options.mass ?? model.mass.reference,
    stores: options.stores ?? [],
    flaps: 0,
    flapDamage: createFlapDamage(), // overspeed damage: jammed, torn (D47)
    slats: 0, // automatic slats, 0 closed .. 1 open
    gearPos: onGround ? 1 : 0, // 0 up .. 1 down and locked
    surface: options.surface ?? 'paved',
    ground: options.ground ?? null,
    onGround,
    sinceOnGround: onGround ? 0 : Infinity, // seconds since the wheels last carried weight
    crashReason: null,
    engines,
    engine: engines[0], // the first (or only) engine, for single-engine displays
    // Last wing lift coefficient, for downwash at the tail: in the air, the 1 g value at the start speed, so an
    // air start begins in balance; on the ground, a typical small value.
    wingCl: onGround ? INITIAL_GROUND_CL : clamp((options.mass ?? model.mass.reference) * G0
      / (0.5 * atmosphere(altitude).density * speed * speed * model.wingArea), -1, 1.5),
    structure: { overstressCount: 0, overstressed: false, broken: false, maxG: 1, minG: 1 },
    pilot: createPilot(), // vision grey and red 0..1, and consciousness (pilot.js)
    damage: createDamage(model), // battle damage (Phase 5 part C, damage.js)
    crashed: false,
    time: 0,
    out: {}, // readouts for the display and tests (see computeForces)
  };
}

/** Drag area of the stores carried: the named stores, plus weapons loads (src/weapons/armament.js). */
function storeLoad(model, state) {
  let dragArea = (state.storeDragArea ?? 0) + (state.damage?.dragArea ?? 0);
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

  // Engines.
  const ias = speed * Math.sqrt(air.density / SEA_LEVEL.density);
  const pp = powerplantStep(model, state.engines, controls,
    { air, vBody, qDyn, ias, h: state.pos.y, onGround: state.onGround }, dt);

  // Control and configuration effects on each surface.
  const comp = compressibility(model, mach, controls.diveFlaps);
  const c = model.controls;
  const elevator = (-clamp(controls.pitch, -1, 1) - c.trim * clamp(controls.pitchTrim, -1, 1)) * c.elevator * comp.elevatorFactor;
  const aileron = clamp(controls.roll, -1, 1) * c.aileron + model.rigAileron; // stick plus fixed rigging tab
  const rudderTrim = model.hasRudderTrim ? c.rudderTrim * clamp(controls.rudderTrim ?? 0, -1, 1) : 0;
  const rudder = -(clamp(controls.yaw, -1, 1) + rudderTrim) * c.rudder;
  const sides = flapSides(state); // a torn flap carries no lift (D47)
  const flapLift = (side) => (side * model.flaps.clAdd) / model.slope; // flap lift as an angle shift
  const downwash = (2 * state.wingCl) / (Math.PI * model.aspect);
  const slatAdd = model.slats ? state.slats * model.slats.clMaxAdd : 0;
  const flowBase = { vBody, omega: state.omega, rho: air.density, slipstream: pp.slipMean, swirl: pp.swirl };

  const broken = state.structure.broken;
  const parts = {
    wingLeft: surfaceForces(model.surfaces.wingLeft, {
      ...flowBase, slipstream: pp.slipLeft, alphaShift: flapLift(sides.left) + aileron, clMaxAdd: sides.left * model.flaps.clMaxAdd + slatAdd,
    }),
    wingRight: surfaceForces(model.surfaces.wingRight, {
      ...flowBase, slipstream: pp.slipRight, alphaShift: flapLift(sides.right) - aileron, clMaxAdd: sides.right * model.flaps.clMaxAdd + slatAdd,
    }),
    tail: surfaceForces(model.surfaces.tail, { ...flowBase, alphaShift: elevator - downwash }),
    fin: surfaceForces(model.surfaces.fin, { ...flowBase, alphaShift: rudder }),
  };
  if (model.surfaces.fuselage) parts.fuselage = surfaceForces(model.surfaces.fuselage, { ...flowBase, slipstream: 0, swirl: 0 });
  if (broken) {
    // A broken airframe: the wings no longer carry load.
    parts.wingLeft = { ...parts.wingLeft, force: vec(), moment: vec() };
    parts.wingRight = { ...parts.wingRight, force: vec(), moment: vec() };
  }

  let force = pp.force;
  let moment = pp.moment;
  for (const p of Object.values(parts)) {
    force = add(force, p.force);
    moment = add(moment, p.moment);
  }

  // Parasite drag of the whole aircraft, along the airflow, at the centre of gravity.
  const cdParasite = model.cd0 + comp.cd
    + ((sides.left + sides.right) / 2) * model.flaps.cd + (state.flapDamage.torn ? model.flapDamage.tornDrag : 0)
    + state.gearPos * model.gearDrag
    + clamp(controls.coolingFlaps ?? 0, 0, 1) * model.coolingDrag;
  const dragArea = cdParasite * model.wingArea + storeLoad(model, state);
  if (speed > 0.5) force = add(force, scale(vBody, (-qDyn * dragArea) / speed));
  // Compressibility tuck: nose-down pitching moment above the critical Mach number.
  // Fuselage and nacelles: a nose-up moment growing with the angle of attack (Munk moment), which
  // lowers the static stability that the wing and tail alone would give (D46).
  const bodyAlpha = clamp(Math.atan2(-vBody.y, vBody.x), -MAX_BODY_ALPHA, MAX_BODY_ALPHA);
  const cmBody = model.fuselagePitch * bodyAlpha;
  moment = add(moment, vec(0, 0, (comp.cm + cmBody) * qDyn * model.wingArea * model.chord));

  // Wheels and crash points near the ground.
  let ground = null;
  const groundBelow = state.ground?.height(state.pos.x, state.pos.z) ?? 0;
  if (state.pos.y - groundBelow < GROUND_CHECK_HEIGHT) {
    ground = groundForces(model.undercarriage, state, controls, model.runway);
    force = add(force, ground.force);
    moment = add(moment, ground.moment);
  }

  const wingCl = (parts.wingLeft.cl + parts.wingRight.cl) / 2;
  const thrust = pp.engines.reduce((s, e) => s + e.thrust, 0);
  state.out = {
    ground,
    heightAboveGround: state.pos.y - groundBelow,
    air, vBody, speed, mach, qDyn, ias,
    thrust,
    power: pp.engines.reduce((s, e) => s + e.power, 0),
    rating: pp.engines.find((e) => e.running)?.rating ?? null,
    rpm: pp.engines[0].rpm,
    engines: pp.engines, fuelFlow: pp.fuelFlow, angularMomentum: pp.angularMomentum,
    alpha: Math.atan2(-vBody.y, vBody.x), beta: Math.asin(clamp(vBody.z / Math.max(speed, 1e-6), -1, 1)),
    wingCl, stalled: Math.max(parts.wingLeft.stalled, parts.wingRight.stalled), slip: pp.slipMean,
    torque: pp.engines[0].torque ?? 0, propOmega: pp.engines[0].omegaProp ?? 0,
    lift: parts.wingLeft.force.y + parts.wingRight.force.y + parts.tail.force.y,
    drag: speed > 0.5 ? -dot(force, scale(vBody, 1 / speed)) + thrust * (vBody.x / Math.max(speed, 1e-6)) : 0,
    parts,
  };
  return { force, moment, wingCl };
}

/** Advance one fixed step dt (s). Changes `state`. */
export function step(model, state, pilotInput, dt) {
  if (state.crashed) return state;
  // Hands off while the pilot is out (D44); damaged control surfaces pass on less (D62).
  const controls = damagedControls(state, pilotControls(state.pilot, pilotInput));
  // Flaps and undercarriage move at a finite rate. The gear will not retract with weight on the
  // wheels (the real aircraft had a safety switch or simply could not lift the weight).
  // Jammed flaps stay put; blow-up flaps (P-47) are pushed back by the airflow (D47).
  const flapStep = model.controls.flapRate * dt;
  state.flaps += clamp(flapTarget(model, state, controls.flaps) - state.flaps, -flapStep, flapStep);
  const weightOnWheels = state.sinceOnGround < WEIGHT_ON_WHEELS_DELAY;
  const gearTarget = controls.gearDown || weightOnWheels ? 1 : 0;
  const gearStep = dt / model.undercarriage.retractTime;
  state.gearPos += clamp(gearTarget - state.gearPos, -gearStep, gearStep);

  const { force, moment, wingCl } = computeForces(model, state, controls, dt);
  state.wingCl = wingCl;
  updateFlapDamage(model, state, dt);
  // Automatic slats: the airflow pulls them open at high lift and they close again below it.
  if (model.slats) {
    const open = wingCl > model.slats.openCl ? 1 : wingCl < SLAT_CLOSE * model.slats.openCl ? 0 : state.slats;
    state.slats += clamp(open - state.slats, -dt / SLAT_TIME, dt / SLAT_TIME);
  }

  // Linear motion (world axes). Gravity acts at the centre of gravity.
  const accel = add(scale(rotate(state.q, force), 1 / state.mass), vec(0, -G0, 0));
  state.vel = add(state.vel, scale(accel, dt));
  state.pos = add(state.pos, scale(state.vel, dt));

  // Angular motion (body axes): I ω̇ = M − ω × (I ω + H), H = propeller angular momentum.
  const I = model.inertiaFor(state.mass);
  const h = state.out.angularMomentum; // spinning propellers (counter-rotating twins cancel)
  const iw = vec(I.x * state.omega.x, I.y * state.omega.y, I.z * state.omega.z);
  const gyro = cross(state.omega, add(iw, h));
  const net = sub(moment, gyro);
  state.omega = add(state.omega, vec((net.x / I.x) * dt, (net.y / I.y) * dt, (net.z / I.z) * dt));
  state.q = qIntegrate(state.q, state.omega, dt);

  // Load factor felt by the pilot and the airframe: non-gravity force along body "up", in g.
  const nz = force.y / (state.mass * G0);
  checkStructure(model, state, nz);
  updatePilot(state.pilot, nz * (1 + DAMAGE_RULES.woundGain * (state.damage?.wounded ?? 0)), dt); // a wounded pilot greys out sooner
  state.out.nz = nz;
  state.out.sideG = force.z / (state.mass * G0); // sideways force, for the slip ball

  // Fuel burn.
  const fuelUsed = state.out.fuelFlow * dt;
  state.mass = Math.max(model.mass.empty, state.mass - fuelUsed);
  if (state.damage) stepDamage(model, state, dt, state.out.ias ?? 0); // leaks, overheating, fire

  // Ground: the wheels carry the aircraft; anything else touching ends the flight.
  const ground = state.out.ground;
  state.onGround = Boolean(ground?.onGround);
  state.sinceOnGround = state.onGround ? 0 : state.sinceOnGround + dt;
  const crash = ground?.crash ?? (state.out.heightAboveGround < 0 ? 'the aircraft struck the ground' : null);
  if (crash) {
    state.crashed = true;
    state.crashReason = crash;
    state.vel = vec();
    state.omega = vec();
  }
  state.time += dt;
  return state;
}
