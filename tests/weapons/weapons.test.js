// Phase 5 part A: weapon data traceable; ballistics against the period firing tables; rockets and
// bombs; guns firing at their rate with their ammunition; harmonisation; stores' mass and drag.

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { walk, unwrap } from '../../src/aircraft/common.js';
import { GUNS, ROCKETS, BOMBS, FUZES, SIGHTS, roundOf } from '../../src/weapons/weaponData.js';
import { ARMAMENT } from '../../src/aircraft/armament.js';
import { flyTo, stepProjectile } from '../../src/weapons/ballistics.js';
import { createArmament, loadStores, fireGuns, releaseBombs, fireRockets, jettison, ammunition, storeLoad, loadoutsFor } from '../../src/weapons/armament.js';
import { createProjectiles, spawn, stepProjectiles } from '../../src/weapons/projectiles.js';
import { AIRCRAFT } from '../../src/aircraft/index.js';
import { buildModel } from '../../src/physics/aircraftModel.js';
import { createFlightState } from '../../src/physics/flightModel.js';
import { levelSpeed } from '../../src/physics/performance.js';
import { rotate, vec } from '../../src/core/math3.js';
import { UNIT } from '../../src/core/units.js';

const doc = readFileSync(fileURLToPath(new URL('../../docs/AIRCRAFT_DATA.md', import.meta.url)), 'utf8');
const sourceIds = new Set([...doc.matchAll(/^\| (S\d+) \|/gm)].map((m) => m[1]));
const traceable = (data) => walk(data, (leaf, path) => {
  expect(typeof leaf, `${path} is a bare number`).toBe('object');
  if (leaf.kind === 'sourced') expect(sourceIds.has(leaf.source), `${path}: unknown source ${leaf.source}`).toBe(true);
  if (leaf.kind === 'estimate') expect(leaf.reason.length, path).toBeGreaterThan(10);
});

describe('weapon data', () => {
  it('every gun, rocket, bomb, fuze and sight value is sourced or an estimate with a reason', () => {
    for (const d of [GUNS, ROCKETS, BOMBS, FUZES, SIGHTS]) traceable(d);
  });
  it.each(Object.keys(ARMAMENT))('%s: armament traceable; every gun and store type exists', (id) => {
    traceable(ARMAMENT[id]);
    const a = unwrap(ARMAMENT[id]);
    for (const g of a.guns) expect(GUNS[g.type], g.type).toBeDefined();
    for (const l of Object.values(a.loadouts)) {
      for (const s of l.stations) expect((s.store === 'bomb' ? BOMBS : ROCKETS)[s.type], s.type).toBeDefined();
      for (const g of l.guns ?? []) expect(GUNS[g.type]).toBeDefined();
    }
    expect(AIRCRAFT[id]).toBeDefined();
  });
});

describe('ballistics against the Rechlin firing tables (S21)', () => {
  // [gun, range m, time s, speed m/s, drop m]
  const table = [
    ['mg151', 400, 0.712, 415, 2.05], ['mg151', 1000, 2.834, 234, 28.44],
    ['mk108', 400, 0.982, 331, 4.16], ['mk108', 1000, 3.424, 201, 44.0],
    ['mg131', 600, 1.22, 337, null], ['mg131', 1000, 2.56, 272, null],
  ];
  it.each(table)('%s at %i m: time, speed and drop within 10%%', (gun, x, t, v, drop) => {
    const w = unwrap(GUNS[gun]);
    const r = flyTo(roundOf(w, 'gun'), w.velocity, x);
    expect(Math.abs(r.t / t - 1)).toBeLessThan(0.1);
    expect(Math.abs(r.v / v - 1)).toBeLessThan(0.1);
    if (drop) expect(Math.abs(r.drop / drop - 1)).toBeLessThan(0.1);
  });
  it('a .50 round keeps more speed than the MK 108 mine shell, which drops most', () => {
    const at = (gun) => { const w = unwrap(GUNS[gun]); return flyTo(roundOf(w, 'gun'), w.velocity, 600); };
    expect(at('browning50').v).toBeGreaterThan(at('mk108').v);
    expect(at('mk108').drop).toBeGreaterThan(at('browning50').drop * 2);
  });
});

