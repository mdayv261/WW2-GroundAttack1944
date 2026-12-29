// Entry point. Phase 0: shows the empty world and runs the fixed-step loop with nothing in it,
// so the frame rate and the physics step count can be checked in the browser.

import { createScene } from './render/scene.js';
import { createFixedStepLoop } from './core/fixedStepLoop.js';

const { renderer, scene, camera } = createScene(document.getElementById('app'));
const status = document.getElementById('status');

const loop = createFixedStepLoop({ step: () => {} });

let lastMs = performance.now();
let framesThisSecond = 0;
let secondStartMs = lastMs;

function frame(nowMs) {
  loop.advance((nowMs - lastMs) / 1000);
  lastMs = nowMs;
  renderer.render(scene, camera);

  framesThisSecond += 1;
  if (nowMs - secondStartMs >= 1000) {
    status.textContent = `${framesThisSecond} frames/s · physics steps ${loop.totalSteps}`;
    framesThisSecond = 0;
    secondStartMs = nowMs;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
