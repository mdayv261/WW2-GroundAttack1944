// Phase 5 part C: damage to an aircraft — zones, each effect, and how damage grows over time.

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { walk } from '../../src/aircraft/common.js';
import { AIRCRAFT } from '../../src/aircraft/index.js';
import { buildModel } from '../../src/physics/aircraftModel.js';
import { createFlightState, step } from '../../src/physics/flightModel.js';
import { createControlInput } from '../../src/core/controlInput.js';
import { PROTECTION, damageZones, zoneHit, bodySegment } from '../../src/physics/damageZones.js';
import { DAMAGE_DATA, DAMAGE_RULES, applyHit, applyBurst, stepDamage, severity, damagedControls } from '../../src/physics/damage.js';
import { checkStructure } from '../../src/physics/structure.js';
import { vec } from '../../src/core/math3.js';

const doc = readFileSync(fileURLToPath(new URL('../../docs/AIRCRAFT_DATA.md', import.meta.url)), 'utf8');
const sourceIds = new Set([...doc.matchAll(/^\| (S\d+) \|/gm)].map((m) => m[1]));
const fresh = (id, opts = {}) => {
  const model = buildModel(AIRCRAFT[id]);
  return { model, state: createFlightState(model, { altitude: 1500, speed: 140, ...opts }) };
};
const never = () => 0.999; // a draw that never triggers a chance
const always = () => 0; // a draw that always triggers it

describe('damage data', () => {
  it('protection and rules are sourced or estimates with a reason', () => {
    walk({ PROTECTION, DAMAGE_DATA }, (leaf, path) => {
      expect(typeof leaf, `${path} is a bare number`).toBe('object');
      if (leaf.kind === 'sourced') expect(sourceIds.has(leaf.source), `${path}: ${leaf.source}`).toBe(true);
      if (leaf.kind === 'estimate') expect(leaf.reason.length).toBeGreaterThan(10);
    });
    for (const id of Object.keys(AIRCRAFT)) expect(PROTECTION[id], id).toBeDefined();
  });
  it('a 2 cm shell is a serious hit, a 3.7 cm or 40 mm the gravest, a .50 round light', () => {
    expect(severity(0.12, 800, 0.015)).toBeGreaterThan(0.3);
    expect(severity(0.12, 800, 0.015)).toBeLessThan(0.6);
    expect(severity(0.64, 750, 0.04)).toBe(1);
    expect(severity(0.0458, 850, 0)).toBeLessThan(0.1);
  });
});

describe('where hits land', () => {
  const upThrough = (zones, x, z = 0) => zoneHit(zones, vec(x, -5, z), vec(x, 5, z));
  it('the radials have no radiator; a shot up through the Typhoon\'s nose hits its chin radiator', () => {
    const p47 = damageZones(buildModel(AIRCRAFT.p47d30)).zones;
    const fw = damageZones(buildModel(AIRCRAFT.fw190a8)).zones;
    expect(p47.some((z) => z.zone === 'radiator')).toBe(false);
    expect(fw.some((z) => z.zone === 'radiator')).toBe(false);
    const ty = buildModel(AIRCRAFT.typhoon1b);
    expect(upThrough(damageZones(ty).zones, 0.3 * ty.length).zone).toBe('radiator');
  });
  it('a shot through the outer wing hits the wing; through the cockpit the cockpit; well wide misses', () => {
    const m = buildModel(AIRCRAFT.p47d30);
    const { zones } = damageZones(m);
    expect(upThrough(zones, 0, 5).zone).toBe('rightWing');
    expect(upThrough(zones, 0, -5).zone).toBe('leftWing');
    expect(upThrough(zones, -0.12 * m.length).zone).toBe('cockpit');
    expect(upThrough(zones, 0, 20)).toBeNull();
  });
  it('the twins\' engines are on the wings; a hit on the right nacelle names engine 1', () => {
    const m = buildModel(AIRCRAFT.mosquitofb6);
    const e = m.engines[1];
    expect(upThrough(damageZones(m).zones, e.pos.x, e.pos.z).engine).toBe(1);
  });
  it('a shell\'s path is taken relative to the moving aircraft', () => {
    const { state } = fresh('p47d30');
    // A shell rising straight up through where the aircraft is now, the aircraft moving at 140 m/s.
    const { a, b } = bodySegment(state, { x: state.pos.x, y: state.pos.y - 5, z: state.pos.z }, { x: state.pos.x, y: state.pos.y + 5, z: state.pos.z }, 1 / 120);
    expect(b.x - a.x).toBeCloseTo(-140 / 120, 1); // seen from the aircraft, the shell moves back
  });
});