describe('rockets and bombs', () => {
  it.each([['rp3', 230], ['m8', 850 * UNIT.FT]])('%s gains about its sourced speed over its motor burn', (type, gain) => {
    const w = unwrap(ROCKETS[type]);
    const p = { pos: vec(0, 1000, 0), vel: vec(150, 0, 0), round: roundOf(w, 'rocket'), age: 0 };
    while (p.age < w.burn) stepProjectile(p, 1 / 1000);
    expect(Math.abs((p.vel.x - 150) / gain - 1)).toBeLessThan(0.1);
  });
  it('a 500 lb bomb dropped level from 1,000 m falls for about 14-15 s (nearly a vacuum fall)', () => {
    const p = { pos: vec(0, 1000, 0), vel: vec(120, 0, 0), round: roundOf(unwrap(BOMBS.anm64), 'bomb'), age: 0 };
    while (p.pos.y > 0) stepProjectile(p, 1 / 200);
    expect(p.age).toBeGreaterThan(Math.sqrt(2000 / 9.81));
    expect(p.age).toBeLessThan(Math.sqrt(2000 / 9.81) * 1.08);
  });
  it('an armed bomb explodes after its fuze delay; a jettisoned one does not', () => {
    const world = createProjectiles();
    const round = roundOf(unwrap(BOMBS.sc250), 'bomb');
    spawn(world, { kind: 'bomb', type: 'sc250', round, pos: vec(0, 20, 0), vel: vec(100, 0, 0), armed: true, fuzeDelay: 1, life: 60 });
    spawn(world, { kind: 'bomb', type: 'sc250', round, pos: vec(50, 20, 0), vel: vec(100, 0, 0), armed: false, life: 60 });
    const seen = [];
    for (let k = 0; k < 120 * 5; k += 1) { stepProjectiles(world, 1 / 120, null); seen.push(...world.events.map((e) => ({ ...e, t: k / 120 }))); }
    const impacts = seen.filter((e) => e.type === 'impact');
    const blasts = seen.filter((e) => e.type === 'explosion');
    expect(impacts).toHaveLength(2);
    expect(blasts).toHaveLength(1);
    expect(blasts[0].t - impacts[0].t).toBeCloseTo(1, 1);
    expect(blasts[0].filling).toBeCloseTo(130, 0);
  });
});

describe('guns', () => {
  const setup = (id, loadout = 'clean') => {
    const model = buildModel(AIRCRAFT[id]);
    const state = createFlightState(model, { altitude: 1000, speed: 150 });
    const arm = createArmament(model, id, loadout);
    loadStores(arm, state, model);
    return { model, state, arm };
  };
  it('the P-47 fires eight .50s at their rate, and runs dry at 425 rounds a gun', () => {
    const { state, arm } = setup('p47d30');
    const shots = [];
    fireGuns(arm, state, { mg: true, cannon: false }, 1, (p) => shots.push(p));
    expect(shots.length).toBeGreaterThan(8 * 13 * 0.95);
    expect(shots.length).toBeLessThan(8 * 14 * 1.05);
    for (let k = 0; k < 60; k += 1) fireGuns(arm, state, { mg: true, cannon: false }, 1, () => {});
    expect(ammunition(arm).mg).toBe(0);
  });
  it('triggers: the Fw 190 machine guns on the trigger, cannon on the thumb button', () => {
    const { state, arm } = setup('fw190a8');
    const shots = [];
    fireGuns(arm, state, { mg: true, cannon: false }, 0.5, (p) => shots.push(p));
    expect(new Set(shots.map((s) => s.type))).toEqual(new Set(['mg131']));
    shots.length = 0;
    fireGuns(arm, state, { mg: false, cannon: true }, 0.5, (p) => shots.push(p));
    expect(new Set(shots.map((s) => s.type))).toEqual(new Set(['mg151']));
  });
  it("rounds leave at muzzle velocity plus the aircraft's own, along the gun", () => {
    const { state, arm } = setup('me262a1a');
    const shots = [];
    fireGuns(arm, state, { mg: false, cannon: true }, 0.01, (p) => shots.push(p));
    const fwd = rotate(state.q, vec(1, 0, 0));
    const along = (shots[0].vel.x * fwd.x + shots[0].vel.y * fwd.y + shots[0].vel.z * fwd.z);
    expect(along).toBeCloseTo(150 + 500, -1);
  });
  it('harmonised wing guns cross the sight line at 300 m; nose guns run parallel to it', () => {
    const { arm } = setup('p47d30');
    for (const g of arm.guns) {
      const t = (300 - arm.eye.x + g.pos.x) / g.dir.x; // distance along the gun to 300 m ahead of the eye
      expect(Math.abs(g.pos.z + g.dir.z * t - arm.eye.z)).toBeLessThan(0.05);
    }
    const nose = setup('p38j25').arm;
    for (const g of nose.guns) expect(g.dir).toEqual(vec(1, 0, 0));
  });
});

