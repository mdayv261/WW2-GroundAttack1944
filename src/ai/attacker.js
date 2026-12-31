// A fighter-bomber's attack on a ground target (Phase 6 part B; D65): fly to a point short of the
// target at height, roll into a dive (bombs about 50°, S90: "normally between 45 and 60 degrees";
// rockets shallower, S90), steer so the weapon's predicted point of impact lies on the target
// (worked out from its real ballistics, as a pilot learned by practice), release at the release
// height or range, pull out, climb away and come round again while weapons remain; with guns only,
// strafing passes. Release heights and ranges are estimates (not found). Pure.

import { unwrap } from '../aircraft/common.js';
import { BOMBS, ROCKETS, roundOf } from '../weapons/weaponData.js';
import { ammunition } from '../weapons/armament.js';
import { stepProjectile } from '../weapons/ballistics.js';
import { vec } from '../core/math3.js';
import { noseOn } from './fight.js';
import { headingDir, pullOutHeight } from './steering.js';
import { toward } from './perception.js';
import { aimAt, shouldFire } from './gunnery.js';

/** Attack settings: dive angles (rad), heights above the target (m) and ranges (m). Estimates. */
export const ATTACK = Object.freeze({
  height: { bomb: 2000, rocket: 1200, guns: 600 }, // approach height above the target
  dive: { bomb: 0.87, rocket: 0.5, guns: 0.26 }, // about 50°, 30° and 15°
  bombRelease: 700, // m above the target: the bomb clears the aircraft's pull-out
  rocketRange: 900, // m slant range: S37 advises against firing inside 600 yd
  strafeRange: 800, breakOff: 200, strafePasses: 3, // m (opens fire), m, passes with the guns alone
  strafeWidth: 20, // m: strafing, he fires with his aim within this of the target (he walks the burst through)
  egressSeconds: 8, // climbing away after a pass
  pullOutFloor: 60, releaseMargin: 80, // m: the attack floor (aiPilot) and a margin above the pull-out
  pathGain: 0, // over-correction of the flight path's error (tried 1.5: it set him hunting)
  aimEvery: 0.1, // s between fresh solutions of the release direction
  outbound: 2500, // m beyond the roll-in point he flies out before turning back for another pass
});

/** Where a bomb or rocket released now from pos/vel would strike the ground at height groundY. */
export function predictImpact(round, pos, vel, groundY, dt = 0.05) {
  const p = { pos: { ...pos }, vel: { ...vel }, round, age: 0 };
  for (let k = 0; k < 1200 && p.pos.y > groundY; k += 1) stepProjectile(p, dt);
  return p.pos;
}

/**
 * The direction to fly (at the present speed) so a weapon released now falls on the target point:
 * aim at a point, see where the weapon falls, move the point by the miss, three times.
 */
export function releaseDirection(round, st, tp) {
  const speed = Math.hypot(st.vel.x, st.vel.y, st.vel.z);
  const p = { x: tp.x, y: tp.y, z: tp.z };
  let d = toward(st, p);
  for (let k = 0; k < 3; k += 1) {
    d = toward(st, p);
    const hit = predictImpact(round, st.pos, vec(d.x * speed, d.y * speed, d.z * speed), tp.y, 0.1);
    p.x += tp.x - hit.x;
    p.z += tp.z - hit.z;
  }
  return toward(st, p);
}

/** The weapon this aircraft will use: 'bomb', 'rocket', 'guns' (guns-only loadouts, a few passes) or null (go home). */
export function weaponOf(arm, passes = 0) {
  const a = ammunition(arm);
  if (a.bombs) return 'bomb';
  if (a.rockets) return 'rocket';
  const gunsOnly = !arm.stations.length && !arm.launchers.length;
  return gunsOnly && a.mg + a.cannon > 0 && passes < ATTACK.strafePasses ? 'guns' : null;
}

/** The ballistic body of the next bomb or rocket. */
function nextRound(arm, kind) {
  const s = arm.stations.find((x) => !x.gone && x.store === kind);
  if (!s) return null;
  return kind === 'bomb' ? roundOf(unwrap(BOMBS[s.type]), 'bomb') : roundOf(unwrap(ROCKETS[s.type]), 'rocket');
}

const headingTo = (dx, dz) => Math.atan2(dx, -dz);

/**
 * One step of the attack on a ground target { pos } (the point to hit). Returns { dir, fire,
 * release: 'bombs' | 'rockets' | null, phase }. pilot.phase: transit → dive → egress → outbound →
 * transit (another pass) …, and home when the weapons are spent.
 */
