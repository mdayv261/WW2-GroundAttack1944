// Sound (D61): the pure rules: engine note from rpm and cylinders, distance delay and fading, the
// limit on shots sounded, and every aircraft and gun has a sound.

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { walk } from '../../src/aircraft/common.js';
import { ENGINE_SOUND, GUN_SOUND, firingFrequency, atDistance, shotsToPlay, SOUND_SPEED, MAX_SHOTS_PER_SECOND, latencyWarning } from '../../src/audio/soundData.js';
import { AIRCRAFT } from '../../src/aircraft/index.js';
import { GUNS } from '../../src/weapons/weaponData.js';

const doc = readFileSync(fileURLToPath(new URL('../../docs/AIRCRAFT_DATA.md', import.meta.url)), 'utf8');
const sourceIds = new Set([...doc.matchAll(/^\| (S\d+) \|/gm)].map((m) => m[1]));

describe('sound data', () => {
  it('every aircraft has an engine sound; cylinder counts sourced or estimates with a reason', () => {
    for (const id of Object.keys(AIRCRAFT)) expect(ENGINE_SOUND[id], id).toBeDefined();
    walk(ENGINE_SOUND, (leaf, path) => {
      expect(typeof leaf, path).toBe('object');
      if (leaf.kind === 'sourced') expect(sourceIds.has(leaf.source)).toBe(true);
      if (leaf.kind === 'estimate') expect(leaf.reason.length).toBeGreaterThan(10);
    });
  });
  it('every gun has a sound, the heavier ones deeper and longer', () => {
    for (const g of Object.keys(GUNS)) expect(GUN_SOUND[g], g).toBeDefined();
    expect(GUN_SOUND.mk108.freq).toBeLessThan(GUN_SOUND.hispano20.freq);
    expect(GUN_SOUND.hispano20.freq).toBeLessThan(GUN_SOUND.browning50.freq);
    expect(GUN_SOUND.browning50.freq).toBeLessThan(GUN_SOUND.browning303.freq);
    expect(GUN_SOUND.mk108.decay).toBeGreaterThan(GUN_SOUND.browning303.decay);
  });
});

describe('sound rules', () => {
  it('a piston engine\'s note: an 18-cylinder radial at 2,700 rpm fires 405 times a second; a V12 at 3,000 rpm 300', () => {
    expect(firingFrequency(2700, 18)).toBe(405);
    expect(firingFrequency(3000, 12)).toBe(300);
  });
  it('a burst 1 km away is heard about 3 s later and much fainter', () => {
    const near = atDistance(10, 120);
    const far = atDistance(1000, 120);
    expect(near).toEqual({ delay: 10 / SOUND_SPEED, gain: 1 });
    expect(far.delay).toBeCloseTo(2.94, 2);
    expect(far.gain).toBeCloseTo(0.12, 2);
  });
  it('a P-47\'s eight .50s (about 107 shots a second) are sounded at no more than the limit', () => {
    const dt = 1 / 75;
    expect(shotsToPlay(Math.round(107 * dt), dt)).toBeLessThanOrEqual(Math.max(1, Math.round(MAX_SHOTS_PER_SECOND * dt)));
    expect(shotsToPlay(1, dt)).toBe(1);
    expect(shotsToPlay(0, dt)).toBe(0);
  });
});

describe('sound output delay notice', () => {
  it('warns of a long output delay such as AirPlay\'s 2 s; says nothing for a normal output or when unknown', () => {
    expect(latencyWarning(2.008)).toMatch(/2\.0 s delay/);
    expect(latencyWarning(0.02)).toBeNull();
    expect(latencyWarning(undefined)).toBeNull();
  });
});

