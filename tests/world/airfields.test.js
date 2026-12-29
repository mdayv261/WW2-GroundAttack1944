// The 1944 airfields: every value traceable, runway geometry, level flats, and starts on raised
// ground; the wheels on the terrain (water is a ditching); the 2D map's grid labels.

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { AIRFIELDS_1944 } from '../../src/world/airfields1944.js';
import { AIRFIELDS, airfieldFlat, runwayLocal, runwayStart } from '../../src/world/airfieldFlats.js';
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
    expect(s.heading).toBeCloseTo((20 * Math.PI) / 180, 9);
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
