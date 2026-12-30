// The 1944 airfields: every value traceable, runway geometry, level flats, and starts on raised
// ground; the wheels on the terrain (water is a ditching); the 2D map's grid labels.

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { AIRFIELDS_1944 } from '../../src/world/airfields1944.js';
import { AIRFIELDS, airfieldFlat, runwayLocal, runwayStart, nearRunway, clearOfRunways, FLAT } from '../../src/world/airfieldFlats.js';
import { drawnCover } from '../../src/render/terrainMesh.js';
import { COVER, COVER_N, COVER_STEP } from '../../src/world/tileFormat.js';
import { tileOf, tileBounds } from '../../src/world/geo.js';
import { walk } from '../../src/aircraft/common.js';
import { createTerrain } from '../../src/world/terrain.js';
import { AIRCRAFT } from '../../src/aircraft/index.js';
import { buildModel } from '../../src/physics/aircraftModel.js';
import { createFlightState, step } from '../../src/physics/flightModel.js';
import { createControlInput } from '../../src/core/controlInput.js';
import { gridLabel, mapTransform } from '../../src/ui/mapView.js';
import { AREA } from '../../src/world/geo.js';

const doc = readFileSync(fileURLToPath(new URL('../../docs/MAP_DATA.md', import.meta.url)), 'utf8')
  + readFileSync(fileURLToPath(new URL('../../docs/AIRCRAFT_DATA.md', import.meta.url)), 'utf8');
const sourceIds = new Set([...doc.matchAll(/^\| (S\d+) \|/gm)].map((m) => m[1]));

describe('1944 airfield data', () => {
  it.each(AIRFIELDS_1944.map((a) => [a.name, a]))('%s: every value is sourced or an estimate with a reason', (_, a) => {
    walk(a, (leaf, path) => {
      expect(typeof leaf, `${path} is a bare number`).toBe('object');
      if (leaf.kind === 'sourced') expect(sourceIds.has(leaf.source), `unknown source ${leaf.source}`).toBe(true);
      if (leaf.kind === 'estimate') expect(leaf.reason.length).toBeGreaterThan(10);
    });
  });
  it('every airfield lies inside the game area, Allied ones in Normandy and German ones further east', () => {
    for (const g of AIRFIELDS) {
      expect(g.lat).toBeGreaterThan(AREA.south);
      expect(g.lat).toBeLessThan(AREA.north);
      expect(g.lon).toBeGreaterThan(AREA.west);
      expect(g.lon).toBeLessThan(AREA.east);
      if (g.side === 'Allied') expect(g.lon).toBeLessThan(0);
    }
  });
});

describe('runways on the terrain', () => {
  const g = AIRFIELDS.find((a) => a.id === 'dreux'); // runway 02/20, 1,692 m (S55)
  it('runway geometry: the start is on the centre line, facing along the runway', () => {
    const s = runwayStart(g);
    const p = runwayLocal(g, s.x, s.z);
    expect(Math.abs(p.across)).toBeLessThan(1e-6);
    expect(p.along).toBeCloseTo(-(g.length / 2 - 60), 6);
    expect(s.heading).toBeCloseTo((11 * Math.PI) / 180, 9); // 02/20: 20° magnetic, 9° W declination (S63)
  });
  it('the flat is level at the field height, paved on the runway and grass beside it', () => {
    const terrain = createTerrain();
    terrain.addFlat(airfieldFlat(g, 140));
    expect(terrain.height(g.x, g.z)).toBe(140);
    expect(terrain.surface(g.x, g.z)).toBe('paved');
    const side = { x: g.x + -g.dir.z * 100, z: g.z + g.dir.x * 100 };
    expect(terrain.surface(side.x, side.z)).toBe('grass');
  });
  it('an aircraft starts at rest on a runway 140 m above sea level and stays there', () => {
    const terrain = createTerrain();
    terrain.addFlat(airfieldFlat(g, 140));
    const model = buildModel(AIRCRAFT.fw190a8);
    const s = createFlightState(model, { onGround: true, ...runwayStart(g), ground: terrain });
    const c = createControlInput();
    c.gearDown = true;
    c.throttle = 0;
    c.brake = 1;
    for (let i = 0; i < 360; i += 1) step(model, s, c, 1 / 120);
    expect(s.crashed).toBe(false);
    expect(s.onGround).toBe(true);
    expect(s.out.heightAboveGround).toBeGreaterThan(0.5);
    expect(s.out.heightAboveGround).toBeLessThan(3);
    expect(s.pos.y).toBeGreaterThan(140);
  });
  it('touching down on water is a ditching; flying into raised ground is a crash', () => {
    const model = buildModel(AIRCRAFT.p47d30);
    const water = { height: () => 0, surface: () => 'water' };
    const s = createFlightState(model, { altitude: 2.5, speed: 50, ground: water });
    s.gearPos = 1;
    const c = createControlInput();
    c.gearDown = true;
    c.throttle = 0;
    for (let i = 0; i < 240 && !s.crashed; i += 1) step(model, s, c, 1 / 120);
    expect(s.crashReason).toMatch(/ditched/);
    const hill = { height: () => 300, surface: () => 'grass' };
    const h = createFlightState(model, { altitude: 290, speed: 120, ground: hill });
    step(model, h, createControlInput(), 1 / 120);
    expect(h.crashed).toBe(true);
  });
});

