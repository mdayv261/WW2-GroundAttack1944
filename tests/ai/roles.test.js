// Phase 6 part B (D65): the sun's place, seeing into its glare, the fighter-bomber's attack (bombs,
// rockets and guns on the target), stores dropped when bounced, the interceptor's climb before his
// bounce, the Me 262 keeping its speed, the wingman on his leader, and the flak choosing its target.

import { describe, it, expect } from 'vitest';
import { declination, sunPosition, SUN, SUN_TIME_DATA } from '../../src/world/sun.js';
import { sees } from '../../src/ai/perception.js';
import { predictImpact, weaponOf } from '../../src/ai/attacker.js';
import { interceptorPlan, damageScore } from '../../src/ai/roles.js';
import { makeAiAircraft, stepAiAircraft } from '../../src/ai/flight.js';
import { runSortie } from '../../src/ai/sortie.js';
import { seeded } from '../../src/ai/duel.js';
import { stepFlak } from '../../src/flak/flak.js';
import { createTarget } from '../../src/targets/damage.js';
import { createProjectiles, spawn, stepProjectiles } from '../../src/weapons/projectiles.js';
import { BOMBS, roundOf } from '../../src/weapons/weaponData.js';
import { unwrap, walk } from '../../src/aircraft/common.js';
import { attackLoadout, defaultRole } from '../../src/airCombat.js';

const DEG = 180 / Math.PI;
const fly = (list, seconds, rand = seeded(1), each = () => {}) => {
  const world = createProjectiles();
  for (let k = 0; k < seconds * 120; k += 1) {
    for (const a of list) stepAiAircraft(a, list, () => 0, 1 / 120, rand, (p) => spawn(world, p));
    stepProjectiles(world, 1 / 120, null);
    each(k / 120);
  }
};

describe('the sun (S86, S87)', () => {
  it('stands about 23.4° north at midsummer and 23.4° south at midwinter', () => {
    expect(declination(171) * DEG).toBeCloseTo(23.4, 0);
    expect(declination(354) * DEG).toBeCloseTo(-23.4, 0);
  });
  it('on 15 July 1944 at 15:00 local time it is high in the south-south-west over northern France', () => {
    const p = sunPosition(48.6, 1.75, 196, 13);
    expect(p.elevation * DEG).toBeGreaterThan(55);
    expect(p.elevation * DEG).toBeLessThan(63);
    expect(p.azimuth * DEG).toBeGreaterThan(200);
    expect(p.azimuth * DEG).toBeLessThan(225);
    expect(Math.hypot(SUN.x, SUN.y, SUN.z)).toBeCloseTo(1, 6);
    expect(SUN.x).toBeLessThan(0); // west
    expect(SUN.z).toBeGreaterThan(0); // south (+Z)
  });
  it('every time setting is traced', () => {
    walk(SUN_TIME_DATA, (leaf, path) => expect(['sourced', 'estimate'], path).toContain(leaf.kind));
  });
});

describe('seeing into the sun', () => {
  const me = { pos: { x: 0, y: 1000, z: 0 }, q: { x: 0, y: 0, z: 0, w: 1 } };
  const at = (d) => ({ state: { pos: { x: SUN.x * d, y: 1000 + SUN.y * d, z: SUN.z * d } } });
  it('an aircraft in the glare is lost beyond the pilot’s sun range and seen inside it', () => {
    expect(sees(me, at(2000), true, 600)).toBe(false); // a Novice
    expect(sees(me, at(2000), true, 3000)).toBe(true); // an Ace
    expect(sees(me, at(400), true, 600)).toBe(true);
  });
});

