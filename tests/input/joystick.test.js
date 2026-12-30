// Joystick: adapted with Battle of Britain's tests (D35). Fake devices stand in for the Logitech Extreme 3D Pro;
// the real stick is checked by the product owner in the browser.

import { describe, it, expect } from 'vitest';
import { Joystick, choosePad, hatDirection, DEFAULT_MAPPING, migrateTrimButtons, MAPPING_VERSION, centred, sensitivity, SENSITIVITIES, shape, DEADZONES } from '../../src/input/joystick.js';

const HAT_CENTRED = 1.2857;

/** A joystick reading the given axes and pressed buttons, with storage kept in a plain object. */
function stick(axes, store = {}) {
  globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } };
  const joy = new Joystick();
  const buttons = Array.from({ length: 12 }, () => ({ pressed: false }));
  joy.poll = () => (joy.pad = { id: 'Logitech Extreme 3D Pro (Vendor: 046d Product: c215)', axes, buttons });
  joy.poll();
  return { joy, axes, buttons, store, flight: {} };
}

describe('joystick buttons and hat', () => {
  it('decodes the eight hat directions and the centred hat', () => {
    expect(hatDirection(-1)).toBe(0);
    expect(hatDirection(-1 + 2 / 7)).toBe(1);
    expect(hatDirection(-1 + 4 / 7)).toBe(2);
    expect(hatDirection(1)).toBe(7);
    expect(hatDirection(HAT_CENTRED)).toBeNull();
    expect(hatDirection(undefined)).toBeNull();
  });
  it('uses the product owner\'s layout (trim nose down 5, nose up 3; flaps 4 and 6, brakes 12, gear 11, view 10)', () => {
    const printed = (name) => DEFAULT_MAPPING.buttons[name] + 1;
    expect([printed('trimDown'), printed('trimUp'), printed('flapsUp'), printed('flapsDown')]).toEqual([5, 3, 4, 6]);
    expect([printed('brake'), printed('gear'), printed('view')]).toEqual([12, 11, 10]);
    expect([printed('fireMg'), printed('fireCannon'), printed('power'), printed('diveFlaps')]).toEqual([1, 2, 7, 9]);
    expect(DEFAULT_MAPPING.throttle.invert).toBe(true);
    expect(DEFAULT_MAPPING.yaw.axis).toBe(5);
    expect(DEFAULT_MAPPING.throttle.axis).toBe(6);
  });
  it('held commands are reported while held; others once per press', () => {
    const { joy, buttons, flight } = stick([0, 0, 0, 0, 0, 0, -1, 0, 0, HAT_CENTRED]);
    buttons[4].pressed = true; // button 5: trim nose down
    buttons[10].pressed = true; // undercarriage
    let r = joy.reading(flight);
    expect(r.held.has('trimDown')).toBe(true);
    expect(r.pressedNow).toEqual(['gear']);
    r = joy.reading(flight);
    expect(r.held.has('trimDown')).toBe(true);
    expect(r.pressedNow).toEqual([]); // still held: not pressed again
  });
  it('a layout saved before the swap has its trim buttons swapped once; one the owner changed is left alone', () => {
    expect(migrateTrimButtons({ trimDown: 2, trimUp: 4 }, 1)).toEqual({ trimDown: 4, trimUp: 2 });
    expect(migrateTrimButtons({ trimDown: 7, trimUp: 4 }, 1)).toEqual({ trimDown: 7, trimUp: 4 });
    expect(migrateTrimButtons({ trimDown: 2, trimUp: 4 }, MAPPING_VERSION)).toEqual({ trimDown: 2, trimUp: 4 }); // chosen after the swap
  });
  it('loads an old saved layout with the trim buttons swapped', () => {
    const saved = { ...structuredClone(DEFAULT_MAPPING), version: 1 };
    Object.assign(saved.buttons, { trimDown: 2, trimUp: 4 });
    const { joy } = stick([0, 0, 0, 0, 0, 0, -1, 0, 0, HAT_CENTRED], { 'groundAttack1944.joystick': JSON.stringify(saved) });
    expect(joy.mapping.buttons.trimDown).toBe(4);
    expect(joy.mapping.buttons.trimUp).toBe(2);
  });
});

describe('choosing the joystick', () => {
  it('picks the Logitech stick even when a keyboard receiver is listed first', () => {
    const keychron = { id: 'Keychron Link (Vendor: 3434 Product: d038)', axes: [0, 0], buttons: [] };
    const logitech = { id: 'Logitech Extreme 3D Pro (Vendor: 046d Product: c215)', axes: Array(10).fill(0), buttons: [] };
    expect(choosePad([keychron, logitech])).toBe(logitech);
    const other = { id: 'Some Stick', axes: Array(6).fill(0), buttons: [] };
    expect(choosePad([keychron, other])).toBe(other); // no Logitech: the one with enough axes
    expect(choosePad([])).toBeNull();
  });
});

