// Every number in each aircraft data file must say where it came from: a source ID listed in
// docs/AIRCRAFT_DATA.md, an estimate with a reason, or a calibration naming its target.

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { AIRCRAFT } from '../src/aircraft/index.js';
import { SHARED, walk } from '../src/aircraft/common.js';

const doc = readFileSync(fileURLToPath(new URL('../docs/AIRCRAFT_DATA.md', import.meta.url)), 'utf8');
const sourceIds = new Set([...doc.matchAll(/^\| (S\d+) \|/gm)].map((m) => m[1]));

function leaves(obj) {
  const out = [];
  walk(obj, (leaf, path) => out.push({ leaf, path }));
  return out;
}

describe.each([['shared estimates', SHARED], ...Object.entries(AIRCRAFT)])('data file: %s', (_, data) => {
  const all = leaves(data);
  it('has no bare numbers', () => {
    const bare = all.filter(({ leaf }) => typeof leaf === 'number').map(({ path }) => path);
    expect(bare).toEqual([]);
  });
  it.each(all.filter(({ leaf }) => typeof leaf === 'object').map(({ leaf, path }) => [path, leaf]))('%s is traceable', (path, leaf) => {
    if (leaf.kind === 'sourced') expect(sourceIds.has(leaf.source), `unknown source ${leaf.source}`).toBe(true);
    if (leaf.kind === 'estimate') expect(leaf.reason.length).toBeGreaterThan(10);
    if (leaf.kind === 'calibrated') {
      expect(leaf.fittedTo.length).toBeGreaterThan(10);
      expect(Number.isFinite(Array.isArray(leaf.value) ? leaf.value[1] : leaf.value)).toBe(true);
    }
  });
});
