// How an AI pilot flies (Phase 6; D63): given a direction to fly (a world unit vector) and a g
// limit, it works out the lift it needs (to turn the flight path towards that direction and to
// hold it up against gravity), rolls the lift vector onto it with the ailerons, pulls the g with
// the elevator, and keeps the sideslip at zero with the rudder. Everything goes through the same
// ControlInput as the player's stick (D3, spec §5): no hidden forces. Pure.
// Gains are design choices, scaled by dynamic pressure like the autopilot's (D45).

import { rotateInv, vec, clamp, dot } from '../core/math3.js';
import { G0 } from '../core/units.js';

/** Controller settings (design choices, not aircraft data). */
export const STEER = Object.freeze({
  turnGain: 1.6, // 1/s: how hard to pull the flight path towards the wanted direction
  rollGain: 1.8, rollDamping: 0.6, // per rad of lift-vector error, per rad/s of roll rate
  gProportional: 0.08, gIntegral: 0.45, pitchDamping: 0.3, // per g of error, per g·s, per rad/s
  slipGain: 4.6, slipIntegral: 2.9, yawDamping: 1.7,
  qRef: 6000, maxGainScale: 3, // Pa, as the autopilot
  stickPerG: 0.12, // stick per g at the reference dynamic pressure (about 10% gives 2.3 g at 200 m/s, D46; less for the most sensitive types): bounds the pull
  overG: 10, // how fast it lets the stick off when the g passes the limit (per g per s)
  stallAlpha: 0.21, // rad: above this angle of attack it eases off the pull (about 12°)
  rollFirst: Math.PI / 2, // rad: with the lift vector this far off, it rolls before it pulls
});

/** A fresh controller memory (integrators). */
export function createSteering() {
  return { pitchI: 0, yawI: 0 };
}

/**
 * Stick and rudder (and throttle) for one step. cmd: { dir (world unit vector), maxG, throttle }.
 * Returns { pitch, roll, yaw, throttle } to merge into the AI's ControlInput.
 */
export function steer(state, cmd, mem, dt) {
  const out = state.out ?? {};
  const speed = Math.max(out.speed ?? Math.hypot(state.vel.x, state.vel.y, state.vel.z), 1);
  const k = Math.min(STEER.maxGainScale, STEER.qRef / Math.max(out.qDyn ?? 6000, 1));
  const v = vec(state.vel.x / speed, state.vel.y / speed, state.vel.z / speed);
  // Wanted acceleration across the flight path: towards the direction, plus holding up against gravity.
  const along = dot(cmd.dir, v);
  let px = cmd.dir.x - along * v.x;
  let py = cmd.dir.y - along * v.y;
  let pz = cmd.dir.z - along * v.z;
  let pl = Math.hypot(px, py, pz);
  if (pl < 1e-6) { px = 0; py = 0; pz = 0; pl = 1; }
  const turn = along < 0 ? 1 : pl; // behind: turn as hard as allowed
  const a = STEER.turnGain * speed * turn;
  // Holding up against gravity: the part of (0, g, 0) across the flight path.
  const ax = (px / pl) * a - G0 * v.y * v.x;
  const ay = (py / pl) * a + G0 * (1 - v.y * v.y);
  const az = (pz / pl) * a - G0 * v.y * v.z;
  const A = rotateInv(state.q, vec(ax, ay, az));
  // Roll the lift (body up) onto the wanted acceleration.
  const rollError = Math.atan2(A.z, A.y);
  const roll = clamp(k * (STEER.rollGain * rollError - STEER.rollDamping * state.omega.x), -1, 1);
  // Pull the g it needs once rolled onto it; ease off near the stall.
  let nWanted = Math.hypot(A.y, A.z) / G0;
  if (Math.abs(rollError) > STEER.rollFirst) nWanted = Math.min(nWanted, 1);
  nWanted = clamp(nWanted, 0, cmd.maxG ?? 4);
  if ((out.alpha ?? 0) > STEER.stallAlpha) nWanted = Math.min(nWanted, (out.nz ?? 1) - 0.5);
  const nz = out.nz ?? 1;
  const nError = nWanted - nz;
  // The stick is bounded by the g it gives at this speed, so the pull cannot run away (anti-windup).
  const perG = STEER.stickPerG * Math.min(1, k);
  const top = Math.min(1, ((cmd.maxG ?? 4) + 0.5) * perG + 0.05);
  const bottom = Math.max(-1, -2 * perG - 0.05);
  mem.pitchI = clamp(mem.pitchI + STEER.gIntegral * nError * k * dt, bottom, top);
  if (nz > (cmd.maxG ?? 4)) mem.pitchI -= STEER.overG * (nz - (cmd.maxG ?? 4)) * perG * dt;
  const pitch = clamp(mem.pitchI + k * (STEER.gProportional * nError - STEER.pitchDamping * state.omega.z), bottom, top);
  // Rudder: no sideslip.
  const beta = out.beta ?? 0;
  mem.yawI = clamp(mem.yawI + STEER.slipIntegral * beta * k * dt, -1, 1);
  const yaw = clamp(mem.yawI + k * (STEER.slipGain * beta + STEER.yawDamping * state.omega.y), -1, 1);
  return { pitch, roll, yaw, throttle: cmd.throttle ?? 1 };
}

/** A world direction from a heading (rad, clockwise from north) and a climb angle (rad). */
export function headingDir(heading, climb = 0) {
  return vec(Math.sin(heading) * Math.cos(climb), Math.sin(climb), -Math.cos(heading) * Math.cos(climb));
}
