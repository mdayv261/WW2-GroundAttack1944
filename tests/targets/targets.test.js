// Phase 5 part B: ground targets — data traceable; hits and penetration; blast; convoys; bridges;
// the target range on the real map; each target destroyed with a suitable weapon (the exit check
// in miniature); a low bomb release catching the player's own aircraft.

import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { walk, unwrap } from '../../src/aircraft/common.js';
import { TARGET_TYPES, OWN_BLAST } from '../../src/targets/targetTypes.js';
import { createTarget, penetrationAt, roundHit, blastLoss, applyLoss, ownBlast, distanceToTarget } from '../../src/targets/damage.js';
import { segmentHit, firstHit } from '../../src/targets/hits.js';
import { createConvoy, stepConvoy, pathLengths } from '../../src/targets/convoys.js';
import { applyEvents } from '../../src/targets/targetWorld.js';
import { createTargetPicker, pickNext, hideMarker, chosen, DESTROYED_SHOW } from '../../src/targets/targetPicker.js';
import { segmentCross, crossings } from '../../src/world/crossings.js';
import { buildTargetRange, RANGE } from '../../src/targets/targetRange.js';
import { AIRFIELDS, airfieldFlat } from '../../src/world/airfieldFlats.js';
import { decodeTile } from '../../src/world/tileFormat.js';
import { tileOf, tileBounds } from '../../src/world/geo.js';
import { GUNS, BOMBS, ROCKETS } from '../../src/weapons/weaponData.js';
import { checkStructure } from '../../src/physics/structure.js';

const doc = readFileSync(fileURLToPath(new URL('../../docs/AIRCRAFT_DATA.md', import.meta.url)), 'utf8');
const sourceIds = new Set([...doc.matchAll(/^\| (S\d+) \|/gm)].map((m) => m[1]));
const GUN = unwrap(GUNS);
const BOMB = unwrap(BOMBS);

describe('target data', () => {
  it('every value is sourced or an estimate with a reason', () => {
    walk({ TARGET_TYPES, OWN_BLAST }, (leaf, path) => {
      expect(typeof leaf, `${path} is a bare number`).toBe('object');
      if (leaf.kind === 'sourced') expect(sourceIds.has(leaf.source), `${path}: ${leaf.source}`).toBe(true);
      if (leaf.kind === 'estimate') expect(leaf.reason.length).toBeGreaterThan(10);
    });
  });
});

/** A round of `gun` hitting target t square on a face after `range` m. */
const gunHit = (t, gun, normal, range = 300) => {
  const w = GUN[gun];
  return roundHit(t, { normal, cosIncidence: 1 }, { mass: w.mass, filling: w.filling, penetration: w.penetration, speed: w.velocity * 0.8, range, calibre: w.calibre });
};
const TOP = { along: 0, up: 1, across: 0 };
const SIDE = { along: 0, up: 0, across: 1 };

describe('rounds against armour', () => {
  it('penetration falls with range along its table', () => {
    expect(penetrationAt([[91, 22.2], [500, 19]], 50)).toBe(22.2);
    expect(penetrationAt([[91, 22.2], [500, 19]], 300)).toBeCloseTo(20.56, 1);
  });
  it('machine guns do nothing to a Tiger from any side, or to a Panther\'s front', () => {
    for (const n of [TOP, SIDE, { along: 1, up: 0, across: 0 }]) {
      for (const gun of ['browning303', 'browning50', 'mg131']) expect(gunHit(createTarget('tiger', 0, 0, 0, 0), gun, n, 100).penetrated).toBe(false);
    }
    expect(gunHit(createTarget('panther', 0, 0, 0, 0), 'browning50', { along: 1, up: 0, across: 0 }, 100).penetrated).toBe(false);
  });
  it('cannon shells count against a tank on any face (D59): 9 hits of 20 mm, 3 of 30 mm', () => {
    for (const n of [TOP, SIDE, { along: 1, up: 0, across: 0 }]) {
      expect(gunHit(createTarget('tiger', 0, 0, 0, 0), 'hispano20', n).damage).toBeCloseTo(1 / 9, 9);
      expect(gunHit(createTarget('panther', 0, 0, 0, 0), 'mg151', n).damage).toBeCloseTo(1 / 9, 9);
      expect(gunHit(createTarget('tiger', 0, 0, 0, 0), 'mk108', n).damage).toBeCloseTo(1 / 3, 9);
    }
  });
  it('.50 holes a locomotive boiler, a half-track side and anything unarmoured; .303 ball does not hole the boiler', () => {
    expect(gunHit(createTarget('locomotive', 0, 0, 0, 0), 'browning50', SIDE).penetrated).toBe(true);
    expect(gunHit(createTarget('halftrack', 0, 0, 0, 0), 'browning50', SIDE).penetrated).toBe(true);
    expect(gunHit(createTarget('truck', 0, 0, 0, 0), 'browning303', SIDE).penetrated).toBe(true);
    expect(gunHit(createTarget('locomotive', 0, 0, 0, 0), 'browning303', SIDE).penetrated).toBe(false);
  });
  it('an oblique hit meets thicker armour and may glance off', () => {
    const ht = createTarget('halftrack', 0, 0, 0, 0);
    const w = GUN.browning50;
    const at = (cos) => roundHit(ht, { normal: { along: 1, up: 0, across: 0 }, cosIncidence: cos }, { mass: w.mass, filling: 0, penetration: w.penetration, speed: 700, range: 300 }).penetrated;
    expect(at(1)).toBe(true);
    expect(at(0.1)).toBe(false);
  });
});