describe('fighter-bomber attack', () => {
  it('a falling bomb’s predicted impact matches where it actually lands', () => {
    const round = roundOf(unwrap(BOMBS.anm64), 'bomb');
    const pos = { x: 0, y: 1000, z: 0 };
    const vel = { x: 150, y: -100, z: 0 };
    const hit = predictImpact(round, pos, vel, 0, 1 / 120);
    const world = createProjectiles();
    spawn(world, { kind: 'bomb', type: 'anm64', round, pos, vel, armed: false, life: 60 });
    let at = null;
    for (let k = 0; k < 120 * 60 && !at; k += 1) { stepProjectiles(world, 1 / 120, null); at = world.events.find((e) => e.type === 'impact')?.pos ?? null; }
    expect(Math.hypot(at.x - hit.x, at.z - hit.z)).toBeLessThan(2);
  });
  it('an Ace puts his bombs and rockets on the target, then heads home', () => {
    for (const [type, loadout] of [['p47d30', 'bombs500'], ['typhoon1b', 'rockets']]) {
      const r = runSortie([{ type, skill: 'Ace', loadout }], [], { seed: 1, seconds: 200 });
      expect(r.impacts.length, type).toBeGreaterThan(0);
      expect(r.onTarget / r.impacts.length, type).toBeGreaterThan(0.5);
      expect(r.aircraft[0].mode, type).toBe('home');
      expect(r.attackersDown, type).toBe(0);
    }
  });
  it('an Ace’s weapons fall closer to the target than a Novice’s', () => {
    const median = (skill) => {
      const all = [];
      for (let seed = 1; seed <= 4; seed += 1) all.push(...runSortie([{ type: 'typhoon1b', skill, loadout: 'rockets' }], [], { seed, seconds: 200 }).impacts);
      all.sort((a, b) => a - b);
      return all[Math.floor(all.length / 2)];
    };
    expect(median('Ace')).toBeLessThan(median('Novice'));
  });
  it('with guns only he strafes the target, firing on each pass', () => {
    const a = makeAiAircraft({ id: 'A', side: 'Allied', type: 'p47d30', skill: 'Regular', loadout: 'clean', x: 0, z: 9000, altitude: 1500, heading: 0, pilot: { role: 'attacker', homeHeading: Math.PI, groundTarget: () => ({ pos: { x: 0, y: 0, z: 0 } }) } });
    let lowest = Infinity;
    fly([a], 240, seeded(2), () => { lowest = Math.min(lowest, a.state.pos.y); });
    expect(a.rounds).toBeGreaterThan(50);
    expect(a.state.crashed).toBe(false);
    expect(lowest).toBeLessThan(250); // down low for the strafing run
  });
  it('the weapon follows the loadout, and guns-only aircraft strafe only a few passes', () => {
    const arm = { stations: [], launchers: [], guns: [{ trigger: 'mg', rounds: 100 }] };
    expect(weaponOf(arm, 0)).toBe('guns');
    expect(weaponOf(arm, 3)).toBe(null);
    expect(weaponOf({ ...arm, stations: [{ store: 'bomb', gone: true }] }, 0)).toBe(null); // bombs gone: home
  });
  it('a fighter-bomber jumped by a fighter drops his stores and heads home', () => {
    for (const loadout of ['bombs500', 'rockets']) { // (RP-3s cannot be jettisoned: they are fired off, S57)
      const t = makeAiAircraft({ id: 'T', side: 'Allied', type: 'typhoon1b', skill: 'Regular', loadout, x: 0, z: 12000, altitude: 2000, heading: 0, pilot: { role: 'attacker', homeHeading: Math.PI, groundTarget: () => ({ pos: { x: 0, y: 0, z: 0 } }) } });
      const f = makeAiAircraft({ id: 'F', side: 'German', type: 'fw190a8', skill: 'Ace', x: 0, z: 12900, altitude: 2050, heading: 0, pilot: { role: 'fighter' } });
      fly([t, f], 8, seeded(1));
      expect(t.jettisoned, loadout).toBe(true);
      expect(t.arm.stations.every((s) => s.gone), loadout).toBe(true);
      expect(t.pilot.wasAttacker, loadout).toBe(true);
    }
  });
  it('the opponents’ usual roles and loadouts', () => {
    expect(defaultRole('German')).toBe('attacker');
    expect(defaultRole('Allied')).toBe('interceptor');
    expect(attackLoadout('typhoon1b')).toBe('rockets');
    expect(attackLoadout('mosquitofb6')).not.toBe('clean');
  });
});

