import { describe, it, expect } from 'vitest';
import { updateControls, RATES } from '../../src/input/inputMapper.js';
import { applyAction, nextPowerLevel } from '../../src/input/actions.js';
import { createKeyboard } from '../../src/input/keyboard.js';
import { createControlInput, POWER } from '../../src/core/controlInput.js';
import { buildModel } from '../../src/physics/aircraftModel.js';
import { AIRCRAFT } from '../../src/aircraft/index.js';

const p47 = buildModel(AIRCRAFT.p47d30);
const fw = buildModel(AIRCRAFT.fw190a8);
const bf = buildModel(AIRCRAFT.bf109g6);

function fakeKeys(held = {}, actions = []) {
  return { axis: (name) => held[name] ?? 0, takeActions: () => actions.splice(0) };
}
const joyReading = (over = {}) => ({ pull: 0, roll: 0, yaw: 0, throttle: null, held: new Set(), pressedNow: [], ...over });

describe('input mapper', () => {
  it('U and I, or their joystick buttons, hold the left and right wheel brakes (D41)', () => {
    const c = createControlInput();
    updateControls(c, p47, fakeKeys({ brakeLeft: 1 }), null, 0.1);
    expect(c).toMatchObject({ brakeLeft: 1, brakeRight: 0, brake: 0 });
    updateControls(c, p47, fakeKeys(), joyReading({ held: new Set(['brakeRight']) }), 0.1);
    expect(c).toMatchObject({ brakeLeft: 0, brakeRight: 1 });
  });
  it('the joystick flies the aircraft when no key is held', () => {
    const c = createControlInput();
    updateControls(c, p47, fakeKeys(), joyReading({ pull: 0.4, roll: -0.2, yaw: 0.1 }), 1 / 60);
    expect(c).toMatchObject({ pitch: 0.4, roll: -0.2, yaw: 0.1 });
  });
  it('a held key wins on its own axis only', () => {
    const c = createControlInput();
    updateControls(c, p47, fakeKeys({ roll: 1 }), joyReading({ pull: 0.4, roll: -0.5 }), 0.1);
    expect(c.pitch).toBe(0.4);
    expect(c.roll).toBeCloseTo(RATES.stick * 0.1, 9);
  });
  it('without a joystick the keyboard stick springs back to centre', () => {
    const c = createControlInput();
    c.roll = 0.5;
    updateControls(c, p47, fakeKeys(), null, 0.1);
    expect(c.roll).toBeCloseTo(0.5 - RATES.centre * 0.1, 9);
    updateControls(c, p47, fakeKeys(), null, 1);
    expect(c.roll).toBe(0);
  });
  it('the slider sets the throttle only when it reports a move; the keys adjust it', () => {
    const c = createControlInput();
    updateControls(c, p47, fakeKeys(), joyReading(), 0.1);
    expect(c.throttle).toBe(0.8);
    updateControls(c, p47, fakeKeys(), joyReading({ throttle: 0.3 }), 0.1);
    expect(c.throttle).toBe(0.3);
    updateControls(c, p47, fakeKeys({ throttle: 1 }), null, 0.5);
    expect(c.throttle).toBeCloseTo(0.3 + RATES.throttle * 0.5, 9);
  });
  it('held trim buttons move the elevator and rudder trim at the trim rate', () => {
    const c = createControlInput();
    updateControls(c, p47, fakeKeys(), joyReading({ held: new Set(['trimUp', 'rudderTrimLeft']) }), 1);
    expect(c.pitchTrim).toBeCloseTo(RATES.trim, 9);
    expect(c.rudderTrim).toBeCloseTo(-RATES.trim, 9);
  });
  it('the Bf 109 has no rudder trim (S11), so rudder trim stays at zero', () => {
    const c = createControlInput();
    updateControls(c, bf, fakeKeys({ rudderTrim: 1 }), null, 1);
    expect(c.rudderTrim).toBe(0);
  });
  it('one-shot buttons and keys go through the same actions; held buttons do not', () => {
    const c = createControlInput();
    const left = updateControls(c, p47, fakeKeys({}, ['gear', 'restart']), joyReading({ pressedNow: ['flapsDown', 'trimUp'] }), 0.01);
    expect(c.gearDown).toBe(true);
    expect(c.flaps).toBeCloseTo(0.25, 9); // 10° of the P-47's 40°
    expect(left).toEqual(['restart']);
  });
});

