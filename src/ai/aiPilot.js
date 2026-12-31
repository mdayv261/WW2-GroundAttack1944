// An AI pilot (Phase 6 part A; D63): what he sees, what he decides, and the controls he moves —
// the same ControlInput as the player (spec §5). Each step he:
//   - sees enemies ahead within visual range, and behind only when he checks his six (skill);
//   - every reaction time (skill), picks a target and notices any threat on his tail;
//   - defends (a break turn into the threat), attacks (lead pursuit and gunnery), or patrols;
//   - guards his energy (eases or dives when slow, by skill) and keeps clear of the ground;
//   - fires when the nose is on his aim point within his firing range.
// Pure: random draws from rand().

import { AI_SKILL } from './aiSkill.js';
import { steer, createSteering, headingDir } from './steering.js';
import { aimAt, shouldFire, mainGun } from './gunnery.js';
import { stallSpeed } from '../physics/performance.js';
import { rotate, rotateInv, vec } from '../core/math3.js';
import { POWER } from '../core/controlInput.js';

/** Behaviour settings (design choices). */
export const AI = Object.freeze({
  visualRange: 6000, // m
  frontCone: Math.cos((110 * Math.PI) / 180), // sees within 110° of the nose without turning his head
  threatRange: 1000, threatNose: Math.cos((25 * Math.PI) / 180), threatTail: Math.cos((70 * Math.PI) / 180),
  pursuitRange: 1500, // m: beyond this he flies straight at the target; inside, at the gunnery lead
  headOn: Math.cos((30 * Math.PI) / 180), headOnRange: [300, 2500], // nose to nose within 30° each, in this range
  floor: 250, floorLook: 6, // m above the ground, s of sink he looks ahead
  aimDrift: 1.5, // s for his aim error to wander
});

const len = (x, y, z) => Math.hypot(x, y, z) || 1;

/** A new AI pilot for an aircraft (model) with its armament and skill ('Novice' | 'Regular' | 'Ace'). */
export function createAiPilot(model, arm, skill = 'Regular', options = {}) {
  return {
    skill: AI_SKILL[skill] ?? AI_SKILL.Regular, skillName: skill,
    steer: createSteering(), mode: 'patrol', targetId: null, threatId: null,
    decide: 0, six: 0, bias: { x: 0, y: 0, z: 0 },
    gun: mainGun(arm), patrolHeading: options.patrolHeading ?? 0, patrolHeight: options.patrolHeight ?? 2000,
    model,
  };
}

/** Is `other` seen by `me` now? Ahead within range, or anywhere within range while checking six. */
function sees(meState, other, checking) {
  const dx = other.state.pos.x - meState.pos.x;
  const dy = other.state.pos.y - meState.pos.y;
  const dz = other.state.pos.z - meState.pos.z;
  const d = len(dx, dy, dz);
  if (d > AI.visualRange) return false;
  if (checking) return true;
  const nose = rotate(meState.q, vec(1, 0, 0));
  return (nose.x * dx + nose.y * dy + nose.z * dz) / d > AI.frontCone;
}

/** Is `other` on `me`'s tail, nose on? */
function threatens(meState, other) {
  const dx = meState.pos.x - other.state.pos.x;
  const dy = meState.pos.y - other.state.pos.y;
  const dz = meState.pos.z - other.state.pos.z;
  const d = len(dx, dy, dz);
  if (d > AI.threatRange) return false;
  const theirNose = rotate(other.state.q, vec(1, 0, 0));
  const myNose = rotate(meState.q, vec(1, 0, 0));
  const pointing = (theirNose.x * dx + theirNose.y * dy + theirNose.z * dz) / d;
  const behind = -(myNose.x * -dx + myNose.y * -dy + myNose.z * -dz) / d; // they are behind me
  return pointing > AI.threatNose && behind > AI.threatTail;
}

/** Are the two nose to nose within the head-on range? */
function headOn(a, b) {
  const dx = b.pos.x - a.pos.x;
  const dy = b.pos.y - a.pos.y;
  const dz = b.pos.z - a.pos.z;
  const d = len(dx, dy, dz);
  if (d < AI.headOnRange[0] || d > AI.headOnRange[1]) return false;
  const na = rotate(a.q, vec(1, 0, 0));
  const nb = rotate(b.q, vec(1, 0, 0));
  return (na.x * dx + na.y * dy + na.z * dz) / d > AI.headOn && -(nb.x * dx + nb.y * dy + nb.z * dz) / d > AI.headOn;
}

function gauss(rand) {
  return Math.sqrt(-2 * Math.log(Math.max(1e-9, rand()))) * Math.cos(2 * Math.PI * rand());
}

/**
 * One step. me: { id, model, state, arm, side }; others: [{ id, state, side }]; heightOf(x, z):
 * the ground. Returns { pitch, roll, yaw, throttle, fireMg, fireCannon } for the ControlInput.
 */
