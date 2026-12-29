// Jumo 004 B jet engine (src/physics/jet.js): thrust laws from the RAE report (S18) and the handling
// rules of the pilot's handbook (S47): slow spool-up, compressor stall, flame-out, relight limits.

import { describe, it, expect } from 'vitest';
import { AIRCRAFT } from '../../src/aircraft/index.js';
import { buildModel } from '../../src/physics/aircraftModel.js';
import { createJet, jetStep, jetThrust, heightExponent, targetRpm } from '../../src/physics/jet.js';
import { atmosphere, SEA_LEVEL } from '../../src/physics/atmosphere.js';
import { UNIT } from '../../src/core/units.js';

const model = buildModel(AIRCRAFT.me262a1a);
const desc = model.engine;
const DT = 1 / 120;
const AIR = { V: 120, ias: 120, h: 1000, onGround: false };

/** Run one engine for `seconds`; `throttle` may be a number or a function of (t, jet). */
function run(jet, throttle, seconds, env = AIR, ctl = {}) {
  let out;
  for (let i = 0; i < seconds / DT; i += 1) {
    const th = typeof throttle === 'function' ? throttle(i * DT, jet) : throttle;
    out = jetStep(jet, { throttle: th, run: true, start: 0, ...ctl }, env, DT);
  }
  return out;
}
/** A careful pilot: throttle only 1,000 rpm ahead of the engine (S47). */
const careful = (t, jet) => Math.min(1, (jet.rpm + 1000 - desc.idleRpm) / (desc.maxRpm - desc.idleRpm));

describe('Jumo 004 B thrust (S18, S33)', () => {
  it('gives the sourced static thrust at 8,700 rpm at sea level', () => {
    expect(jetThrust(desc, 8700, 0, 0) / UNIT.LBF).toBeCloseTo(1980, 0);
  });
  it('falls with height as pressure / temperature^n, n = 1.4 in the climb and 2 at top speed', () => {
    expect(heightExponent(desc, 290 * UNIT.MPH)).toBeCloseTo(1.4, 6);
    expect(heightExponent(desc, 530 * UNIT.MPH)).toBeCloseTo(2, 6);
    const V = 530 * UNIT.MPH;
    const a = atmosphere(7000);
    const law = (a.pressure / SEA_LEVEL.pressure) / (a.temperature / SEA_LEVEL.temperature) ** 2;
    // The same true speed is a higher Mach number high up; take the speed effect out.
    const sf = (M) => 1 - desc.speedLoss * M + desc.speedLoss * M * M;
    const speedRatio = sf(V / a.speedOfSound) / sf(V / atmosphere(0).speedOfSound);
    expect(jetThrust(desc, 8700, V, 7000) / jetThrust(desc, 8700, V, 0) / speedRatio).toBeCloseTo(law, 6);
  });
  it('gives almost no thrust at idle', () => {
    expect(jetThrust(desc, desc.idleRpm, 0, 0)).toBeLessThan(0.05 * jetThrust(desc, 8700, 0, 0));
  });
});

describe('Jumo 004 B handling (S47)', () => {
  it('spools up slowly: idle to full takes 8 to 20 s with careful throttle handling', () => {
    const jet = createJet(desc);
    jet.rpm = desc.idleRpm;
    let t = 0;
    while (jet.rpm < 0.99 * desc.maxRpm && t < 40) { run(jet, careful, 0.1); t += 0.1; }
    expect(jet.surging).toBe(false);
    expect(t).toBeGreaterThan(8);
    expect(t).toBeLessThan(20);
  });
  it('slamming the throttle open below 7,000 rpm stalls the compressor; throttling back clears it', () => {
    const jet = createJet(desc);
    jet.rpm = desc.idleRpm;
    jet.egt = desc.egt.idle;
    const out = run(jet, 1, 0.5);
    expect(jet.surging).toBe(true);
    expect(out.thrust).toBeLessThan(0.5 * jetThrust(desc, jet.rpm, AIR.V, AIR.h));
    expect(jet.egt).toBeGreaterThan(desc.egt.idle + 20);
    run(jet, 0, 1);
    expect(jet.surging).toBe(false);
    expect(jet.lit).toBe(true);
  });
  it('held in a compressor stall, the exhaust overheats and the turbine burns out', () => {
    const jet = createJet(desc);
    jet.rpm = 6500;
    run(jet, 1, 0.1);
    expect(jet.surging).toBe(true);
    // Hold the throttle open: the stall continues and the temperature climbs past the burn-out point.
    run(jet, 1, 15);
    expect(jet.failed).toBe(true);
    expect(jet.lit).toBe(false);
  });
  it('above 7,000 rpm the throttle can be opened quickly', () => {
    const jet = createJet(desc);
    jet.rpm = 7200;
    run(jet, 1, 3);
    expect(jet.surging).toBe(false);
    expect(jet.rpm).toBeGreaterThan(8600);
  });
  it('closing the throttle high up flames out the engine; low down it idles', () => {
    const high = createJet(desc);
    run(high, 0, 30, { ...AIR, h: 10000 });
    expect(high.lit).toBe(false);
    const low = createJet(desc);
    run(low, 0, 30, { ...AIR, h: 1000 });
    expect(low.lit).toBe(true);
    expect(low.rpm).toBeCloseTo(desc.idleRpm, -1);
  });
  it('relights only below 4 km and near 300 km/h', () => {
    const tooHigh = createJet(desc);
    tooHigh.lit = false;
    run(tooHigh, 0.2, 1, { V: 85, ias: 85, h: 6000, onGround: false }, { start: 1 });
    expect(tooHigh.starting).toBe(false);
    expect(tooHigh.message).toMatch(/too high/);
    const tooFast = createJet(desc);
    tooFast.lit = false;
    run(tooFast, 0.2, 1, { V: 150, ias: 150, h: 2000, onGround: false }, { start: 1 });
    expect(tooFast.starting).toBe(false);
    const good = createJet(desc);
    good.lit = false;
    good.rpm = 1000;
    run(good, 0, 30, { V: 300 * UNIT.KMH, ias: 300 * UNIT.KMH, h: 3000, onGround: false }, { start: 1 }); // relight at idle
    expect(good.lit).toBe(true);
    expect(good.rpm).toBeCloseTo(desc.idleRpm, -1); // running up to idle
  });
  it('the pilot can stop an engine, and start it again on the ground', () => {
    const jet = createJet(desc);
    jet.rpm = desc.idleRpm;
    run(jet, 0, 2, { V: 0, ias: 0, h: 0, onGround: true }, { run: false });
    expect(jet.lit).toBe(false);
    run(jet, 0, 40, { V: 0, ias: 0, h: 0, onGround: true }, { run: true, start: 1 });
    expect(jet.lit).toBe(true);
    expect(jet.rpm).toBeCloseTo(targetRpm(desc, 0), -1);
  });
});
