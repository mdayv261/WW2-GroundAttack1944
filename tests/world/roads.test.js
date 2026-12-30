// Roads, railways and stations as drawn (D50): ribbons face upwards, roadside avenues, station placement.

import { describe, it, expect } from 'vitest';
import { ribbon } from '../../src/render/terrainMesh.js';
import { roadTreeSpots, ROAD_TREES } from '../../src/render/countrysideMeshes.js';
import { nearestTrack } from '../../src/render/townMeshes.js';
import { tileBounds } from '../../src/world/geo.js';
import { COVER, COVER_N, COVER_STEP } from '../../src/world/tileFormat.js';

const flat = { height: () => 0 };

describe('road, railway and river ribbons', () => {
  it('every triangle faces upwards, so it is drawn from above (the part A bug)', () => {
    for (const pts of [[[0, 0], [300, 0]], [[0, 0], [0, -300]], [[0, 0], [200, 150], [100, 400]]]) {
      const out = { pos: [], index: [] };
      ribbon(flat, pts, 9, out);
      expect(out.index.length).toBeGreaterThan(0);
      for (let k = 0; k < out.index.length; k += 3) {
        const [a, b, c] = [0, 1, 2].map((n) => out.index[k + n] * 3);
        const ux = out.pos[b] - out.pos[a]; const uz = out.pos[b + 2] - out.pos[a + 2];
        const vx = out.pos[c] - out.pos[a]; const vz = out.pos[c + 2] - out.pos[a + 2];
        const normalY = uz * vx - ux * vz; // y part of (b - a) × (c - a)
        expect(normalY).toBeGreaterThan(0);
      }
    }
  });
});

describe('roadside avenues', () => {
  const tile = { i: 20, j: 18, features: { road: [{ k: 'main', p: [1000, 5000, 9000, 5000] }, { k: 'minor', p: [1000, 7000, 9000, 7000] }] } };
  const open = new Uint8Array(COVER_N * COVER_N).fill(COVER.FIELD);

  it('three rows along a main road, two on one side and one on the other; none along a minor road', () => {
    const spots = roadTreeSpots(tile, open, () => 4.5);
    const box = tileBounds(tile.i, tile.j);
    const offsets = new Set(spots.map((s) => Math.round(s.z - (box.minZ + 5000))));
    expect(offsets.size).toBe(3);
    const sides = [...offsets].map(Math.sign);
    expect(Math.abs(sides.reduce((a, b) => a + b, 0))).toBe(1); // two one way, one the other
    expect(spots.every((s) => Math.abs(s.z - (box.minZ + 7000)) > 100)).toBe(true);
    // About one tree per row every spacing along 8 km.
    expect(spots.length).toBeGreaterThan(3 * (8000 / ROAD_TREES.spacing) * 0.95);
  });
  it('no roadside trees through a town', () => {
    const town = Uint8Array.from(open);
    for (let r = 45; r < 56; r += 1) for (let c = 40; c < 60; c += 1) town[r * COVER_N + c] = COVER.TOWN;
    const spots = roadTreeSpots(tile, town, () => 4.5);
    const box = tileBounds(tile.i, tile.j);
    const inTown = spots.filter((s) => {
      const c = Math.floor((s.x - box.minX) / COVER_STEP);
      const r = Math.floor((s.z - box.minZ) / COVER_STEP);
      return town[r * COVER_N + c] === COVER.TOWN;
    });
    expect(inTown).toHaveLength(0);
  });
});

describe('railway stations', () => {
  it('find the track beside them, and none where no railway is drawn', () => {
    const tile = { i: 20, j: 18, features: { rail: [{ k: 'main', p: [0, 5000, 10000, 5000] }] } };
    const box = tileBounds(tile.i, tile.j);
    const t = nearestTrack(tile, box.minX + 4000, box.minZ + 5030, 150);
    expect(t.dist).toBeCloseTo(30, 6);
    expect(Math.abs(t.ux)).toBeCloseTo(1, 6);
    expect(nearestTrack(tile, box.minX + 4000, box.minZ + 5400, 150)).toBeNull();
  });
});
