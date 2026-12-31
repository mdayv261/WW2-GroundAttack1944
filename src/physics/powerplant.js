// The aircraft's engines as a list: one for the single-engine fighters, two for the twins (P-38J,
// Mosquito) and the jet (Me 262). Each engine has its own position and turning direction, and
// can have its own throttle, on/off switch and feathering (controls.engines[i], from the twin levers,
// src/input/twinLevers.js); otherwise it follows the shared throttle and runs.
//
// For each engine this works out thrust (acting at the engine, so one engine stopped yaws the
// aircraft), the propeller's torque reaction and spin (gyroscopic), and its slipstream. A stopped
// propeller that is not feathered windmills: its blades are driven round by the airflow at fine
// pitch, which costs a lot of drag. Feathered, the blades turn edge-on and stop, with little drag.
// A single-engine fighter is a one-engine list on the thrust line, so its results are unchanged.

import { vec, add, cross, length } from '../core/math3.js';
import { UNIT } from '../core/units.js';
import { createEngine, engineStep } from './engine.js';
import { createJet, jetStep } from './jet.js';
import { propellerThrust, slipstreamVelocity } from './propeller.js';

/** Engine states for a new flight. `running` false starts them stopped. */
export function createEngines(model, running = true) {
  return model.engines.map(() => {
    if (model.jet) return createJet(model.engine, running);
    const e = createEngine(model.engine);
    e.running = running;
    return e;
  });
}

/** The controls engine i follows: its own levers where the twin levers give them, else the shared ones. */
export function engineControls(controls, i) {
  const own = controls.engines?.[i];
  return {
    throttle: own?.throttle ?? controls.throttle,
    powerLevel: controls.powerLevel,
    run: own?.run ?? true,
    start: own?.start ?? 0,
    feather: own?.feather ?? false,
  };
}

/**
 * Forces and moments (body axes) from all engines, and what the airframe needs to know about their
 * slipstreams. env: { air, vBody, qDyn, ias, h, onGround }.
 * Returns { force, moment, angularMomentum (body vec, for gyroscopic effects), slipLeft, slipRight,
 * slipMean, swirl, fuelFlow (kg/s), dragArea (m², stopped engines), engines: per-engine readouts }.
 */
export function powerplantStep(model, states, controls, env, dt) {
  let force = vec();
  let moment = vec();
  let spin = 0; // sum of rotation × propeller angular momentum along body X
  let fuelFlow = 0;
  let dragArea = 0;
  const slips = [];
  let swirl = 0;
  const readouts = [];

  model.engines.forEach((place, i) => {
    const st = states[i];
    const ctl = engineControls(controls, i);
    let thrust;
    let read;
    if (model.jet) {
      if (st.seized && (st.lit || !st.failed)) { st.lit = false; st.failed = true; } // destroyed by damage (D62)
      const r = jetStep(st, ctl, { V: Math.max(0, env.vBody.x), ias: env.ias, h: env.h, onGround: env.onGround }, dt);
      thrust = r.thrust * (st.health ?? 1);
      fuelFlow += r.fuelFlow;
      const lit = dt > 0 ? st.lit : st.lit && ctl.run;
      if (!lit) dragArea += model.stoppedEngineDrag;
      slips.push(0);
      read = { thrust, rpm: r.rpm, egt: r.egt, running: lit, starting: st.starting, surging: st.surging, failed: st.failed, power: 0 };
    } else {
      // Piston engine and propeller. The switch acts at once (no start-up sequence is modelled).
      // In flight steps the switch sets the engine's state; the steady-flight solvers (dt = 0) read
      // the switch without changing the state.
      const wanted = ctl.run && !ctl.feather && !st.seized; // a seized engine stays stopped (D62)
      const running = dt > 0 ? (st.running = wanted) : st.running !== false && wanted;
      const eng = engineStep(st, ctl, env.h, env.qDyn, running ? dt : 0);
      const power = running ? eng.power * (st.health ?? 1) : 0; // a damaged engine gives less (D62)
      thrust = propellerThrust(model.propeller, power, env.vBody.x, env.air.density);
      const slip = slipstreamVelocity(model.propeller, thrust, env.vBody.x, env.air.density);
      const omegaProp = running ? eng.rpm * UNIT.RPM * model.engine.reduction : 0;
      const torque = omegaProp > 0 ? power / omegaProp : 0;
      moment = add(moment, vec(-place.rotation * torque, 0, 0)); // torque reaction opposes the propeller
      spin += place.rotation * model.propeller.inertia * omegaProp;
      swirl += place.rotation * slip;
      slips.push(slip);
      fuelFlow += model.engine.sfc * power;
      if (!running) dragArea += (ctl.feather ? model.propeller.featheredDrag : model.propeller.windmillDrag) * model.propeller.discArea;
      read = { thrust, power, rpm: running ? eng.rpm : 0, rating: running ? eng.rating : null, running, feathered: ctl.feather, torque, omegaProp };
    }
    const f = vec(thrust, 0, 0);
    force = add(force, f);
    moment = add(moment, cross(place.pos, f));
    readouts.push(read);
  });

  // Drag of stopped engines acts at their nacelles, so a dead engine's drag adds to the yaw.
  if (dragArea > 0 && length(env.vBody) > 0.5) {
    model.engines.forEach((place, i) => {
      const r = readouts[i];
      if (r.running) return;
      const area = model.jet ? model.stoppedEngineDrag
        : (r.feathered ? model.propeller.featheredDrag : model.propeller.windmillDrag) * model.propeller.discArea;
      const speed = length(env.vBody);
      const d = vec((-env.qDyn * area * env.vBody.x) / speed, (-env.qDyn * area * env.vBody.y) / speed, (-env.qDyn * area * env.vBody.z) / speed);
      force = add(force, d);
      moment = add(moment, cross(place.pos, d));
    });
  }

  const n = model.engines.length;
  const slipMean = slips.reduce((s, x) => s + x, 0) / n;
  const left = model.engines.findIndex((p) => p.pos.z < 0);
  const right = model.engines.findIndex((p) => p.pos.z > 0);
  return {
    force,
    moment,
    angularMomentum: vec(spin, 0, 0),
    slipMean,
    slipLeft: left >= 0 ? slips[left] : slipMean,
    slipRight: right >= 0 ? slips[right] : slipMean,
    swirl: swirl / n,
    fuelFlow,
    engines: readouts,
  };
}