export function attackPlan(pilot, me, target) {
  const st = me.state;
  const weapon = weaponOf(me.arm, pilot.passes ?? 0);
  const none = { fire: false, release: null };
  if (!weapon || !target) { pilot.phase = 'home'; return { ...none, dir: headingDir(pilot.homeHeading ?? 0, 0.05), phase: 'home' }; }
  const tp = target.pos;
  const dx = tp.x - st.pos.x;
  const dz = tp.z - st.pos.z;
  const ground = Math.hypot(dx, dz);
  const above = st.pos.y - tp.y;
  const dive = ATTACK.dive[weapon];
  const climbTo = Math.max(-0.15, Math.min(0.25, (tp.y + ATTACK.height[weapon] - st.pos.y) / 600));
  const rollIn = Math.max(above, 300) / Math.tan(dive);
  pilot.phase ??= 'transit';
  if (pilot.phase === 'egress') {
    pilot.egress = (pilot.egress ?? 0) - pilot.dt;
    if (pilot.egress <= 0) pilot.phase = 'outbound';
    return { ...none, dir: headingDir(headingTo(st.vel.x, -st.vel.z), 0.3), phase: 'egress' };
  }
  if (pilot.phase === 'outbound') {
    // Away from the target, climbing back to the approach height, until there is room to come round.
    if (ground > rollIn + ATTACK.outbound) pilot.phase = 'transit';
    else return { ...none, dir: headingDir(headingTo(-dx, -dz), climbTo), phase: 'outbound' };
  }
  if (pilot.phase === 'transit') {
    if (ground < rollIn * 0.8) { pilot.phase = 'outbound'; return { ...none, dir: headingDir(headingTo(-dx, -dz), climbTo), phase: 'outbound' }; }
    if (ground > rollIn + 150) return { ...none, dir: headingDir(headingTo(dx, dz), climbTo), phase: 'transit' };
    pilot.phase = 'dive';
    pilot.aimDir = null;
  }
  // The dive: aim so the predicted impact lies on the target.
  let dir;
  let fire = false;
  let release = null;
  let done = false;
  if (weapon === 'guns') {
    const aim = aimAt(st, { pos: tp, vel: vec(0, 0, 0) }, pilot.gun, 1);
    dir = noseOn(pilot, st, aim.dir); // the guns along the nose, on the aim point
    fire = shouldFire(st, aim, ATTACK.strafeRange, pilot.skill.aimError, ATTACK.strafeWidth);
    const behind = st.vel.x * dx + st.vel.z * dz < 0;
    done = aim.range < ATTACK.breakOff || behind;
  } else {
    const round = nextRound(me.arm, weapon);
    // The flight direction that puts the weapon on the target (refreshed a few times a second), plus
    // the skill's error; and where it would fall if released now.
    pilot.aimTimer = (pilot.aimTimer ?? 0) - pilot.dt;
    if (pilot.aimTimer <= 0 || !pilot.aimDir) { pilot.aimDir = releaseDirection(round, st, tp); pilot.aimTimer = ATTACK.aimEvery; }
    // He holds the flight path firmly on it: the path's error is over-corrected (the steering alone
    // would leave it lagging a little in the steepening dive), plus the skill's error.
    const sp = Math.hypot(st.vel.x, st.vel.y, st.vel.z) || 1;
    const a = pilot.aimDir;
    const b = pilot.bias;
    const g = ATTACK.pathGain;
    const wx = a.x + g * (a.x - st.vel.x / sp) + b.x;
    const wy = a.y + g * (a.y - st.vel.y / sp) + b.y;
    const wz = a.z + g * (a.z - st.vel.z / sp) + b.z;
    const n = Math.hypot(wx, wy, wz) || 1;
    dir = vec(wx / n, wy / n, wz / n);
    const hit = predictImpact(round, st.pos, st.vel, tp.y);
    const miss = Math.hypot(tp.x - hit.x, tp.z - hit.z);
    const slant = Math.hypot(dx, above, dz);
    // The bombs go by the release height, or sooner if the pull-out will need more (a gentler pilot's does).
    const releaseAt = Math.max(ATTACK.bombRelease, ATTACK.pullOutFloor + pullOutHeight(st, pilot.skill.maxG) + ATTACK.releaseMargin);
    if (weapon === 'bomb' && (above < releaseAt || (miss < 15 && above < releaseAt * 1.6))) release = 'bombs';
    if (weapon === 'rocket' && slant < ATTACK.rocketRange && miss < 30) release = 'rockets';
    if (weapon === 'rocket' && ammunition(me.arm).rockets > 2 && release) done = slant < ATTACK.rocketRange * 0.7; // a second pair on the same pass
    else done = Boolean(release) || above < ATTACK.bombRelease * 0.6;
    if (weapon === 'rocket' && slant < ATTACK.rocketRange * 0.6) done = true;
  }
  if (done) { pilot.phase = 'egress'; pilot.egress = ATTACK.egressSeconds; pilot.passes = (pilot.passes ?? 0) + (weapon === 'guns' ? 1 : 0); }
  return { dir, fire, release, phase: 'dive' };
}
