// Supercharged (or turbocharged) piston engine.
//
// Each power rating (continuous, climb-and-combat, emergency, boost such as MW 50) is a table of
// shaft power against height, taken from the engine's data sheet, up to its full-throttle height.
// Below that height the supercharger holds the rated boost, so power follows the table. Above it
// the throttle is fully open and power falls with the density of the air reaching the engine.
//
// Ram effect: at speed, air is rammed into the intake, raising its pressure. The engine "feels" a
// lower height, which is why the best speed occurs a little above the static full-throttle height.

import { atmosphere, pressureAltitude, densityOf } from './atmosphere.js';
import { interpTable } from '../core/math3.js';
import { POWER } from '../core/controlInput.js';

/** Power (W) of one rating at true height h (m) and flight dynamic pressure q (Pa). */
export function ratingPower(rating, h, q, ramRecovery, lapse) {
  const air = atmosphere(h);
  const pIntake = air.pressure + ramRecovery * q;
  const hEff = pressureAltitude(pIntake); // the height the supercharger feels
  const table = rating.power; // [[height m, power W], ...] ascending, last row = full-throttle height
  const [hFth, pFth] = table[table.length - 1];
  if (hEff <= hFth) return interpTable(table, hEff);
  // Above full-throttle height: power falls with intake air density, to the power `lapse`.
  const fth = atmosphere(hFth);
  const rhoIntake = densityOf(pIntake, air.temperature);
  return pFth * (rhoIntake / fth.density) ** (lapse ?? 1);
}

/** Create the engine state for an engine description from an aircraft file. */
export function createEngine(desc) {
  return {
    desc,
    powerLevelUsed: POWER.NORMAL,
    // Seconds of the current continuous use, and in total, for each limited rating.
    timers: Object.fromEntries(Object.keys(desc.ratings).map((k) => [k, { run: 0, total: 0, uses: 0 }])),
    lastRating: 'combat',
  };
}

/** Which rating the pilot's controls ask for, falling back if a timer has run out. */
export function selectRating(engine, controls) {
  return requestedRatings(engine.desc, controls).find((name) => isAvailable(engine, name)) ?? 'combat';
}

/** Ratings the controls ask for, best first, ending with climb-and-combat. */
function requestedRatings(desc, controls) {
  const wanted = [];
  if (controls.throttle >= 0.98) {
    if (controls.powerLevel >= POWER.BOOST && desc.ratings.boost) wanted.push('boost');
    if (controls.powerLevel >= POWER.EMERGENCY && desc.ratings.emergency) wanted.push('emergency');
  }
  wanted.push('combat');
  return wanted;
}

function isAvailable(engine, name) {
  const limit = engine.desc.ratings[name].limit;
  if (!limit) return true;
  const t = engine.timers[name];
  if (limit.totalSeconds !== undefined && t.total >= limit.totalSeconds) return false;
  if (limit.uses !== undefined && t.uses >= limit.uses && t.run === 0) return false; // no uses left
  return limit.runSeconds === undefined || t.run < limit.runSeconds;
}

/**
 * Advance the engine by dt and return the shaft power (W) and the rating in use.
 * Throttle below full scales the climb-and-combat power down towards idle.
 */
export function engineStep(engine, controls, h, q, dt) {
  const { desc } = engine;
  const name = selectRating(engine, controls);
  const requested = requestedRatings(desc, controls);
  // Timers. A run counts as one use. When a run's time is up the rating stays unavailable until
  // the pilot switches it off; only then can the next use begin.
  for (const [key, t] of Object.entries(engine.timers)) {
    if (dt <= 0) break; // a look-up without time passing (validation solver) changes nothing
    if (key === name && desc.ratings[key].limit) {
      if (t.run === 0) t.uses += 1;
      t.run += dt;
      t.total += dt;
    } else if (!requested.includes(key)) t.run = 0;
  }
  engine.lastRating = name;
  const full = ratingPower(desc.ratings[name], h, q, desc.ramRecovery, desc.lapse);
  const idle = desc.idleFraction * ratingPower(desc.ratings.combat, h, q, desc.ramRecovery, desc.lapse);
  const power = name === 'combat' ? idle + Math.max(0, controls.throttle) * (full - idle) : full;
  return { power, rating: name, rpm: desc.ratings[name].rpm };
}

/** Seconds left on the current limited rating, or null if unlimited. */
export function timeLeft(engine, name = engine.lastRating) {
  const limit = engine.desc.ratings?.[name]?.limit;
  if (!limit) return null;
  const t = engine.timers[name];
  const left = [];
  if (limit.runSeconds !== undefined) left.push(limit.runSeconds - t.run);
  if (limit.totalSeconds !== undefined) left.push(limit.totalSeconds - t.total);
  return Math.max(0, Math.min(...left));
}

/**
 * Manifold (boost) pressure, Pa absolute, for the boost gauge. The rating's sourced boost is
 * held up to its full-throttle height; above it, boost falls with the intake pressure. Below
 * full throttle it moves between idle and the rated boost with the throttle.
 */
export function manifoldPressure(engine, controls, h, q) {
  const { desc } = engine;
  const rating = desc.ratings[engine.lastRating] ?? desc.ratings.combat;
  const rated = rating.boost ?? desc.ratings.combat.boost;
  if (!rated) return null;
  const table = rating.power;
  const hFth = table[table.length - 1][0];
  const pIntake = atmosphere(h).pressure + desc.ramRecovery * q;
  const pFth = atmosphere(hFth).pressure;
  const full = pressureAltitude(pIntake) <= hFth ? rated : rated * (pIntake / pFth);
  if (engine.lastRating !== 'combat') return full;
  return desc.idleManifold + Math.max(0, Math.min(1, controls.throttle)) * (full - desc.idleManifold);
}