describe('interceptor and Me 262', () => {
  const make = (type, y, x = 0) => makeAiAircraft({ id: type, side: type === 'typhoon1b' ? 'Allied' : 'German', type, skill: 'Ace', x, z: 0, altitude: y, heading: Math.PI / 2, pilot: { role: 'interceptor' } });
  it('at the same height as the enemy he climbs before he bounces', () => {
    const me = make('fw190a8', 1500);
    const enemy = make('typhoon1b', 1500, 3000);
    enemy.state.vel.x = -enemy.state.vel.x; // coming towards him (one running away is simply chased)
    me.pilot.dt = 1 / 120;
    const plan = interceptorPlan(me.pilot, me, enemy, null);
    expect(plan.mode).toBe('climb');
    expect(plan.dir.y).toBeGreaterThan(0);
  });
  it('high above the enemy, with him ahead, he dives in', () => {
    const me = make('fw190a8', 2600);
    const enemy = make('typhoon1b', 1500, 2500);
    me.pilot.dt = 1 / 120;
    expect(interceptorPlan(me.pilot, me, enemy, null).mode).toBe('bounce');
  });
  it('the Me 262 keeps its speed through its passes', () => {
    const jet = makeAiAircraft({ id: 'J', side: 'German', type: 'me262a1a', skill: 'Ace', x: 9000, z: -2000, altitude: 1500, heading: -Math.PI / 2, pilot: { role: 'interceptor' } });
    const t = makeAiAircraft({ id: 'T', side: 'Allied', type: 'typhoon1b', skill: 'Regular', loadout: 'rockets', x: 0, z: 12000, altitude: 2000, heading: 0, pilot: { role: 'attacker', homeHeading: Math.PI, groundTarget: () => ({ pos: { x: 0, y: 0, z: 0 } }) } });
    let slowest = Infinity;
    fly([jet, t], 120, seeded(1), (s) => { if (s > 20 && !jet.state.crashed) slowest = Math.min(slowest, Math.hypot(jet.state.vel.x, jet.state.vel.y, jet.state.vel.z)); });
    expect(slowest).toBeGreaterThan(140); // never slows to turn (about 500 km/h)
  });
  it('a wingman keeps his place beside his leader', () => {
    const lead = makeAiAircraft({ id: 'G1', side: 'German', type: 'fw190a8', skill: 'Regular', x: 0, z: 0, altitude: 1500, heading: 0, pilot: { role: 'interceptor' } });
    const wing = makeAiAircraft({ id: 'G2', side: 'German', type: 'fw190a8', skill: 'Regular', x: 150, z: 80, altitude: 1560, heading: 0, pilot: { role: 'interceptor', leaderId: 'G1' } });
    const enemy = makeAiAircraft({ id: 'T', side: 'Allied', type: 'typhoon1b', skill: 'Regular', x: 0, z: -20000, altitude: 2000, heading: Math.PI, pilot: { role: 'fighter' } });
    let worst = 0;
    fly([lead, wing, enemy], 30, seeded(1), (s) => { if (s > 15) worst = Math.max(worst, Math.hypot(lead.state.pos.x - wing.state.pos.x, lead.state.pos.z - wing.state.pos.z)); });
    expect(wing.pilot.mode).toBe('formation');
    expect(worst).toBeLessThan(450);
  });
  it('damage is scored from engine loss, structure, fire and wounds', () => {
    const a = make('fw190a8', 1500);
    expect(damageScore(a.state)).toBe(0);
    a.state.damage.fire = true;
    expect(damageScore(a.state)).toBe(1);
  });
});

describe('flak against several aircraft', () => {
  it('engages the nearest enemy aircraft and never its own side', () => {
    const site = { type: 'flak38', target: createTarget('flak', 0, 0, 0, 0) };
    const near = { id: 'near', pos: { x: 0, y: 600, z: 600 }, vel: { x: 100, y: 0, z: 0 }, side: 'Allied' };
    const far = { id: 'far', pos: { x: 0, y: 900, z: 1400 }, vel: { x: 100, y: 0, z: 0 }, side: 'Allied' };
    const friend = { id: 'friend', pos: { x: 0, y: 300, z: 300 }, vel: { x: 100, y: 0, z: 0 }, side: 'German' };
    const shots = [];
    for (let k = 0; k < 120 * 6; k += 1) stepFlak([site], [far, friend, near], 1 / 120, 'Regular', (p) => shots.push(p));
    expect(shots.length).toBeGreaterThan(0);
    expect(site.onId).toBe('near');
    const s = shots[0];
    expect(s.vel.z).toBeGreaterThan(0); // towards the near Allied aircraft (z = 600), not the friend
  });
});
