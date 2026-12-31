// Phase 6 part A: AI skill data, gunnery, the same controls as the player, hits never on the
// shooter, and the exit check in miniature (Ace beats Novice in most runs).

import { describe, it, expect } from 'vitest';
import { walk } from '../../src/aircraft/common.js';
import { AI_SKILL_DATA } from '../../src/ai/aiSkill.js';
import { aimAt, shouldFire, mainGun } from '../../src/ai/gunnery.js';
import { createAiPilot, aiStep } from '../../src/ai/aiPilot.js';
import { runDuel } from '../../src/ai/duel.js';
import { aircraftTestFor } from '../../src/aircraftDamage.js';
import { AIRCRAFT } from '../../src/aircraft/index.js';
import { buildModel } from '../../src/physics/aircraftModel.js';
import { createFlightState } from '../../src/physics/flightModel.js';
import { createControlInput } from '../../src/core/controlInput.js';
import { createArmament } from '../../src/weapons/armament.js';

describe('AI skill', () => {
  it('every skill figure is an estimate with a reason (game design, D63)', () => {
    walk(AI_SKILL_DATA, (leaf, path) => {
      expect(typeof leaf, path).toBe('object');
      expect(leaf.kind, path).toBe('estimate');
      expect(leaf.reason.length).toBeGreaterThan(10);
    });
  });
  it('an Ace reacts faster, aims better, holds fire closer and looks behind more often than a Novice', () => {
    const n = AI_SKILL_DATA.Novice;
    const a = AI_SKILL_DATA.Ace;
    expect(a.reaction.value).toBeLessThan(n.reaction.value);
    expect(a.aimError.value).toBeLessThan(n.aimError.value);
    expect(a.fireRange.value).toBeLessThan(n.fireRange.value);
    expect(a.checkSix.value).toBeLessThan(n.checkSix.value);
  });
});

describe('gunnery', () => {
  const shooter = { pos: { x: 0, y: 1000, z: 0 }, vel: { x: 0, y: 0, z: -150 } };
  const target = { pos: { x: 0, y: 1000, z: -300 }, vel: { x: 120, y: 0, z: -150 } }; // crossing left to right
  it('leads a crossing target and aims up for the drop', () => {
    const full = aimAt(shooter, target, 'browning50', 1);
    expect(full.dir.x).toBeGreaterThan(0.05);
    expect(full.dir.y).toBeGreaterThan(0);
    const half = aimAt(shooter, target, 'browning50', 0.3);
    expect(half.dir.x).toBeLessThan(full.dir.x);
  });
  it('does not fire beyond its range or off the nose', () => {
    const model = buildModel(AIRCRAFT.fw190a8);
    const s = createFlightState(model, { altitude: 1000, heading: 0 });
    expect(shouldFire(s, { range: 900, dir: { x: 0, y: 0, z: -1 } }, 400, 0.005)).toBe(false);
    expect(shouldFire(s, { range: 300, dir: { x: 0, y: 0, z: -1 } }, 400, 0.005)).toBe(true);
    expect(shouldFire(s, { range: 300, dir: { x: 1, y: 0, z: 0 } }, 400, 0.005)).toBe(false);
  });
  it('the main gun is the one with most barrels', () => {
    expect(mainGun(createArmament(buildModel(AIRCRAFT.p47d30), 'p47d30'))).toBe('browning50');
  });
});

describe('same rules as the player', () => {
  it('the AI moves only the controls a pilot has (ControlInput)', () => {
    const model = buildModel(AIRCRAFT.bf109g6);
    const arm = createArmament(model, 'bf109g6');
    const me = { id: 'a', model, state: createFlightState(model, { altitude: 2000 }), arm, side: 'German' };
    const other = { id: 'b', state: createFlightState(buildModel(AIRCRAFT.p47d30), { altitude: 2000, z: -800 }), side: 'Allied' };
    const c = aiStep(createAiPilot(model, arm, 'Ace'), me, [me, other], () => 0, 1 / 120, () => 0.5);
    // The ControlInput, plus the buttons a player presses for bombs and jettison.
    const allowed = new Set([...Object.keys(createControlInput()), 'release', 'jettison']);
    for (const k of Object.keys(c)) expect(allowed.has(k), k).toBe(true);
  });
  it('a round never strikes the aircraft that fired it', () => {
    const model = buildModel(AIRCRAFT.p47d30);
    const a = { id: 'a', state: createFlightState(model, { altitude: 1000 }) };
    const test = aircraftTestFor([a], 1 / 120);
    const from = { x: a.state.pos.x, y: a.state.pos.y - 5, z: a.state.pos.z };
    const to = { x: a.state.pos.x, y: a.state.pos.y + 5, z: a.state.pos.z };
    expect(test(from, to, { owner: 'a' })).toBeNull();
    expect(test(from, to, { owner: 'b' })?.aircraft).toBe(a);
  });
});

describe('the exit check in miniature: Ace beats Novice in most runs', () => {
  it.each([['fw190a8', 'fw190a8'], ['typhoon1b', 'fw190a8'], ['p47d30', 'fw190a8']])('Ace %s against Novice %s', (a, b) => {
    let aceWins = 0;
    let aceLosses = 0;
    for (let k = 0; k < 6; k += 1) {
      const r = runDuel({ type: a, skill: 'Ace' }, { type: b, skill: 'Novice' }, { seed: k + 1, seconds: 300 });
      if (r.winner === 'a') aceWins += 1;
      if (r.winner === 'b') aceLosses += 1;
    }
    expect(aceWins).toBeGreaterThan(3);
    expect(aceLosses).toBeLessThanOrEqual(1);
  }, 30000);
});