describe('effects', () => {
  it('engine hits cost power; enough of them seize it, and a seized engine gives no thrust', () => {
    const { model, state } = fresh('p47d30');
    const c = createControlInput();
    c.throttle = 1;
    step(model, state, c, 1 / 120);
    const before = state.out.power;
    applyHit(state, 'engine', 0, 0.5, never);
    step(model, state, c, 1 / 120);
    expect(state.out.power).toBeLessThan(before * 0.8);
    applyHit(state, 'engine', 0, 1, never);
    applyHit(state, 'engine', 0, 1, never);
    expect(state.engines[0].seized).toBe(true);
    step(model, state, c, 1 / 120);
    expect(state.out.power).toBe(0);
  });
  it('a holed radiator: coolant runs out, the engine overheats and seizes within a minute or two', () => {
    const { model, state } = fresh('typhoon1b');
    applyHit(state, 'radiator', 0, 0.4, never);
    for (let k = 0; k < 120 * 30; k += 1) stepDamage(model, state, 1 / 120, 140, never);
    expect(state.engines[0].seized).toBeFalsy();
    for (let k = 0; k < 120 * 90; k += 1) stepDamage(model, state, 1 / 120, 140, never);
    expect(state.engines[0].seized).toBe(true);
  });
  it('a radial has no coolant to lose; its oil can run out, more slowly behind the Fw 190\'s armoured ring', () => {
    const p47 = fresh('p47d30').state;
    applyHit(p47, 'radiator', 0, 1, never);
    expect(p47.damage.engines[0].coolant).toBeNull();
    const fw = fresh('fw190a8').state;
    applyHit(p47, 'oil', 0, 1, never);
    applyHit(fw, 'oil', 0, 1, never);
    expect(fw.damage.engines[0].oilLeak).toBeLessThan(p47.damage.engines[0].oilLeak);
  });
  it('fuel leaks from an unprotected tank; a self-sealing tank (P-47) seals itself', () => {
    const { model, state } = fresh('typhoon1b');
    const m0 = state.mass;
    applyHit(state, 'fuel', null, 1, never);
    for (let k = 0; k < 120 * 20; k += 1) stepDamage(model, state, 1 / 120, 140, never);
    expect(m0 - state.mass).toBeCloseTo(DAMAGE_RULES.fuelLeak * 20, 0);
    const p = fresh('p47d30');
    applyHit(p.state, 'fuel', null, 1, never);
    for (let k = 0; k < 120 * 20; k += 1) stepDamage(p.model, p.state, 1 / 120, 140, never);
    expect(p.state.damage.fuelLeak).toBe(0);
  });
  it('a fire burns through the wing in about 45 s; a fast dive may blow it out', () => {
    const { model, state } = fresh('typhoon1b');
    applyHit(state, 'fuel', null, 1, always); // a hit that starts a fire
    expect(state.damage.fire).toBe(true);
    for (let k = 0; k < 120 * 40; k += 1) stepDamage(model, state, 1 / 120, 120, never);
    expect(state.structure.broken).toBe(false);
    for (let k = 0; k < 120 * 10; k += 1) stepDamage(model, state, 1 / 120, 120, never);
    expect(state.structure.broken).toBe(true);
    const b = fresh('typhoon1b').state;
    applyHit(b, 'fuel', null, 1, always);
    stepDamage(fresh('typhoon1b').model, b, 1 / 120, 200, always);
    expect(b.damage.fire).toBe(false);
  });
  it('a cockpit hit: about one in four kills the pilot (ending the flight), otherwise wounds him; armour may stop it', () => {
    const me = fresh('me262a1a').state; // no pilot armour found
    applyHit(me, 'cockpit', null, 0.5, always);
    expect(me.damage.killed).toBe(true);
    expect(me.crashed).toBe(true);
    const w = fresh('me262a1a').state;
    applyHit(w, 'cockpit', null, 0.5, () => 0.5);
    expect(w.damage.killed).toBe(false);
    expect(w.damage.wounded).toBeGreaterThan(0.4);
    const armoured = fresh('p47d30').state;
    applyHit(armoured, 'cockpit', null, 1, always); // stopped by the armour
    expect(armoured.damage.wounded).toBe(0);
  });
  it('tail and wing hits weaken the controls the pilot moves', () => {
    const { state } = fresh('p47d30');
    applyHit(state, 'tail', null, 1, always); // the elevator
    applyHit(state, 'rightWing', null, 1, never);
    const c = damagedControls(state, { ...createControlInput(), pitch: 1, roll: 1, yaw: 1 });
    expect(c.pitch).toBeCloseTo(1 - DAMAGE_RULES.tailLoss, 6);
    expect(c.roll).toBeCloseTo(1 - DAMAGE_RULES.aileronLoss, 6);
    expect(c.yaw).toBe(1);
  });
  it('a damaged airframe breaks at lower g; a wing can come off', () => {
    const model = { structure: { designPositive: 8, designNegative: -4, breakPositive: 12, breakNegative: -6 } };
    const s = { structure: { maxG: 1, minG: 1, overstressCount: 0, overstressed: false, broken: false }, damage: { structure: 0.8 } };
    checkStructure(model, s, 8);
    expect(s.structure.broken).toBe(true); // 12 × 0.6 = 7.2 g
    const { state } = fresh('p47d30');
    applyHit(state, 'leftWing', null, 1, always);
    expect(state.structure.broken).toBe(true);
  });
  it('the aircraft\'s own bomb burst damages its parts and airframe', () => {
    const { state } = fresh('p47d30');
    applyBurst(state, 0.5, never);
    expect(state.damage.structure).toBeGreaterThan(0.25);
  });
  it('an undamaged aircraft flies exactly as before (the validation is untouched)', () => {
    const a = fresh('fw190a8');
    const b = fresh('fw190a8');
    b.state.damage = null;
    const c = createControlInput();
    for (let k = 0; k < 240; k += 1) { step(a.model, a.state, c, 1 / 120); step(b.model, b.state, c, 1 / 120); }
    expect(a.state.pos.x).toBeCloseTo(b.state.pos.x, 9);
    expect(a.state.vel.y).toBeCloseTo(b.state.vel.y, 9);
  });
});
