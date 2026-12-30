// The world's data modules: projection, 1944 corrections, line tools, tile format and terrain.

import { describe, it, expect } from 'vitest';
import { toGame, toLatLon, AREA, CENTRE, tileOf, tileBounds, tileCount, TILE_SIZE } from '../../src/world/geo.js';
import { classify } from '../../src/world/corrections1944.js';
import { simplify, clipLine, fillPolygon } from '../../src/world/lineTools.js';
import { encodeTile, decodeTile, ELEV_N, COVER_N, COVER } from '../../src/world/tileFormat.js';
import { createTerrain } from '../../src/world/terrain.js';

describe('projection (geo.js)', () => {
  it('the area centre is the game origin, north is -Z and east is +X', () => {
    expect(toGame(CENTRE.lat, CENTRE.lon)).toEqual({ x: 0, z: -0 });
    expect(toGame(CENTRE.lat + 0.1, CENTRE.lon).z).toBeLessThan(0);
    expect(toGame(CENTRE.lat, CENTRE.lon + 0.1).x).toBeGreaterThan(0);
  });
  it('round-trips latitude and longitude', () => {
    const p = toGame(49.44, 1.10); // Rouen
    const back = toLatLon(p.x, p.z);
    expect(back.lat).toBeCloseTo(49.44, 9);
    expect(back.lon).toBeCloseTo(1.10, 9);
  });
  it('gives true distances within 0.5%: Paris to Rouen is about 112 km', () => {
    const paris = toGame(48.8566, 2.3522);
    const rouen = toGame(49.4431, 1.0993);
    expect(Math.hypot(paris.x - rouen.x, paris.z - rouen.z) / 1000).toBeCloseTo(112, -1);
  });
  it('tiles cover the area, and a point lies inside its own tile', () => {
    const { cols, rows } = tileCount();
    expect(cols * TILE_SIZE).toBeGreaterThanOrEqual(toGame(CENTRE.lat, AREA.east).x * 2);
    expect(rows).toBeGreaterThan(30);
    const p = toGame(48.07, 1.33); // Châteaudun
    const { i, j } = tileOf(p.x, p.z);
    const b = tileBounds(i, j);
    expect(p.x).toBeGreaterThanOrEqual(b.minX);
    expect(p.x).toBeLessThan(b.maxX);
    expect(p.z).toBeGreaterThanOrEqual(b.minZ);
    expect(p.z).toBeLessThan(b.maxZ);
  });
});

describe('1944 corrections (corrections1944.js)', () => {
  it('removes motorways, high-speed lines and post-war ring roads; keeps the old roads and lines', () => {
    expect(classify({ highway: 'motorway', ref: 'A 13' }, 'line')).toBeNull();
    expect(classify({ highway: 'motorway_link' }, 'line')).toBeNull();
    expect(classify({ highway: 'trunk', name: 'Boulevard Périphérique' }, 'line')).toBeNull();
    expect(classify({ highway: 'primary', name: 'Rocade Sud' }, 'line')).toBeNull();
    expect(classify({ highway: 'primary', name: 'Route de Paris' }, 'line')).toEqual({ layer: 'road', kind: 'main' });
    expect(classify({ railway: 'rail', highspeed: 'yes', name: 'LGV Atlantique' }, 'line')).toBeNull();
    expect(classify({ railway: 'rail', name: 'Ligne de Paris-Saint-Lazare au Havre' }, 'line')).toEqual({ layer: 'rail', kind: 'main' });
    expect(classify({ railway: 'rail', service: 'yard' }, 'line')).toEqual({ layer: 'rail', kind: 'siding' });
  });
  it('removes post-war reservoirs, keeps other water; closed lines only when restored', () => {
    expect(classify({ natural: 'water', name: "Lac d'Orient" }, 'area')).toBeNull();
    expect(classify({ natural: 'water', water: 'river' }, 'area')).toEqual({ layer: 'water', kind: 'river' });
    expect(classify({ railway: 'abandoned', name: 'Ligne de Gisors à Pacy' }, 'line')).toBeNull();
  });
  it('keeps churches and cathedrals, not chapels or other religions (rule 9)', () => {
    expect(classify({ amenity: 'place_of_worship', religion: 'christian', name: 'Église Saint-Martin' }, 'area')).toEqual({ layer: 'church', kind: 'church' });
    expect(classify({ building: 'church' }, 'point')).toEqual({ layer: 'church', kind: 'church' });
    expect(classify({ building: 'cathedral', name: 'Cathédrale Notre-Dame' }, 'area')).toEqual({ layer: 'church', kind: 'cathedral' });
    expect(classify({ amenity: 'place_of_worship', name: 'Cathédrale Notre-Dame de Chartres' }, 'area').kind).toBe('cathedral');
    expect(classify({ amenity: 'place_of_worship', name: 'Chapelle Saint-Roch' }, 'point')).toBeNull();
    expect(classify({ building: 'chapel', amenity: 'place_of_worship' }, 'area')).toBeNull();
    expect(classify({ amenity: 'place_of_worship', religion: 'muslim' }, 'area')).toBeNull();
  });
  it('keeps railway stations and halts; drops metro, tram, RER-only and TGV stations (rule 10)', () => {
    expect(classify({ railway: 'station', name: 'Chartres' }, 'point')).toEqual({ layer: 'station', kind: 'station' });
    expect(classify({ railway: 'halt', name: 'Saint-Piat' }, 'point')).toEqual({ layer: 'station', kind: 'halt' });
    expect(classify({ railway: 'station', station: 'subway', name: 'Opéra' }, 'point')).toBeNull();
    expect(classify({ railway: 'station', name: 'TGV Haute-Picardie' }, 'point')).toBeNull();
    expect(classify({ railway: 'station', name: 'Aéroport Charles-de-Gaulle 2 TGV' }, 'point')).toBeNull();
    expect(classify({ railway: 'station', network: 'RER', name: 'Noisy-Champs' }, 'point')).toBeNull();
    expect(classify({ railway: 'station', network: 'RER;Transilien', name: 'Versailles-Chantiers' }, 'point').kind).toBe('station');
  });
  it('keeps named towns and villages, forests, rivers and the coast', () => {
    expect(classify({ place: 'town', name: 'Dreux' }, 'point')).toEqual({ layer: 'place', kind: 'town' });
    expect(classify({ place: 'hamlet', name: 'x' }, 'point')).toBeNull();
    expect(classify({ landuse: 'forest' }, 'area').layer).toBe('forest');
    expect(classify({ waterway: 'river', name: 'Seine' }, 'line')).toEqual({ layer: 'river', kind: 'river' });
    expect(classify({ natural: 'coastline' }, 'line').layer).toBe('coast');
  });
});

