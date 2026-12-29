// Twin engine levers (src/input/twinLevers.js): selecting engines, stopping and starting, feathering.

import { describe, it, expect } from 'vitest';
import { createTwinLevers, applyTwinLevers, selectNextEngine, toggleRunning, toggleFeather } from '../../src/input/twinLevers.js';
import { createControlInput } from '../../src/core/controlInput.js';

const twin = { jet: false, propeller: {} };

describe('twin levers', () => {
  it('the throttle moves both engines, then only the selected one', () => {
    const c = createControlInput();
    const levers = createTwinLevers(c, 2);
    c.throttle = 0.9;
    applyTwinLevers(levers, c);
    expect(c.engines.map((e) => e.throttle)).toEqual([0.9, 0.9]);
    expect(selectNextEngine(levers, c)).toMatch(/left/);
    c.throttle = 0.2;
    applyTwinLevers(levers, c);
    expect(c.engines.map((e) => e.throttle)).toEqual([0.2, 0.9]);
    selectNextEngine(levers, c); // right: the keyboard throttle starts from the right engine's setting
    expect(c.throttle).toBe(0.9);
    selectNextEngine(levers, c);
    expect(levers.selected).toBe('both');
  });
  it('L stops the selected engine and starts it again, counting a start request', () => {
    const c = createControlInput();
    const levers = createTwinLevers(c, 2);
    selectNextEngine(levers, c); // left
    expect(toggleRunning(levers, c, [true, true])).toMatch(/stopped/);
    expect(c.engines[0].run).toBe(false);
    expect(c.engines[1].run).toBe(true);
    expect(toggleRunning(levers, c, [false, true])).toMatch(/starting/);
    expect(c.engines[0].run).toBe(true);
    expect(c.engines[0].start).toBe(1);
  });
  it('on a single-engine fighter L stops and starts its one engine', () => {
    const c = createControlInput();
    const levers = createTwinLevers(c, 1);
    expect(toggleRunning(levers, c, [true])).toBe('Engine stopped');
    expect(c.engines[0].run).toBe(false);
  });
  it('feathering needs one engine selected and a propeller', () => {
    const c = createControlInput();
    const levers = createTwinLevers(c, 2);
    expect(toggleFeather(levers, c, twin)).toMatch(/Select one engine/);
    selectNextEngine(levers, c);
    expect(toggleFeather(levers, c, twin)).toMatch(/feathered/);
    expect(c.engines[0].feather).toBe(true);
    expect(toggleFeather(levers, c, { jet: true, propeller: null })).toMatch(/No propeller/);
  });
});