describe('bursts', () => {
  const blast = (type) => unwrap(TARGET_TYPES[type]).blast;
  it('a 500 lb bomb kills a Tiger within about 5 m and only damages it at 8 m; a 1,000 lb bomb reaches further', () => {
    const f500 = BOMB.anm64.filling;
    const f1000 = BOMB.anm65.filling;
    expect(blastLoss(blast('tiger'), 4.5, f500)).toBe(1);
    expect(blastLoss(blast('tiger'), 8, f500)).toBeGreaterThan(0);
    expect(blastLoss(blast('tiger'), 8, f500)).toBeLessThan(0.6);
    expect(blastLoss(blast('tiger'), 6, f1000)).toBe(1);
    expect(blastLoss(blast('tiger'), 15, f500)).toBe(0);
  });
  it('soft targets go at far greater distances than tanks', () => {
    const f = BOMB.anm64.filling;
    expect(blastLoss(blast('truck'), 18, f)).toBe(1);
    expect(blastLoss(blast('tiger'), 18, f)).toBe(0);
  });
  it('a bridge needs a direct hit by a large bomb; a rocket only scratches it', () => {
    expect(blastLoss(blast('bridge'), 1, BOMB.mc1000.filling)).toBe(1);
    expect(blastLoss(blast('bridge'), 8, BOMB.mc1000.filling)).toBeLessThan(0.6);
    expect(blastLoss(blast('bridge'), 0, unwrap(ROCKETS.rp3).filling)).toBeLessThanOrEqual(0.15);
  });
  it('health and states: intact, damaged below half, destroyed at nothing', () => {
    const t = createTarget('truck', 0, 0, 0, 0);
    expect(applyLoss(t, 0.3)).toBeNull();
    expect(applyLoss(t, 0.3)).toBe('damaged');
    expect(applyLoss(t, 0.5)).toBe('destroyed');
    expect(applyLoss(t, 0.5)).toBeNull();
  });
  it('distance to a target is to its box, not its centre', () => {
    const t = createTarget('wagon', 0, 0, 0, 0); // 8 m long, heading north
    expect(distanceToTarget(t, 0, 1, -4)).toBe(0);
    expect(distanceToTarget(t, 0, 1, -10)).toBeCloseTo(6, 6);
  });
});

describe('hits', () => {
  const t = createTarget('tiger', 100, 0, 0, Math.PI / 2); // heading east
  it('a round coming down from above strikes the top', () => {
    const h = segmentHit(t, { x: 100, y: 20, z: 0 }, { x: 101, y: -1, z: 0 });
    expect(h.normal).toEqual({ along: 0, up: 1, across: 0 });
  });
  it('a round from the west strikes the rear; one that passes beside it misses', () => {
    expect(segmentHit(t, { x: 80, y: 1, z: 0 }, { x: 120, y: 1, z: 0 }).normal.along).toBe(-1);
    expect(segmentHit(t, { x: 80, y: 1, z: 5 }, { x: 120, y: 1, z: 5 })).toBeNull();
  });
  it('the first target along the path is the one struck', () => {
    const near = createTarget('truck', 90, 0, 0, Math.PI / 2);
    const h = firstHit([t, near], { x: 70, y: 1, z: 0 }, { x: 130, y: 1, z: 0 });
    expect(h.target).toBe(near);
    expect(h.point.x).toBeCloseTo(87, 0);
  });
});