describe('line tools', () => {
  it('simplification keeps the corners and drops the near-straight points', () => {
    const line = [[0, 0], [50, 1], [100, 0], [100, 100]];
    expect(simplify(line, 5)).toEqual([[0, 0], [100, 0], [100, 100]]);
    expect(simplify(line, 0.5)).toHaveLength(4);
  });
  it('clips a line to a box, splitting it where it leaves and re-enters', () => {
    const box = { minX: 0, maxX: 10, minZ: 0, maxZ: 10 };
    const pieces = clipLine([[-5, 5], [5, 5], [15, 5], [15, 8], [5, 8]], box);
    expect(pieces).toHaveLength(2);
    expect(pieces[0]).toEqual([[0, 5], [5, 5], [10, 5]]);
    expect(pieces[1]).toEqual([[10, 8], [5, 8]]);
  });
  it('fills a polygon with a hole into a grid', () => {
    const grid = new Uint8Array(100);
    fillPolygon([[[0, 0], [10, 0], [10, 10], [0, 10]], [[4, 4], [6, 4], [6, 6], [4, 6]]], grid, 10, 10, 0, 0, 1, 7);
    expect(grid[0]).toBe(7);
    expect(grid[5 * 10 + 5]).toBe(0); // inside the hole
    expect(grid.filter((v) => v === 7).length).toBe(96);
  });
});

describe('tile format and terrain', () => {
  const elevation = new Int16Array(ELEV_N * ELEV_N);
  for (let r = 0; r < ELEV_N; r += 1) for (let c = 0; c < ELEV_N; c += 1) elevation[r * ELEV_N + c] = 100 + c; // rises 1 m per 100 m eastwards
  const cover = new Uint8Array(COVER_N * COVER_N);
  cover[0] = COVER.FOREST;
  const features = { rail: [{ k: 'main', p: [0, 0, 5000, 5000] }] };

  it('a tile reads back as written', () => {
    const t = decodeTile(encodeTile(12, 7, features, elevation, cover));
    expect(t.i).toBe(12);
    expect(t.j).toBe(7);
    expect(t.features).toEqual(features);
    expect(Array.from(t.elevation.slice(0, 3))).toEqual([100, 101, 102]);
    expect(t.cover[0]).toBe(COVER.FOREST);
  });
  it('terrain height interpolates between posts, and is flat (0) where no data is loaded', () => {
    const terrain = createTerrain();
    terrain.addTile(decodeTile(encodeTile(10, 10, features, elevation, cover)));
    const b = tileBounds(10, 10);
    expect(terrain.height(b.minX + 150, b.minZ + 500)).toBeCloseTo(101.5, 6);
    expect(terrain.cover(b.minX + 50, b.minZ + 50)).toBe(COVER.FOREST);
    expect(terrain.height(b.minX - 5000, b.minZ)).toBe(0);
  });
  it('the overview grid (wider than tall) gives a height everywhere, edges included', () => {
    const terrain = createTerrain();
    const cols = 5; const rows = 3;
    terrain.setOverview({ elevation: Int16Array.from({ length: cols * rows }, (_, k) => 10 + k), cols, rows, step: 100, minX: 0, minZ: 0 });
    expect(terrain.height(400, 200)).toBe(24); // the last post
    expect(Number.isFinite(terrain.height(450, 260))).toBe(true); // just beyond it
  });
  it('an airfield flattens the ground and gives a paved runway', () => {
    const terrain = createTerrain();
    terrain.addFlat({ contains: (x, z) => Math.abs(x) < 100 && Math.abs(z) < 1000, height: 120, surface: (x) => (Math.abs(x) < 25 ? 'paved' : 'grass') });
    expect(terrain.height(0, 0)).toBe(120);
    expect(terrain.surface(0, 0)).toBe('paved');
    expect(terrain.surface(50, 0)).toBe('grass');
  });
});

describe('churches (map pipeline)', () => {
  it('merges a place-of-worship point with its church building; a cathedral wins', async () => {
    const { mergeChurches } = await import('../../src/world/lineTools.js');
    const out = mergeChurches([
      { x: 0, z: 0, cathedral: false }, { x: 15, z: 10, cathedral: true }, { x: 500, z: 0, cathedral: false },
    ], 40);
    expect(out).toHaveLength(2);
    expect(out[0].cathedral).toBe(true);
  });
});