describe('throttle slider', () => {
  it('takes over only once moved in each flight', () => {
    const { joy, axes, flight } = stick([0, 0, 0, 0, 0, 0, -0.2, 0, 0, HAT_CENTRED]);
    expect(joy.reading(flight).throttle).toBeNull();
    axes[6] = -1; // pushed fully forward (reversed axis): full throttle
    expect(joy.reading(flight).throttle).toBeCloseTo(1, 9);
    expect(joy.reading({}).throttle).toBeNull(); // a new flight keeps its own throttle until moved again
  });
});

describe('joystick neutral calibration', () => {
  it('a twist reading 0.15 hands off gives right rudder until its neutral is set, then none', () => {
    const { joy, flight } = stick([0, 0, 0, 0, 0, 0.15, -1, 0, 0, HAT_CENTRED]);
    expect(joy.reading(flight).yaw).toBeGreaterThan(0.1); // the fault the product owner found
    joy.setCentre(5);
    expect(joy.reading(flight).yaw).toBe(0);
  });
  it('full twist still gives full rudder each way', () => {
    const { joy, axes, flight } = stick([0, 0, 0, 0, 0, 0.15, -1, 0, 0, HAT_CENTRED]);
    joy.setCentre(5);
    axes[5] = 1;
    expect(joy.reading(flight).yaw).toBeCloseTo(1, 6);
    axes[5] = -1;
    expect(joy.reading(flight).yaw).toBeCloseTo(-1, 6);
    expect(centred(0.575, 0.15)).toBeCloseTo(0.5, 6);
  });
  it('is saved with the mapping and kept on reload; clearing restores the raw reading', () => {
    const { joy, store } = stick([0, 0, 0, 0, 0, 0.15, -1, 0, 0, HAT_CENTRED]);
    joy.setCentre(5);
    const again = stick([0, 0, 0, 0, 0, 0.15, -1, 0, 0, HAT_CENTRED], store).joy;
    expect(again.mapping.centres[5]).toBeCloseTo(0.15, 6);
    expect(again.mapping.buttons).toEqual(DEFAULT_MAPPING.buttons);
    joy.clearCentres();
    expect(joy.axis(5)).toBeCloseTo(0.15, 6);
  });
  it('sets only axes 0-5: the throttle slider and hat are left as they read', () => {
    const { joy } = stick([0.02, -0.03, 0, 0, 0, 0.15, -0.4, 0, 0, HAT_CENTRED]);
    for (let i = 0; i < 10; i += 1) joy.setCentre(i);
    expect(Object.keys(joy.mapping.centres).map(Number)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(joy.axis(6)).toBe(-0.4);
    expect(joy.axis(0)).toBe(0);
  });
});

describe('joystick sensitivity and dead zone', () => {
  it('Normal is a straight line; Low gives less at half stick and High more; full stick is always full', () => {
    expect(sensitivity(0.5, 1)).toBe(0.5);
    const { joy, flight } = stick([0.5, 0, 0, 0, 0, 0, -1, 0, 0, HAT_CENTRED]);
    const normal = joy.reading(flight).roll;
    joy.mapping.roll.curve = 1.5;
    expect(joy.reading(flight).roll).toBeLessThan(normal * 0.8);
    joy.mapping.roll.curve = 0.8;
    expect(joy.reading(flight).roll).toBeGreaterThan(normal * 1.1);
    for (const [, k] of SENSITIVITIES) {
      expect(sensitivity(1, k)).toBe(1);
      expect(sensitivity(-1, k)).toBe(-1);
    }
  });
  it('a 20% rudder dead zone gives no rudder for a twist resting anywhere from 0.00 to 0.17, and full rudder at full twist', () => {
    const { joy, axes, flight } = stick([0, 0, 0, 0, 0, 0.15, -1, 0, 0, HAT_CENTRED]);
    joy.mapping.yaw.deadzone = 0.2;
    for (const rest of [0, 0.004, 0.15, 0.17, -0.1]) {
      axes[5] = rest;
      expect(joy.reading(flight).yaw).toBe(0);
    }
    axes[5] = 1;
    expect(joy.reading(flight).yaw).toBeCloseTo(1, 9);
    for (const d of DEADZONES) expect(shape(1, d)).toBeCloseTo(1, 9);
  });
  it('pulling the stick back gives positive pitch (nose up)', () => {
    const { joy, flight } = stick([0, 0.8, 0, 0, 0, 0, -1, 0, 0, HAT_CENTRED]);
    expect(joy.reading(flight).pull).toBeGreaterThan(0.7);
  });
});
