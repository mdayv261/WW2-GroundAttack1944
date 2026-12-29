// Entry point. Choose an aircraft, air start, and fly with the joystick (Logitech Extreme 3D Pro)
// or the keyboard. The physics runs at a fixed 120 Hz (core/fixedStepLoop.js); the screen draws
// the latest state.

import { createScene } from './render/scene.js';
import { createFixedStepLoop } from './core/fixedStepLoop.js';
import { createControlInput } from './core/controlInput.js';
import { AIRCRAFT } from './aircraft/index.js';
import { buildModel } from './physics/aircraftModel.js';
import { createFlightState, step } from './physics/flightModel.js';
import { levelTrim } from './physics/performance.js';
import { createKeyboard } from './input/keyboard.js';
import { Joystick } from './input/joystick.js';
import { updateControls } from './input/inputMapper.js';
import { createAircraftPlaceholder } from './render/aircraftPlaceholder.js';
import { createChaseCamera } from './render/chaseCamera.js';
import { createDebugOverlay } from './ui/debugOverlay.js';
import { createTestPanel } from './ui/testPanel.js';
import { createInstruments } from './ui/instruments.js';
import { JoystickPanel } from './ui/joystickPanel.js';

const START_THROTTLE = 0.7;
const NOTICE_SECONDS = 4;

const { renderer, scene, camera, followGround } = createScene(document.getElementById('app'));
const status = document.getElementById('status');
const noticeEl = document.getElementById('notice');
const overlay = createDebugOverlay(document.getElementById('flightdata'));
const instruments = createInstruments(document.getElementById('instruments'));
const keyboard = createKeyboard();
const chase = createChaseCamera(camera);

let noticeUntil = 0;
function notice(text) {
  noticeEl.textContent = text;
  noticeEl.style.display = 'block';
  noticeUntil = performance.now() + NOTICE_SECONDS * 1000;
}
const joystick = new Joystick();
const joystickPanel = new JoystickPanel(joystick);
let joystickSeen = false;

const sim = { model: null, state: null, controls: createControlInput(), mesh: null, start: null, paused: false };

function airStart(start) {
  sim.start = start;
  sim.model = buildModel(AIRCRAFT[start.id]);
  const trim = levelTrim(sim.model, start.speed, start.altitude, sim.model.mass.reference, START_THROTTLE);
  sim.state = createFlightState(sim.model, { ...start, pitch: trim?.pitch ?? 0 });
  sim.controls = createControlInput();
  sim.controls.throttle = START_THROTTLE;
  // Start trimmed: elevator trim set to hold level flight hands-off (within its range).
  sim.controls.pitchTrim = trim ? Math.max(-1, Math.min(1, trim.elevator / sim.model.controls.trim)) : 0;
  if (sim.mesh) scene.remove(sim.mesh);
  sim.mesh = createAircraftPlaceholder(sim.model);
  scene.add(sim.mesh);
  chase.reset();
}

function handle(action) {
  if (action === 'restart') airStart(sim.start);
  else if (action === 'pause') sim.paused = !sim.paused;
  else if (action === 'readout') overlay.toggle();
  else if (action === 'joystickPanel') joystickPanel.toggle();
  // 'view' and 'fire' arrive in Phase 2 part B and Phase 5.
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
  const joy = joystick.reading(sim.controls);
  if (joy && !joystickSeen) notice('Joystick found (J shows its controls)');
  joystickSeen = Boolean(joy);
  for (const action of updateControls(sim.controls, sim.model, keyboard, joy, dt)) handle(action);
  loop.advance(dt);

  if (sim.state) {
    const { pos, q } = sim.state;
    sim.mesh.position.set(pos.x, pos.y, pos.z);
    sim.mesh.quaternion.set(q.x, q.y, q.z, q.w);
    chase.update(sim.mesh, dt);
    followGround(pos.x, pos.z);
    overlay.update(sim.model, sim.state, sim.controls);
    instruments.update(sim.model, sim.state, sim.controls);
  }
  joystickPanel.update();
  renderer.render(scene, camera);

  frames += 1;
  if (nowMs - secondStart >= 1000) {
    fps = frames;
    frames = 0;
    secondStart = nowMs;
  }
  if (nowMs > noticeUntil) noticeEl.style.display = 'none';
  status.textContent = `${fps} frames/s · ${joy ? 'joystick' : 'keyboard (press the trigger to use the joystick)'}${sim.paused ? ' · PAUSED (P)' : ''}`;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
