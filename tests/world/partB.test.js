// Phase 4 part B world data: forest thinning, the bocage, landmarks and airfield layouts.

import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { keepForest, inBocage, hash2, bocageRowOffset, COUNTRYSIDE, COUNTRYSIDE_1944 } from '../../src/world/countryside1944.js';
import { LANDMARKS_1944, LANDMARKS } from '../../src/world/landmarks1944.js';
import { AIRFIELDS } from '../../src/world/airfieldFlats.js';
import { airfieldLayout, itemFits } from '../../src/world/airfieldLayout.js';
import { decodeTile, COVER, COVER_N } from '../../src/world/tileFormat.js';
import { walk } from '../../src/aircraft/common.js';
import { AREA } from '../../src/world/geo.js';

const doc = readFileSync(fileURLToPath(new URL('../../docs/MAP_DATA.md', import.meta.url)), 'utf8');
const sourceIds = new Set([...doc.matchAll(/^\| (S\d+) \|/gm)].map((m) => m[1]));
const traceable = (data) => walk(data, (leaf, path) => {
  expect(typeof leaf, `${path} is a bare number`).toBe('object');
  if (leaf.kind === 'sourced') expect(sourceIds.has(leaf.source), `unknown source ${leaf.source}`).toBe(true);
  if (leaf.kind === 'estimate') expect(leaf.reason.length).toBeGreaterThan(10);
});

describe('forest thinning (A3)', () => {
  it('keeps the inside of a large forest and drops more at its edges and in small woods', () => {
    const big = (c, r) => Math.abs(c) < 40 && Math.abs(r) < 40;
    let inside = 0;
    for (let k = 0; k < 200; k += 1) if (keepForest(big, 0, 0, k, 3 * k)) inside += 1;
    expect(inside).toBe(200);
    const copse = (c, r) => Math.abs(c) <= 1 && Math.abs(r) <= 1; // a 300 m wood
    let small = 0;
    for (let k = 0; k < 200; k += 1) if (keepForest(copse, 0, 0, k, 3 * k)) small += 1;
    expect(small).toBe(0);
  });
  it('keeps about 70% of the mapped forest across the map tiles (S59)', () => {
    const dir = fileURLToPath(new URL('../../public/map/tiles/', import.meta.url));
    const files = readdirSync(dir).filter((f, k) => k % 25 === 0);
    let forest = 0;
    let kept = 0;
    for (const f of files) {
      const t = decodeTile(new Uint8Array(inflateSync(readFileSync(dir + f))));
      const isF = (c, r) => c >= 0 && r >= 0 && c < COVER_N && r < COVER_N && t.cover[r * COVER_N + c] === COVER.FOREST;
      for (let r = 0; r < COVER_N; r += 1) for (let c = 0; c < COVER_N; c += 1) {
        if (!isF(c, r)) continue;
        forest += 1;
        if (keepForest(isF, c, r, t.i * COVER_N + c, t.j * COVER_N + r)) kept += 1;
      }
    }
    expect(forest).toBeGreaterThan(10000);
    expect(kept / forest).toBeGreaterThan(COUNTRYSIDE.forestKept - 0.05);
    expect(kept / forest).toBeLessThan(COUNTRYSIDE.forestKept + 0.05);
  });
  it('the random choice is repeatable', () => {
    expect(hash2(12, 34, 5)).toBe(hash2(12, 34, 5));
    expect(hash2(12, 34, 5)).not.toBe(hash2(12, 35, 5));
  });
});

describe('bocage (A10)', () => {
  it('covers the Bessin west of Caen and the Pays d\'Auge, not the Caen plain or the Beauce', () => {
    expect(inBocage(49.08, -0.65)).toBe(true); // Villers-Bocage
    expect(inBocage(49.15, 0.23)).toBe(true); // Lisieux, Pays d'Auge
    expect(inBocage(49.18, -0.37)).toBe(false); // Caen
    expect(inBocage(48.45, 1.49)).toBe(false); // Chartres, the Beauce
  });
  it('field rows are staggered by whole metres, the same in the shader and the field-edge trees', () => {
    expect(bocageRowOffset(0)).toBe(0);
    expect(bocageRowOffset(1)).toBe(37);
    expect(bocageRowOffset(3)).toBe(1);
    expect(bocageRowOffset(-1)).toBe(COUNTRYSIDE.bocageField - 37);
  });
  it('every countryside value is sourced or an estimate with a reason', () => traceable(COUNTRYSIDE_1944));
});

describe('landmarks (S58)', () => {
  it.each(LANDMARKS_1944.map((l) => [l.name, l]))('%s: every value is sourced or an estimate with a reason', (_, l) => traceable(l));
  it('all lie inside the game area; spire tops are above their towers and naves', () => {
    for (const l of LANDMARKS) {
      expect(l.lat).toBeGreaterThan(AREA.south);
      expect(l.lat).toBeLessThan(AREA.north);
      if (l.kind !== 'cathedral') continue;
      for (const t of l.westTowers) expect(t.top).toBeGreaterThanOrEqual(t.body);
      if (l.crossingSpire) expect(l.crossingSpire).toBeGreaterThan(l.nave);
    }
  });
  it('Rouen\'s 151 m spire is the tallest cathedral; Évreux has no spire in 1944', () => {
    const tallest = Math.max(...LANDMARKS.filter((l) => l.kind === 'cathedral').map((l) => Math.max(l.crossingSpire ?? 0, ...l.westTowers.map((t) => t.top))));
    expect(tallest).toBe(151);
    const evreux = LANDMARKS.find((l) => l.id === 'evreux');
    expect(evreux.crossingSpire).toBeNull();
    expect(evreux.westTowers.every((t) => t.top === t.body)).toBe(true);
  });
});

describe('airfield buildings (A12)', () => {
  it.each(AIRFIELDS.map((g) => [g.name, g]))('%s: everything stands on the level ground, off the runway', (_, g) => {
    const items = airfieldLayout(g);
    expect(items.some((i) => i.type === 'windsock')).toBe(true);
    expect(items.some((i) => i.type === (g.side === 'German' ? 'hangar' : 'tent'))).toBe(true);
    for (const item of items) expect(itemFits(g, item), `${item.type} at ${item.along}, ${item.across}`).toBe(true);
  });
});
