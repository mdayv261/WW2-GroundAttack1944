// Roads, railways and stations as drawn (D50): ribbons face upwards, roadside avenues, station placement.

import { describe, it, expect } from 'vitest';
import { ribbon } from '../../src/render/terrainMesh.js';
import { roadTreeSpots, ROAD_TREES, railClear, RAIL_CLEARANCE, fieldEdgeTreeSpots } from '../../src/render/countrysideMeshes.js';
import { nearestTrack } from '../../src/render/townMeshes.js';
import { TRACK, trackPartAt } from '../../src/render/railTexture.js';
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

describe('railway track (D51)', () => {
  it('texture runs across the track (0 to 1) and along it in sleeper pitches, restarting per line', () => {
    const out = { pos: [], index: [], uv: [] };
    ribbon(flat, [[0, 0], [130, 0], [130, 260]], TRACK.width, out, TRACK.pitch);
    expect(out.uv.length / 2).toBe(out.pos.length / 3);
    for (let k = 0; k < out.uv.length; k += 4) {
      expect(out.uv[k]).toBe(0);
      expect(out.uv[k + 2]).toBe(1);
      expect(out.uv[k + 1]).toBe(out.uv[k + 3]);
    }
    const last = out.uv[out.uv.length - 1];
    expect(last * TRACK.pitch).toBeCloseTo(390, 6); // 130 m + 260 m
    // Each vertex pair sits on the line, the track's width apart.
    expect(Math.hypot(out.pos[0] - out.pos[3], out.pos[2] - out.pos[5])).toBeCloseTo(TRACK.width, 6);
    const second = { pos: [], index: [], uv: [] };
    ribbon(flat, [[500, 500], [600, 500]], TRACK.width, second, TRACK.pitch);
    expect(second.uv[1]).toBe(0);
  });
  it('is twice real size: standard gauge, 2.6 m sleepers', () => {
    expect(TRACK.gauge).toBeCloseTo(2 * 1.435, 6);
    expect(TRACK.sleeperLength).toBeCloseTo(5.2, 6);
    expect(TRACK.width).toBeGreaterThan(TRACK.sleeperLength);
  });
  it('two black rails on the sleepers, ballast between the sleepers and beyond their ends', () => {
    const atM = (m, along) => trackPartAt(0.5 + m / TRACK.width, along);
    const railCentre = TRACK.gauge / 2 + TRACK.railWidth / 2;
    for (const along of [0.05, 0.5]) {
      expect(atM(railCentre, along)).toBe('rail');
      expect(atM(-railCentre, along)).toBe('rail');
    }
    expect(atM(0, 0.5)).toBe('sleeper'); // middle of the sleeper
    expect(atM(0, 0.02)).toBe('ballast'); // between sleepers
    expect(atM(TRACK.sleeperLength / 2 + 0.2, 0.5)).toBe('ballast'); // beyond the sleeper end
    let rails = 0;
    for (let k = 0; k < 1000; k += 1) if (trackPartAt((k + 0.5) / 1000, 0.5) === 'rail') rails += 1;
    expect(rails / 1000).toBeCloseTo((2 * TRACK.railWidth) / TRACK.width, 2);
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

describe('no trees on the railway (D52)', () => {
  // A main line east-west across the tile at 5 km, and a main road crossing it north-south.
  const tile = { i: 20, j: 18, features: { rail: [{ k: 'main', p: [0, 5000, 10000, 5000] }], road: [{ k: 'main', p: [5000, 0, 5000, 10000] }] } };
  const box = tileBounds(tile.i, tile.j);
  const clear = railClear(tile);
  const railZ = box.minZ + 5000;

  it('keeps a corridor clear either side of the track, and nothing else', () => {
    expect(RAIL_CLEARANCE).toBeGreaterThanOrEqual(10);
    expect(clear(box.minX + 3000, railZ)).toBe(false);
    expect(clear(box.minX + 3000, railZ + RAIL_CLEARANCE - 0.5)).toBe(false);
    expect(clear(box.minX + 3000, railZ - RAIL_CLEARANCE + 0.5)).toBe(false);
    expect(clear(box.minX + 3000, railZ + RAIL_CLEARANCE + 0.5)).toBe(true);
    expect(clear(box.minX + 3000, railZ + 400)).toBe(true);
    // Across a cell boundary (cells are 100 m): the line at z = 5000 lies on one.
    expect(clear(box.minX + 3050, railZ - 1)).toBe(false);
    expect(railClear({ i: 1, j: 1, features: {} })(0, 0)).toBe(true);
  });
  it('no roadside avenue tree stands on the line where the road crosses it', () => {
    const open = new Uint8Array(COVER_N * COVER_N).fill(COVER.FIELD);
    const all = roadTreeSpots(tile, open, () => 4.5);
    const kept = roadTreeSpots(tile, open, () => 4.5, clear);
    expect(all.some((s) => Math.abs(s.z - railZ) < RAIL_CLEARANCE)).toBe(true);
    expect(kept.some((s) => Math.abs(s.z - railZ) < RAIL_CLEARANCE)).toBe(false);
    expect(all.length - kept.length).toBeLessThan(12); // only those by the crossing
  });
  it('no field-edge tree on the line; the rest kept', () => {
    const bocage = () => true;
    const all = fieldEdgeTreeSpots(tile, bocage, 0, 40, 25);
    const kept = fieldEdgeTreeSpots(tile, bocage, 0, 40, 25, clear);
    expect(all.some((s) => Math.abs(s.z - railZ) < RAIL_CLEARANCE)).toBe(true);
    expect(kept.every((s) => Math.abs(s.z - railZ) >= RAIL_CLEARANCE)).toBe(true);
    expect(kept.length).toBe(all.filter((s) => Math.abs(s.z - railZ) >= RAIL_CLEARANCE).length);
    expect(kept.length).toBeGreaterThan(100);
  });
});

