// Turbojet engine (Junkers Jumo 004 B of the Me 262).
//
// Thrust at full engine speed is the sourced static thrust, changed by:
//   - engine speed: thrust rises steeply with rpm (thrust ∝ rpm^k), so the last 1,500 rpm give most
//     of it, and idle gives almost none;
//   - forward speed: ram drag takes thrust away as speed rises, and ram pressure gives some back at
//     high speed; F/F0 = 1 - a M + a M², a fitted to the RAE's sea-level top speed;
//   - height: RAE measured thrust proportional to air pressure / (air temperature)^n, with n = 1.4
//     in the climb (290 mph) and n = 2 at top speed (S18); n is taken between the two by true speed.
// Engine speed follows the throttle slowly: the spool-up rate is limited, slowest at low rpm.
// Handling rules from the pilot's handbook (S47):
//   - opening the throttle faster than the engine can follow, below 7,000 rpm, stalls the
//     compressor: thrust collapses and the exhaust temperature climbs until the throttle comes back;
//   - the engine flames out if its speed falls below what it can sustain at that height (the fuel
//     injection pressure is too low high up), or when the pilot stops it;
//   - an air restart is possible only below 4 km and at about 300 km/h;
//   - an exhaust temperature far above the 650 °C limit for a few seconds burns out the turbine.

import { atmosphere, SEA_LEVEL } from './atmosphere.js';
import { interpTable, clamp } from '../core/math3.js';

/** New jet engine state. `running` false starts it stopped (cold, on the ground). */
export function createJet(desc, running = true) {
  return {
    desc,
    jet: true,
    rpm: running ? desc.continuousRpm : 0,
    lit: running,
    starting: false,
    surging: false, // compressor stall
    failed: false,
    egt: running ? desc.egt.full : SEA_LEVEL.temperature - 273.15,
    overTemp: 0, // seconds above the burn-out temperature
    lastStart: 0,
    // Last event for the message line (flame-out, compressor stall, relight refused). messageId counts
    // up with each new message, so the display can tell a new one from one already shown.
    message: null,
    messageId: 0,
  };
}

function say(jet, text) {
  jet.message = text;
  jet.messageId += 1;
}

/** Engine speed (rpm) the throttle asks for. */
export function targetRpm(desc, throttle) {
  return desc.idleRpm + clamp(throttle, 0, 1) * (desc.maxRpm - desc.idleRpm);
}

/** Height exponent n of the RAE thrust law at true speed V (m/s). */
export function heightExponent(desc, V) {
  const { climb, top } = desc.heightLaw;
  const t = clamp((V - climb.speed) / (top.speed - climb.speed), 0, 1);
  return climb.n + t * (top.n - climb.n);
}

/** Thrust (N) of one engine at rpm, true speed V (m/s) and height h (m), unstalled. */
export function jetThrust(desc, rpm, V, h) {
  if (rpm <= 0) return 0;
  const air = atmosphere(h);
  const mach = V / air.speedOfSound;
  const delta = air.pressure / SEA_LEVEL.pressure;
  const theta = air.temperature / SEA_LEVEL.temperature;
  const rpmFactor = (Math.max(0, rpm) / desc.maxRpm) ** desc.rpmExponent;
  const speedFactor = 1 - desc.speedLoss * mach + desc.speedLoss * mach * mach;
  return desc.staticThrust * rpmFactor * speedFactor * (delta / theta ** heightExponent(desc, V));
}

/** Can the engine be lit now? Returns null if yes, or the reason it cannot. */
function startRefusal(desc, h, ias, onGround) {
  if (onGround) return null;
  if (h > desc.restart.ceiling) return `too high to relight (below ${Math.round(desc.restart.ceiling / 1000)} km only)`;
  if (ias > desc.restart.maxSpeed) return `too fast to relight (about ${Math.round(desc.restart.speed * 3.6)} km/h)`;
  return null;
}