describe('convoys', () => {
  const path = [[0, 0], [0, -1000], [1000, -1000]];
  it('a train runs along its track and stops when its locomotive is hit', () => {
    const loco = createTarget('locomotive', 0, 0, 0, 0);
    const wagon = createTarget('wagon', 0, 0, 0, 0);
    const c = createConvoy(path, 500, 10, [{ target: loco, behind: 6 }, { target: wagon, behind: 20 }], 'train');
    for (let k = 0; k < 100; k += 1) stepConvoy(c, 0.1, () => 50);
    expect(c.s).toBeCloseTo(600, 6);
    expect(loco.pos.x).toBe(0);
    expect(loco.pos.z).toBeCloseTo(-594, 6);
    expect(loco.pos.y).toBe(50);
    expect(loco.heading).toBeCloseTo(0, 6); // north
    applyLoss(loco, 0.6);
    stepConvoy(c, 1, () => 50);
    const s = c.s;
    stepConvoy(c, 1, () => 50);
    expect(c.s).toBe(s);
  });
  it('a vehicle round a corner turns with the road; the column stops at the end of its road', () => {
    const v = createTarget('truck', 0, 0, 0, 0);
    const c = createConvoy(path, 1500, 10, [{ target: v, behind: 0 }], 'column');
    stepConvoy(c, 0.1, () => 0);
    expect(v.heading).toBeCloseTo(Math.PI / 2, 6); // east
    for (let k = 0; k < 100; k += 1) stepConvoy(c, 1, () => 0);
    expect(c.s).toBe(pathLengths(path)[2]);
    expect(c.moving).toBe(false);
  });
});

describe('bridges', () => {
  it('segments cross where they meet', () => {
    expect(segmentCross([0, 0], [10, 0], [5, -5], [5, 5])).toMatchObject({ x: 5, z: 0 });
    expect(segmentCross([0, 0], [10, 0], [15, -5], [15, 5])).toBeNull();
  });
  it('a railway over a river in a tile makes a crossing along the railway', () => {
    const tile = { i: 20, j: 18, features: { rail: [{ k: 'main', p: [0, 5000, 10000, 5000] }], river: [{ k: 'river', p: [4000, 0, 4000, 10000] }], road: [] } };
    const c = crossings(tile);
    const box = tileBounds(20, 18);
    expect(c).toHaveLength(1);
    expect(c[0].x).toBeCloseTo(box.minX + 4000, 6);
    expect(c[0].kind).toBe('rail');
    expect(c[0].heading).toBeCloseTo(Math.PI / 2, 6);
  });
});

describe('the target range on the real map (Évreux)', () => {
  const dir = fileURLToPath(new URL('../../public/map/tiles/', import.meta.url));
  const g = AIRFIELDS.find((a) => a.id === 'evreux');
  const home = tileOf(g.x, g.z);
  const tiles = [];
  for (let i = home.i - 2; i <= home.i + 2; i += 1) for (let j = home.j - 2; j <= home.j + 2; j += 1) {
    const f = `${dir}${i}_${j}.bin`;
    if (existsSync(f)) tiles.push(decodeTile(new Uint8Array(inflateSync(readFileSync(f)))));
  }
  const range = buildTargetRange(g, tiles, () => 100);
  const group = (label) => range.groups.find((x) => x.label === label);
  it('places a train, a rail yard, a bridge, a tank column, parked vehicles and parked aircraft', () => {
    for (const label of ['Train', 'Rail yard', 'Bridge', 'Tank column', 'Parked vehicles', 'Parked aircraft']) expect(group(label), label).toBeDefined();
    expect(group('Train').targets[0].type).toBe('locomotive');
    expect(group('Tank column').targets.filter((t) => t.type === 'tiger')).toHaveLength(2);
  });
  it('everything lies within reach of the airfield, once the convoys are on their way', () => {
    for (const c of range.convoys) stepConvoy(c, 0.01, () => 100);
    for (const t of range.targets) expect(Math.hypot(t.pos.x - g.x, t.pos.z - g.z)).toBeLessThan(RANGE.reach + 2000);
  });
  it('parked aircraft stand on the airfield\'s level ground, off the runway', () => {
    const flat = airfieldFlat(g, 100);
    for (const t of group('Parked aircraft').targets) {
      expect(flat.contains(t.pos.x, t.pos.z)).toBe(true);
      expect(flat.surface(t.pos.x, t.pos.z)).toBe('grass');
    }
  });
});