describe('stores', () => {
  const model = buildModel(AIRCRAFT.typhoon1b);
  const fresh = (loadout) => {
    const state = createFlightState(model, { altitude: 1000, speed: 150 });
    const arm = createArmament(model, 'typhoon1b', loadout);
    const before = state.mass;
    loadStores(arm, state, model);
    return { state, arm, before };
  };
  it('every aircraft offers its loadouts; the Me 262 guns only', () => {
    expect(loadoutsFor('typhoon1b').map((l) => l.id)).toEqual(['clean', 'bombs500', 'bombs1000', 'rockets']);
    expect(loadoutsFor('me262a1a')).toHaveLength(1);
  });
  it('two 1,000 lb bombs add their mass and drag; releasing them takes both away', () => {
    const { state, arm, before } = fresh('bombs1000');
    expect(state.mass - before).toBeCloseTo(2 * 1021 * UNIT.LB, 0);
    expect(state.storeDragArea).toBeGreaterThan(0.05);
    const world = createProjectiles();
    expect(releaseBombs(arm, state, (p) => spawn(world, p))).toBe(2);
    expect(state.mass).toBeCloseTo(before, 6);
    expect(state.storeDragArea).toBe(0);
  });
  it('rockets go in pairs, outboard first, or all at once; the rails stay (S24)', () => {
    const { state, arm } = fresh('rockets');
    const world = createProjectiles();
    expect(fireRockets(arm, state, (p) => spawn(world, p))).toBe(2);
    expect(world.list.map((p) => Math.abs(p.pos.z - state.pos.z)).every((d) => d > 0)).toBe(true);
    expect(ammunition(arm).rockets).toBe(6);
    expect(fireRockets(arm, state, (p) => spawn(world, p), true)).toBe(6);
    expect(ammunition(arm).rockets).toBe(0);
    expect(storeLoad(arm).drag).toBeCloseTo(arm.rails.drag, 6);
  });
  it('jettison drops bombs unarmed and the M8 launchers with their rockets; RP-3s stay (S57)', () => {
    const { state, arm } = fresh('rockets');
    expect(jettison(arm, state, () => null)).toEqual({ bombs: 0, launchers: 0 });
    expect(ammunition(arm).rockets).toBe(8);
    const p47 = buildModel(AIRCRAFT.p47d30);
    const s = createFlightState(p47, { altitude: 1000, speed: 150 });
    const a = createArmament(p47, 'p47d30', 'rockets');
    const before = s.mass;
    loadStores(a, s, p47);
    expect(jettison(a, s, () => null)).toEqual({ bombs: 2, launchers: 2 });
    expect(s.mass).toBeCloseTo(before, 6);
    expect(s.storeDragArea).toBe(0);
  });
  it('the RP-3 installation costs the Typhoon about 38 mph at top speed (S24), within 10 mph', () => {
    const h = 5800;
    const clean = levelSpeed(model, h, model.mass.reference, 'combat', []);
    const loaded = { ...model, stores: { ...model.stores, rp: { dragArea: storeLoad(fresh('rockets').arm).drag } } };
    const withRockets = levelSpeed(loaded, h, model.mass.reference, 'combat', ['rp']);
    expect(Math.abs((clean - withRockets) / UNIT.MPH - 38)).toBeLessThan(10);
  });
});