export function aiStep(pilot, me, others, heightOf, dt, rand = Math.random) {
  const s = pilot.skill;
  const st = me.state;
  const enemies = others.filter((o) => o.side !== me.side && o.state && !o.state.crashed && !o.down);
  // Checking six: now and then he looks all round.
  pilot.six -= dt;
  const checking = pilot.six <= 0;
  if (checking) pilot.six = s.checkSix * (0.7 + 0.6 * rand());
  // Decisions every reaction time.
  pilot.decide -= dt;
  // Blacked out (D44), he sees nothing and decides nothing until his sight returns.
  const blind = (st.pilot?.grey ?? 0) >= 0.95 || st.pilot?.out;
  if (pilot.decide <= 0 && !blind) {
    pilot.decide = s.reaction;
    const seen = enemies.filter((o) => sees(st, o, checking));
    const near = (o) => Math.hypot(o.state.pos.x - st.pos.x, o.state.pos.y - st.pos.y, o.state.pos.z - st.pos.z);
    seen.sort((a, b) => near(a) - near(b));
    const threat = seen.find((o) => threatens(st, o));
    pilot.threatId = threat?.id ?? null;
    if (!seen.some((o) => o.id === pilot.targetId)) pilot.targetId = seen[0]?.id ?? (enemies.find((o) => o.id === pilot.targetId) ? pilot.targetId : null);
    pilot.mode = threat ? 'defend' : pilot.targetId !== null ? 'attack' : 'patrol';
    pilot.dodge = rand() < s.avoidHeadOn; // whether he turns off a head-on pass this time
  }
  const target = enemies.find((o) => o.id === pilot.targetId) ?? null;
  const threat = enemies.find((o) => o.id === pilot.threatId) ?? null;
  // His aim error wanders.
  const keep = Math.exp(-dt / AI.aimDrift);
  const kick = s.aimError * Math.sqrt(1 - keep * keep);
  pilot.bias = { x: pilot.bias.x * keep + gauss(rand) * kick, y: pilot.bias.y * keep + gauss(rand) * kick, z: pilot.bias.z * keep + gauss(rand) * kick };

  const heading = Math.atan2(st.vel.x, -st.vel.z);
  let dir = headingDir(pilot.patrolHeading, Math.max(-0.2, Math.min(0.2, (pilot.patrolHeight - st.pos.y) / 500)));
  let maxG = s.maxG;
  let fire = false;
  if (pilot.mode === 'defend' && threat) {
    // Break: turn hard towards the side the threat is on, a little nose low.
    const rel = rotateInv(st.q, vec(threat.state.pos.x - st.pos.x, threat.state.pos.y - st.pos.y, threat.state.pos.z - st.pos.z));
    const side = rel.z >= 0 ? 1 : -1;
    dir = rotate(st.q, vec(0.2, -0.15, side));
  } else if (pilot.mode === 'attack' && target) {
    const aim = aimAt(st, target.state, pilot.gun, s.leadPursuit);
    if (pilot.dodge && headOn(st, target.state)) {
      // Off the head-on line: a climbing turn away, for a better position after the pass.
      const rel = rotateInv(st.q, vec(target.state.pos.x - st.pos.x, target.state.pos.y - st.pos.y, target.state.pos.z - st.pos.z));
      dir = rotate(st.q, vec(0.6, 0.6, rel.z >= 0 ? -0.6 : 0.6));
    } else if (aim.range > AI.pursuitRange) {
      const d = target.state.pos;
      const n = len(d.x - st.pos.x, d.y - st.pos.y, d.z - st.pos.z);
      dir = vec((d.x - st.pos.x) / n, (d.y - st.pos.y) / n, (d.z - st.pos.z) / n);
    } else {
      const ax = aim.dir.x + pilot.bias.x;
      const ay = aim.dir.y + pilot.bias.y;
      const az = aim.dir.z + pilot.bias.z;
      const n = len(ax, ay, az);
      dir = vec(ax / n, ay / n, az / n);
      fire = shouldFire(st, { ...aim, dir }, s.fireRange, s.aimError);
    }
  }
  // Energy: slow, with no shot coming and nobody on his tail, he eases the pull (and, if he uses the
  // vertical, lowers the nose to regain speed).
  const vs = stallSpeed(pilot.model, st.mass);
  const shotComing = target && Math.hypot(target.state.pos.x - st.pos.x, target.state.pos.y - st.pos.y, target.state.pos.z - st.pos.z) < s.fireRange * 1.5;
  if ((st.out?.ias ?? 999) < s.minSpeed * vs && !shotComing && pilot.mode !== 'defend') {
    maxG = Math.min(maxG, 1.8);
    if (s.useVertical) dir = headingDir(heading, -0.25);
  }
  // Blacked out (D44), he flies on blind, easing the pull until his sight returns; he cannot aim.
  if (blind) {
    dir = pilot.lastDir ?? dir;
    maxG = Math.min(maxG, 3);
    fire = false;
  } else pilot.lastDir = dir;
  // The ground comes first: the height a pull-out at his g limit needs from this dive, plus a margin.
  const agl = st.pos.y - heightOf(st.pos.x, st.pos.z);
  const speed = Math.max(1, Math.hypot(st.vel.x, st.vel.y, st.vel.z));
  const dive = Math.max(0, Math.asin(Math.max(-1, Math.min(1, -st.vel.y / speed))));
  const pullOut = (speed * speed) / (9.81 * Math.max(1, s.maxG - 1.5)) * (1 - Math.cos(dive));
  if (agl < AI.floor + pullOut || agl + Math.min(0, st.vel.y) * AI.floorLook < AI.floor) {
    dir = headingDir(heading, 0.4);
    maxG = s.maxG;
    fire = false;
  }
  const c = steer(st, { dir, maxG, throttle: 1 }, pilot.steer, dt);
  // In a fight he uses the aircraft's emergency power or boost (the same lever as the player's).
  const m = pilot.model;
  const fighting = pilot.mode === 'attack' || pilot.mode === 'defend';
  const powerLevel = fighting ? (m.hasBoost ? POWER.BOOST : m.hasEmergency ? POWER.EMERGENCY : POWER.NORMAL) : POWER.NORMAL;
  return { ...c, powerLevel, fireMg: fire, fireCannon: fire };
}

/** Is this aircraft out of the fight (crashed, broken up, pilot killed, or every engine dead)? */
export function isDown(state) {
  if (!state) return true;
  return state.crashed || state.structure?.broken || state.damage?.killed || state.engines.every((e) => e.seized);
}