describe('each target destroyed with a suitable weapon (exit check in miniature)', () => {
  /** Rounds of `gun` into a target's side until it goes or `max` rounds are spent; returns rounds used or Infinity. */
  const shoot = (t, gun, normal, max = 400) => {
    const w = GUN[gun];
    for (let k = 1; k <= max; k += 1) {
      applyEvents({ targets: [t] }, [{ type: 'hit', kind: 'bullet', weapon: gun, target: t, normal, range: 300, vel: { x: -w.velocity * 0.8 * normal.across, y: -w.velocity * 0.8 * normal.up, z: 0 } }]); // heading north: the side faces east
      if (t.state === 'destroyed') return k;
    }
    return Infinity;
  };
  const burst = (t, filling, d) => applyEvents({ targets: [t] }, [{ type: 'explosion', pos: { x: t.pos.x, y: t.pos.y + t.size.h + d, z: t.pos.z }, filling }]);
  it.each([['truck', 'browning50'], ['halftrack', 'browning50'], ['locomotive', 'browning50'], ['wagon', 'hispano20'], ['aircraft', 'browning50'], ['tender', 'mk108']])(
    '%s: %s fire destroys it', (type, gun) => {
      expect(shoot(createTarget(type, 0, 0, 0, 0), gun, SIDE)).toBeLessThan(80);
    });
  it.each([['tiger', 'hispano20', 9], ['panther', 'mg151', 9], ['tiger', 'mk108', 3]])('%s: a burst of %s cannon fire destroys it in %i hits (D59)', (type, gun, n) => {
    expect(shoot(createTarget(type, 0, 0, 0, 0), gun, SIDE)).toBe(n);
  });
  it.each(['tiger', 'panther', 'pz4'])('%s: a rocket strike destroys it; four hundred .50 rounds do not', (type) => {
    const t = createTarget(type, 0, 0, 0, 0);
    expect(shoot(t, 'browning50', SIDE, 400)).toBe(Infinity);
    burst(t, unwrap(ROCKETS.rp3).filling, 0);
    expect(t.state).toBe('destroyed');
  });
  it.each([['bridge', 'mc1000', 1], ['shed', 'anm64', 5], ['tiger', 'anm65', 4]])('%s: a %s bomb %i m away destroys it', (type, bomb, d) => {
    const t = createTarget(type, 0, 0, 0, 0);
    burst(t, BOMB[bomb].filling, d);
    expect(t.state).toBe('destroyed');
  });
});

describe('a bomb released too low catches the aircraft (D58)', () => {
  it('very close: destroyed; at 60 m from a 500 lb burst: damaged; far away: nothing', () => {
    const f = BOMB.anm64.filling;
    expect(ownBlast(15, f).result).toBe('destroyed');
    expect(ownBlast(60, f).result).toBe('damaged');
    expect(ownBlast(400, f)).toBeNull();
    const { own } = applyEvents({ targets: [] }, [{ type: 'explosion', pos: { x: 0, y: 0, z: 0 }, filling: f }], { x: 0, y: 50, z: 30 });
    expect(own.result).toBe('damaged');
  });
  it('blast damage lowers the g the airframe can take', () => {
    const model = { structure: { designPositive: 8, designNegative: -4, breakPositive: 12, breakNegative: -6 } };
    const state = { structure: { maxG: 1, minG: 1, overstressCount: 0, overstressed: false, broken: false }, blastDamage: 1 };
    checkStructure(model, state, 7);
    expect(state.structure.broken).toBe(true); // 12 × 0.5 = 6 g
    const sound = { structure: { maxG: 1, minG: 1, overstressCount: 0, overstressed: false, broken: false } };
    checkStructure(model, sound, 7);
    expect(sound.structure.broken).toBe(false);
  });
});

describe('the target marker (D60)', () => {
  const make = () => {
    const ts = [100, 300, 200].map((x, k) => ({ ...createTarget('truck', x, 0, 0, 0), id: k + 1 }));
    return { targets: ts };
  };
  it('Tab picks the nearest first, then the next by distance, round again', () => {
    const tw = make();
    const p = createTargetPicker();
    expect(chosen(p, tw, 0, 0, 0)).not.toBeNull();
    expect(pickNext(p, tw, 0, 0).pos.x).toBe(100);
    expect(pickNext(p, tw, 0, 0).pos.x).toBe(200);
    expect(pickNext(p, tw, 0, 0).pos.x).toBe(300);
    expect(pickNext(p, tw, 0, 0).pos.x).toBe(100);
  });
  it('Shift+Tab hides it; the next Tab shows the nearest again', () => {
    const tw = make();
    const p = createTargetPicker();
    pickNext(p, tw, 0, 0);
    pickNext(p, tw, 0, 0);
    hideMarker(p);
    expect(p.shown).toBe(false);
    expect(pickNext(p, tw, 0, 0).pos.x).toBe(100);
  });
  it('a destroyed target stays marked as destroyed for a few seconds, then the nearest standing one is chosen', () => {
    const tw = make();
    const p = createTargetPicker();
    const first = pickNext(p, tw, 0, 0);
    applyLoss(first, 1);
    expect(chosen(p, tw, 0, 0, 10)).toMatchObject({ target: first, destroyed: true });
    expect(chosen(p, tw, 0, 0, 10 + DESTROYED_SHOW / 2).destroyed).toBe(true);
    const next = chosen(p, tw, 0, 0, 10 + DESTROYED_SHOW + 0.1);
    expect(next.destroyed).toBe(false);
    expect(next.target.pos.x).toBe(200);
    for (const t of tw.targets) applyLoss(t, 1);
    expect(chosen(p, tw, 0, 0, 100).destroyed).toBe(true);
    expect(chosen(p, tw, 0, 0, 100 + DESTROYED_SHOW + 1)).toBeNull(); // nothing left standing
  });
});

