// Place names near the aircraft (D56).

import { describe, it, expect } from 'vitest';
import { namesInRange, LABELS } from '../../src/world/placeNames.js';
import { AIRFIELDS } from '../../src/world/airfieldFlats.js';

describe('place names within 10 miles', () => {
  const places = [
    { n: 'Near', k: 'town', x: 500, z: 0 }, // 5 km (tens of metres)
    { n: 'Edge', k: 'city', x: 1550, z: 0 }, // 15.5 km: fading
    { n: 'Far', k: 'town', x: 1700, z: 0 }, // 17 km
    { n: 'Hamlet', k: 'village', x: 100, z: 0 },
  ];
  it('the range is 10 miles', () => expect(LABELS.range).toBeCloseTo(16093.44, 2));
  it('towns and cities inside the range, nearest first; villages and far towns left out', () => {
    const names = namesInRange(places, [], 0, 0);
    expect(names.map((n) => n.name)).toEqual(['Near', 'Edge']);
    expect(names[0].opacity).toBe(1);
    expect(names[1].opacity).toBeGreaterThan(0);
    expect(names[1].opacity).toBeLessThan(1);
  });
  it('every airfield within range, with its side', () => {
    const g = AIRFIELDS.find((a) => a.id === 'evreux');
    const names = namesInRange([], AIRFIELDS, g.x + 3000, g.z);
    const ev = names.find((n) => n.name === 'Évreux');
    expect(ev).toMatchObject({ kind: 'airfield', side: 'German' });
    expect(names.every((n) => n.d <= LABELS.range)).toBe(true);
    // The Allied landing grounds are clustered: several within 10 miles of B-3.
    const b3 = AIRFIELDS.find((a) => a.id === 'B-3');
    expect(namesInRange([], AIRFIELDS, b3.x, b3.z).filter((n) => n.side === 'Allied').length).toBeGreaterThan(4);
  });
});