describe('actions', () => {
  it('power cycles through the levels each aircraft has', () => {
    expect(nextPowerLevel(POWER.NORMAL, fw)).toBe(POWER.EMERGENCY);
    expect(nextPowerLevel(POWER.EMERGENCY, fw)).toBe(POWER.BOOST);
    expect(nextPowerLevel(POWER.BOOST, fw)).toBe(POWER.NORMAL);
    expect(nextPowerLevel(POWER.NORMAL, bf)).toBe(POWER.EMERGENCY); // 1.42 ata (S6, S7)
    expect(nextPowerLevel(POWER.EMERGENCY, bf)).toBe(POWER.BOOST); // MW 50
    expect(nextPowerLevel(POWER.NORMAL, buildModel(AIRCRAFT.typhoon1b))).toBe(POWER.NORMAL);
  });
  it('flaps move 10° a press, down to full and back up, stopping at each end (D48)', () => {
    const c = createControlInput();
    const deg = () => Math.round(c.flaps * 40);
    const seen = [];
    for (let i = 0; i < 5; i += 1) { applyAction('flapsDown', c, p47); seen.push(deg()); }
    expect(seen).toEqual([10, 20, 30, 40, 40]);
    applyAction('flapsUp', c, p47);
    expect(deg()).toBe(30);
  });
  it('Mosquito: the last step reaches its full 45°; the Fw 190 keeps up / take-off / landing (D48)', () => {
    const mosquito = buildModel(AIRCRAFT.mosquitofb6);
    const c = createControlInput();
    for (let i = 0; i < 5; i += 1) applyAction('flapsDown', c, mosquito);
    expect(c.flaps * 45).toBeCloseTo(45, 9);
    applyAction('flapsUp', c, mosquito);
    expect(c.flaps * 45).toBeCloseTo(40, 9);
    const fw = buildModel(AIRCRAFT.fw190a8);
    const f = createControlInput();
    const angles = [];
    for (let i = 0; i < 3; i += 1) { applyAction('flapsDown', f, fw); angles.push(Math.round(f.flaps * 60)); }
    expect(angles).toEqual([10, 60, 60]);
  });
});

describe('keyboard', () => {
  function fakeTarget() {
    const handlers = {};
    return {
      addEventListener: (type, fn) => { handlers[type] = fn; },
      send: (type, code, tagName = 'BODY', shiftKey = false) => handlers[type]({ code, shiftKey, repeat: false, target: { tagName }, preventDefault() {} }),
    };
  }
  it('ignores keys typed into a text box or menu', () => {
    const t = fakeTarget();
    const k = createKeyboard(t);
    t.send('keydown', 'KeyG', 'INPUT');
    t.send('keydown', 'ArrowLeft', 'SELECT');
    expect(k.takeActions()).toEqual([]);
    expect(k.axis('roll')).toBe(0);
    t.send('keydown', 'KeyG');
    t.send('keydown', 'ArrowLeft');
    expect(k.takeActions()).toEqual(['gear']);
    expect(k.axis('roll')).toBe(-1);
  });
  it('F lowers the flaps a step and Shift+F raises them (D48)', () => {
    const t = fakeTarget();
    const k = createKeyboard(t);
    t.send('keydown', 'KeyF');
    t.send('keyup', 'KeyF');
    t.send('keydown', 'KeyF', 'BODY', true);
    expect(k.takeActions()).toEqual(['flapsDown', 'flapsUp']);
  });
});
