// Phase 5 part C: flak — data traceable; leading the target; reaction time; sides; self-destruct.

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { walk } from '../../src/aircraft/common.js';
import { FLAK_GUNS, FLAK_SKILL, FLAK_AIM } from '../../src/flak/flakData.js';
import { stepFlak, leadPoint } from '../../src/flak/flak.js';
import { createTarget } from '../../src/targets/damage.js';
import { createProjectiles, spawn, stepProjectiles } from '../../src/weapons/projectiles.js';

const doc = readFileSync(fileURLToPath(new URL('../../docs/AIRCRAFT_DATA.md', import.meta.url)), 'utf8');
const sourceIds = new Set([...doc.matchAll(/^\| (S\d+) \|/gm)].map((m) => m[1]));

describe('flak data', () => {
  it('every gun and skill value is sourced or an estimate with a reason', () => {
    walk({ FLAK_GUNS, FLAK_SKILL, FLAK_AIM }, (leaf, path) => {
      if (typeof leaf === 'number' && (path.endsWith('barrels'))) return;
      expect(typeof leaf, `${path} is a bare number`).toBe('object');
      if (leaf.kind === 'sourced') expect(sourceIds.has(leaf.source), `${path}: ${leaf.source}`).toBe(true);
      if (leaf.kind === 'estimate') expect(leaf.reason.length).toBeGreaterThan(10);
    });
  });
});

/** Run a site against an aircraft flying straight and level; count shells that pass within `r` m. */
function engage(type, skill, rand, seconds = 12, r = 6, side = 'Allied') {
  const site = { type, target: createTarget('flak', 0, 0, 0, 0), timer: 0, seen: 0 };
  const ac = { pos: { x: -900, y: 700, z: 600 }, vel: { x: 150, y: 0, z: 0 }, side };
  const world = createProjectiles();
  let fired = 0;
  let hits = 0;
  const dt = 1 / 120;
  for (let k = 0; k < seconds * 120; k += 1) {
    stepFlak([site], ac, dt, skill, (p) => { fired += 1; spawn(world, p); }, rand);
    ac.pos = { x: ac.pos.x + ac.vel.x * dt, y: ac.pos.y, z: ac.pos.z };
    const near = (from, to) => {
      // Closest approach of the shell's step to the aircraft.
      const dx = to.x - from.x; const dy = to.y - from.y; const dz = to.z - from.z;
      const t = Math.max(0, Math.min(1, ((ac.pos.x - from.x) * dx + (ac.pos.y - from.y) * dy + (ac.pos.z - from.z) * dz) / (dx * dx + dy * dy + dz * dz)));
      return Math.hypot(from.x + dx * t - ac.pos.x, from.y + dy * t - ac.pos.y, from.z + dz * t - ac.pos.z) < r ? { zone: 'fuselage', engine: null } : null;
    };
    stepProjectiles(world, dt, null, null, near);
    hits += world.events.filter((e) => e.type === 'aircraftHit').length;
  }
  return { fired, hits, world };
}

describe('flak in action', () => {
  it('aims ahead of a crossing target by the shell’s flight time', () => {
    const aim = leadPoint({ x: 0, y: 0, z: 0 }, { x: 0, y: 1000, z: 1000 }, { x: 150, y: 0, z: 0 }, 'flak38');
    expect(aim.x).toBeGreaterThan(150 * 1.4);
    expect(aim.y).toBeGreaterThan(1000);
  });
  it('a Flak 38 with no aiming error hits an aircraft flying straight and level', () => {
    expect(engage('flak38', 'Ace', () => 1).hits).toBeGreaterThan(3);
  });
  it('a Novice crew’s aiming error scatters most shots', () => {
    let seed = 7;
    const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const novice = engage('flak38', 'Novice', rand);
    const ace = engage('flak38', 'Ace', () => 1);
    expect(novice.fired).toBeGreaterThan(10);
    expect(novice.hits / novice.fired).toBeLessThan(ace.hits / ace.fired);
  });
  it('fires at its practical rate, only after the crew’s reaction time', () => {
    const site = { type: 'flak38', target: createTarget('flak', 0, 0, 0, 0), timer: 0, seen: 0 };
    const ac = { pos: { x: 0, y: 800, z: 800 }, vel: { x: 0, y: 0, z: 0 }, side: 'Allied' };
    let n = 0;
    for (let k = 0; k < 120 * 2; k += 1) stepFlak([site], ac, 1 / 120, 'Regular', () => { n += 1; }); // 2 s: before the 2.5 s reaction
    expect(n).toBe(0);
    for (let k = 0; k < 120 * 10; k += 1) stepFlak([site], ac, 1 / 120, 'Regular', () => { n += 1; });
    expect(n).toBeGreaterThan(26); // 3 rounds a second, once firing
    expect(n).toBeLessThan(32);
  });
  it('holds fire at its own side’s aircraft, beyond its range, and once destroyed', () => {
    expect(engage('flak38', 'Ace', () => 1, 12, 6, 'German').fired).toBe(0);
    const site = { type: 'flak38', target: createTarget('flak', 0, 0, 0, 0), timer: 0, seen: 0 };
    let n = 0;
    for (let k = 0; k < 120 * 10; k += 1) stepFlak([site], { pos: { x: 0, y: 3000, z: 3000 }, vel: { x: 0, y: 0, z: 0 }, side: 'Allied' }, 1 / 120, 'Ace', () => { n += 1; });
    expect(n).toBe(0);
    site.target.state = 'destroyed';
    for (let k = 0; k < 120 * 10; k += 1) stepFlak([site], { pos: { x: 0, y: 800, z: 800 }, vel: { x: 0, y: 0, z: 0 }, side: 'Allied' }, 1 / 120, 'Ace', () => { n += 1; });
    expect(n).toBe(0);
  });
  it('a shell that misses bursts as it self-destructs (about 6 s for the 2 cm)', () => {
    const world = createProjectiles();
    spawn(world, { kind: 'shell', type: 'flak38', round: { mass: 0.12, area: 3.1e-4, form: 1.75 }, pos: { x: 0, y: 0, z: 0 }, vel: { x: 0, y: 600, z: 300 }, tracer: true, life: 6, burstAtEnd: true });
    let at = null;
    for (let k = 0; k < 120 * 8 && at === null; k += 1) { stepProjectiles(world, 1 / 120, null); if (world.events.some((e) => e.type === 'airburst')) at = k / 120; }
    expect(at).toBeCloseTo(6, 1);
  });
});