/**
 * Advance one engine by dt. ctl: { throttle, run, start (counter: a new value asks for a start) }.
 * env: { V (true m/s), ias (m/s), h (m), onGround }. dt = 0 (the steady-flight solver) gives the
 * settled engine at the throttle's rpm without changing anything.
 * Returns { thrust (N), rpm, egt (°C), fuelFlow (kg/s) }.
 */
export function jetStep(jet, ctl, env, dt) {
  const { desc } = jet;
  if (dt <= 0) {
    const lit = jet.lit && ctl.run;
    const rpm = lit ? targetRpm(desc, ctl.throttle) : jet.rpm;
    const thrust = lit ? jetThrust(desc, rpm, env.V, env.h) : 0;
    return { thrust, rpm, egt: jet.egt, fuelFlow: desc.tsfc * thrust };
  }
  const windmill = desc.windmillRpm * Math.max(0, env.V);

  // The pilot's switch: stopping, and starting on a new start request.
  if (!ctl.run && (jet.lit || jet.starting)) {
    jet.lit = false;
    jet.starting = false;
    jet.surging = false;
  }
  if ((ctl.start ?? 0) !== jet.lastStart) {
    jet.lastStart = ctl.start ?? 0;
    if (ctl.run && !jet.lit && !jet.failed) {
      const refusal = startRefusal(desc, env.h, env.ias, env.onGround);
      if (refusal) say(jet, refusal);
      else jet.starting = true;
    }
  }

  // Engine speed.
  if (jet.starting) {
    // The starter motor turns the engine up to light-up speed, then it runs up under its own power.
    jet.rpm = Math.max(jet.rpm, windmill) + desc.starterRate * dt;
    if (jet.rpm >= desc.lightRpm) {
      jet.starting = false;
      jet.lit = true;
      say(jet, 'engine lit');
    }
  } else if (!jet.lit) {
    jet.rpm += clamp(windmill - jet.rpm, -desc.decelRate * dt, desc.decelRate * dt);
  } else {
    const target = targetRpm(desc, ctl.throttle);
    // Compressor stall: fuel follows the throttle at once, air only as fast as the engine spools.
    const demand = target - jet.rpm;
    if (!jet.surging && jet.rpm < desc.surge.belowRpm && demand > desc.surge.margin) {
      jet.surging = true;
      say(jet, 'compressor stall: throttle back');
    } else if (jet.surging && demand < desc.surge.margin / 2) jet.surging = false;
    if (jet.surging) jet.rpm -= desc.surge.rpmLoss * dt;
    else {
      const up = interpTable(desc.accelRate, jet.rpm) * dt;
      jet.rpm += clamp(demand, -desc.decelRate * dt, up);
    }
    // Flame-out where the engine cannot sustain its speed at this height.
    if (jet.rpm < interpTable(desc.minStableRpm, env.h)) {
      jet.lit = false;
      jet.surging = false;
      say(jet, 'flame-out');
    }
  }
  jet.rpm = Math.max(0, jet.rpm);

  // Exhaust temperature follows engine speed; a compressor stall drives it up.
  const outside = atmosphere(env.h).temperature - 273.15;
  let egtTarget = outside;
  if (jet.lit) {
    const f = clamp((jet.rpm - desc.idleRpm) / (desc.maxRpm - desc.idleRpm), 0, 1);
    egtTarget = desc.egt.idle + (desc.egt.full - desc.egt.idle) * f * f;
  }
  if (jet.surging) jet.egt += desc.egt.surgeRise * dt;
  else jet.egt += (egtTarget - jet.egt) * Math.min(1, dt / desc.egt.lag);
  jet.overTemp = jet.egt > desc.egt.burnOut ? jet.overTemp + dt : 0;
  if (jet.overTemp > desc.egt.burnOutTime && !jet.failed) {
    jet.failed = true;
    jet.lit = false;
    jet.surging = false;
    say(jet, 'turbine burnt out: engine failed');
  }

  let thrust = jet.lit ? jetThrust(desc, jet.rpm, env.V, env.h) : 0;
  if (jet.surging) thrust *= desc.surge.thrustFactor;
  return { thrust, rpm: jet.rpm, egt: jet.egt, fuelFlow: desc.tsfc * thrust };
}
