// Phase 6: the AI flies through the same controls: it turns onto a heading and holds its height.

import { describe, it, expect } from 'vitest';
import { AIRCRAFT } from '../../src/aircraft/index.js';
import { buildModel } from '../../src/physics/aircraftModel.js';
import { createFlightState, step } from '../../src/physics/flightModel.js';
import { createControlInput } from '../../src/core/controlInput.js';
import { steer, createSteering, headingDir } from '../../src/ai/steering.js';
import { attitudeOf, angleDiff } from '../../src/physics/autopilot.js';

function fly(id, heading, seconds, opts = {}) {
  const model = buildModel(AIRCRAFT[id]);
  const state = createFlightState(model, { altitude: 2000, speed: opts.speed ?? 150, heading: opts.start ?? 0 });
  const mem = createSteering();
  const c = createControlInput();
  let minY = state.pos.y;
  let maxG = 0;
  for (let k = 0; k < seconds * 120; k += 1) {
    const climb = Math.max(-0.3, Math.min(0.3, (2000 - state.pos.y) / 300));
    Object.assign(c, steer(state, { dir: headingDir(heading, climb), maxG: opts.maxG ?? 4, throttle: 0.9 }, mem, 1 / 120));
    step(model, state, c, 1 / 120);
    minY = Math.min(minY, state.pos.y);
    maxG = Math.max(maxG, state.out.nz ?? 1);
  }
  return { state, minY, maxG };
}

describe('AI steering', () => {
  it.each(['p47d30', 'fw190a8', 'typhoon1b', 'bf109g6', 'me262a1a', 'mosquitofb6', 'p38j25'])('%s turns round to the reverse heading and holds its height', (id) => {
    const r = fly(id, Math.PI, 40);
    expect(r.state.crashed).toBe(false);
    expect(Math.abs(angleDiff(attitudeOf(r.state).heading, 180))).toBeLessThan(10);
    expect(Math.abs(r.state.pos.y - 2000)).toBeLessThan(250);
  });
  it('keeps within its g limit in a hard turn', () => {
    const r = fly('fw190a8', Math.PI / 2, 15, { maxG: 3.5 });
    expect(r.maxG).toBeLessThan(4.2);
  });
});