describe('2D map', () => {
  it('grid labels run A..Z then AA.., and rows from 1', () => {
    expect(gridLabel(0, 0)).toBe('A1');
    expect(gridLabel(25, 9)).toBe('Z10');
    expect(gridLabel(26, 0)).toBe('AA1');
    expect(gridLabel(40, 35)).toBe('AO36');
  });
  it('the map transform round-trips and puts the view centre in the middle', () => {
    const t = mapTransform({ x: 1000, z: -2000, zoom: 0.01 }, 800, 600);
    expect(t.toScreen(1000, -2000)).toEqual([400, 300]);
    const [x, z] = t.toGame(...t.toScreen(5000, 7000));
    expect(x).toBeCloseTo(5000, 9);
    expect(z).toBeCloseTo(7000, 9);
  });
});

describe('runway surfaces (D53)', () => {
  it('Luftwaffe runways are concrete; every landing ground has a laid track', () => {
    for (const g of AIRFIELDS) {
      if (g.side === 'German') { expect(g.surface).toBe('paved'); expect(g.track).toBeUndefined(); }
      else { expect(g.surface).toBe('grass'); expect(['smt', 'phs', 'psp']).toContain(g.track); }
    }
  });
  it('tracks from the airfield articles: square mesh at B-2, B-3, A-1, A-9; hessian at A-12; steel planking at A-13', () => {
    const data = Object.fromEntries(AIRFIELDS_1944.map((a) => [a.id, a]));
    for (const id of ['B-2', 'B-3', 'A-1', 'A-9']) expect(data[id].track).toMatchObject({ value: 'smt', kind: 'sourced' });
    expect(data['A-12'].track).toMatchObject({ value: 'phs', kind: 'sourced' });
    expect(data['A-13'].track).toMatchObject({ value: 'psp', kind: 'sourced' });
    expect(data['B-5'].track.kind).toBe('estimate');
  });
  it('runway numbers become true headings with the 1944 declination (about 9° W, S63)', () => {
    const h = Object.fromEntries(AIRFIELDS.map((g) => [g.id, g.heading]));
    expect(h.juvincourt).toBe(161); // 17/35
    expect(h['A-13']).toBe(111); // 12/30
    expect(h['B-2']).toBe(61); // 07/25
  });
});

describe('no trees near the runways (D53)', () => {
  const g = AIRFIELDS.find((a) => a.id === 'chartres');
  const at = (along, across) => ({ x: g.x + g.dir.x * along - g.dir.z * across, z: g.z + g.dir.z * along + g.dir.x * across });
  it('500 m beside the runway and beyond its ends', () => {
    expect(FLAT.treeClearance).toBe(500);
    const near = [at(0, 450), at(0, -450), at(g.length / 2 + 450, 0), at(-g.length / 2 - 300, 300)];
    const far = [at(0, 560), at(g.length / 2 + 560, 0), at(-g.length / 2 - 400, 400)];
    for (const p of near) expect(nearRunway(g, p.x, p.z, 500)).toBe(true);
    for (const p of far) expect(nearRunway(g, p.x, p.z, 500)).toBe(false);
    const clear = clearOfRunways({ minX: g.x - 5000, maxX: g.x + 5000, minZ: g.z - 5000, maxZ: g.z + 5000 });
    expect(clear(at(0, 450).x, at(0, 450).z)).toBe(false);
    expect(clear(at(0, 600).x, at(0, 600).z)).toBe(true);
    expect(clearOfRunways({ minX: 1e7, maxX: 1e7 + 10, minZ: 0, maxZ: 10 })(1e7, 5)).toBe(true);
  });
  it('forest ground within 500 m of a runway is drawn as farmland, forest further out kept', () => {
    for (const id of ['chartres', 'A-13', 'juvincourt']) {
      const a = AIRFIELDS.find((x) => x.id === id);
      const t = tileOf(a.x, a.z);
      const box = tileBounds(t.i, t.j);
      const tile = { ...t, cover: new Uint8Array(COVER_N * COVER_N).fill(COVER.FOREST), features: {} };
      const cover = drawnCover({ cover: () => COVER.FOREST }, tile);
      let forestKept = 0;
      for (let r = 0; r < COVER_N; r += 1) for (let c = 0; c < COVER_N; c += 1) {
        const x = box.minX + (c + 0.5) * COVER_STEP;
        const z = box.minZ + (r + 0.5) * COVER_STEP;
        const forest = cover[r * COVER_N + c] === COVER.FOREST;
        if (nearRunway(a, x, z, 500)) expect(forest, `${id} cell ${c},${r}`).toBe(false);
        else if (forest) forestKept += 1;
      }
      expect(forestKept).toBeGreaterThan(1000);
    }
  });
});

