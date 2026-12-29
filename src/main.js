// Entry point. Phase 1: choose an aircraft, air start, and fly it with the keyboard. The physics
// runs at a fixed 120 Hz (core/fixedStepLoop.js); the screen draws the latest state.

import { createScene } from './render/scene.js';
import { createFixedStepLoop } from './core/fixedStepLoop.js';
import { createControlInput } from './core/controlInput.js';
import { AIRCRAFT } from './aircraft/index.js';
import { buildModel } from './physics/aircraftModel.js';
import { createFlightState, step } from './physics/flightModel.js';
import { levelTrim } from './physics/performance.js';
import { createKeyboard } from './input/keyboard.js';
import { createAircraftPlaceholder } from './render/aircraftPlaceholder.js';
import { createChaseCamera } from './render/chaseCamera.js';
import { createDebugOverlay } from './ui/debugOverlay.js';
import { createTestPanel } from './ui/testPanel.js';

const { renderer, scene, camera, followGround } = createScene(document.getElementById('app'));
const status = document.getElementById('status');
const overlay = createDebugOverlay(document.getElementById('flightdata'));
const keyboard = createKeyboard();
const chase = createChaseCamera(camera);

const sim = { model: null, state: null, controls: createControlInput(), mesh: null, start: null, paused: false };

function airStart(start) {
  sim.start = start;
  sim.model = buildModel(AIRCRAFT[start.id]);
  const trim = levelTrim(sim.model, start.speed, start.altitude, sim.model.mass.reference, 0.7);
  sim.state = createFlightState(sim.model, { ...start, pitch: trim?.pitch ?? 0 });
  sim.controls = createControlInput();
  sim.controls.throttle = 0.7;
  // Start trimmed: set the elevator trim to hold level flight hands-off (within its range).
  sim.controls.pitchTrim = trim ? Math.max(-1, Math.min(1, trim.elevator / sim.model.controls.trim)) : 0;
  if (sim.mesh) scene.remove(sim.mesh);
  sim.mesh = createAircraftPlaceholder(sim.model);
  scene.add(sim.mesh);
  chase.reset();
}

const loop = createFixedStepLoop({
  step: (dt) => {
    if (!sim.state || sim.paused) return;
    step(sim.model, sim.state, sim.controls, dt);
  },
});

createTestPanel(document.getElementById('panel'), AIRCRAFT, airStart).start();

let lastMs = performance.now();
let frames = 0;
let secondStart = lastMs;
let fps = 0;

function frame(nowMs) {
  const dt = Math.min(0.1, (nowMs - lastMs) / 1000);
  lastMs = nowMs;
  for (const cmd of keyboard.update(sim.controls, dt, sim.model)) {
    if (cmd === 'restart') airStart(sim.start);
    if (cmd === 'pause') sim.paused = !sim.paused;
    if (cmd === 'overlay') overlay.toggle();
  }
  loop.advance(dt);

  if (sim.state) {
    const { pos, q } = sim.state;
    sim.mesh.position.set(pos.x, pos.y, pos.z);
    sim.mesh.quaternion.set(q.x, q.y, q.z, q.w);
    chase.update(sim.mesh, dt);
    followGround(pos.x, pos.z);
    overlay.update(sim.model, sim.state, sim.controls);
  }
  renderer.render(scene, camera);

  frames += 1;
  if (nowMs - secondStart >= 1000) {
    fps = frames;
    frames = 0;
    secondStart = nowMs;
  }
  status.textContent = `${fps} frames/s${sim.paused ? ' · PAUSED (P)' : ''}`;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
