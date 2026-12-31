// An AI pilot (Phase 6; D63, D65): what he sees, what he decides, and the controls he moves — the
// same ControlInput as the player (spec §5). Each step he:
//   - sees enemies ahead within visual range (not in the sun's glare beyond his skill's range), and
//     behind only when he checks his six; an interceptor is also told where the enemy is (ground control);
//   - every reaction time, picks a target and notices any threat on his tail;
//   - flies his role (src/ai/roles.js, src/ai/attacker.js): fighter, interceptor, Me 262, wingman,
//     fighter-bomber; damaged past his limit, he heads for home;
//   - guards his energy, flies on blind when blacked out, and keeps clear of the ground;
//   - fires when the nose is on his aim point; releases bombs and rockets; jettisons when bounced.
// Pure: random draws from rand().

import { AI_SKILL } from './aiSkill.js';
import { steer, createSteering, headingDir, pullOutHeight } from './steering.js';
import { mainGun } from './gunnery.js';
import { stallSpeed } from '../physics/performance.js';
import { POWER } from '../core/controlInput.js';
import { sees, threatens, distance, comingAt } from './perception.js';
import { attackRun, breakTurn } from './fight.js';
import { interceptorPlan, wingmanPlan, homePlan, damageScore, ROLE } from './roles.js';
import { attackPlan } from './attacker.js';

/** Behaviour settings (design choices). */
export const AI = Object.freeze({
  floor: 250, floorLook: 6, // m above the ground, s of sink he looks ahead
  attackFloor: 60, attackLook: 1.5, // m and s: the floor and look ahead in an attack dive (strafing goes low)
  aimDrift: 1.5, // s for his aim error to wander
  cruiseG: 3, // g: the limit for travelling manoeuvres (turns hold height, reversals stay level)
  climbSpeed: 1.5, // × stalling speed: below this he does not climb
  leaderThrottle: 0.92, // a leader's throttle when his wingman is keeping station
  radarRange: 30000, // m: ground control tells an interceptor where the enemy is
});

/**
 * A new AI pilot for an aircraft (model) with its armament and skill. options: { role: 'fighter' |
 * 'interceptor' | 'attacker', patrolHeading, patrolHeight, homeHeading, leaderId, groundTarget() }.
 */
export function createAiPilot(model, arm, skill = 'Regular', options = {}) {
  return {
    skill: AI_SKILL[skill] ?? AI_SKILL.Regular, skillName: skill,
    role: options.role ?? 'fighter', jet: Boolean(model.jet), leaderId: options.leaderId ?? null,
    groundTarget: options.groundTarget ?? null, homeHeading: options.homeHeading ?? null,
    steer: createSteering(), mode: 'patrol', targetId: null, threatId: null,
    decide: 0, six: 0, bias: { x: 0, y: 0, z: 0 }, dt: 0,
    gun: mainGun(arm), patrolHeading: options.patrolHeading ?? 0, patrolHeight: options.patrolHeight ?? 2000,
    model,
  };
}

function gauss(rand) {
  return Math.sqrt(-2 * Math.log(Math.max(1e-9, rand()))) * Math.cos(2 * Math.PI * rand());
}

/** Is this aircraft out of the fight (crashed, broken up, pilot killed, or every engine dead)? */
export function isDown(state) {
  if (!state) return true;
  return state.crashed || state.structure?.broken || state.damage?.killed || state.engines.every((e) => e.seized);
}

/**
 * One step. me: { id, model, state, arm, side }; others: every aircraft ({ id, state, side, model,
 * pilot }); heightOf(x, z): the ground. Returns the ControlInput fields plus actions
 * { release: 'bombs' | 'rockets' | null, jettison }.
 */
export function aiStep(pilot, me, others, heightOf, dt, rand = Math.random) {
  const s = pilot.skill;
  const st = me.state;
  pilot.dt = dt;
  const enemies = others.filter((o) => o.side !== me.side && o.state && !isDown(o.state));
  pilot.six -= dt;
  const checking = pilot.six <= 0;
  if (checking) pilot.six = s.checkSix * (0.7 + 0.6 * rand());
  pilot.decide -= dt;
  // Blacked out (D44, D64), he sees nothing and decides nothing until his sight returns.
  const blind = (st.pilot?.grey ?? 0) >= 0.95 || st.pilot?.out;
  if (pilot.decide <= 0 && !blind) {
    pilot.decide = s.reaction;
    const seen = enemies.filter((o) => sees(st, o, checking, s.sunRange));
    seen.sort((a, b) => distance(st, a.state) - distance(st, b.state));
    const threat = seen.find((o) => threatens(st, o));
    pilot.threatId = threat?.id ?? null;
    pilot.bounced = pilot.role === 'attacker' && seen.some((o) => comingAt(st, o));
    // An interceptor is vectored by ground control: he knows where the nearest enemy is.
    const told = pilot.role === 'interceptor' ? enemies.filter((o) => distance(st, o.state) < AI.radarRange).sort((a, b) => distance(st, a.state) - distance(st, b.state)) : [];
    if (!seen.some((o) => o.id === pilot.targetId)) pilot.targetId = seen[0]?.id ?? told[0]?.id ?? (enemies.some((o) => o.id === pilot.targetId) ? pilot.targetId : null);
    pilot.dodge = rand() < s.avoidHeadOn;
  }
  const target = enemies.find((o) => o.id === pilot.targetId) ?? null;
  const threat = enemies.find((o) => o.id === pilot.threatId) ?? null;
  const keep = Math.exp(-dt / AI.aimDrift);
  const kick = s.aimError * Math.sqrt(1 - keep * keep);
  pilot.bias = { x: pilot.bias.x * keep + gauss(rand) * kick, y: pilot.bias.y * keep + gauss(rand) * kick, z: pilot.bias.z * keep + gauss(rand) * kick };

  const heading = Math.atan2(st.vel.x, -st.vel.z);
  const actions = { release: null, jettison: false };
  let plan = null;
  // A fighter-bomber bounced drops his stores, defends, and heads for home (spec §5).
  if (pilot.role === 'attacker' && (threat || pilot.bounced)) { actions.jettison = true; pilot.role = 'fighter'; pilot.wasAttacker = true; }
  if (damageScore(st) > s.disengageAt || (pilot.wasAttacker && !threat)) plan = threat ? { dir: breakTurn(st, threat), maxG: s.maxG, fire: false, mode: 'defend' } : homePlan(pilot, st);
  else if (pilot.role === 'attacker') {
    const a = attackPlan(pilot, me, pilot.groundTarget?.());
    actions.release = a.release;
    // The attack dive and its pull-out at his full g; the legs to and from it are gentle manoeuvres.
    plan = { dir: a.dir, maxG: a.phase === 'dive' || a.phase === 'egress' ? s.maxG : AI.cruiseG, fire: a.fire, mode: a.phase };
  } else {
    const leader = pilot.leaderId ? others.find((o) => o.id === pilot.leaderId) : null;
    if (leader && !threat) {
      plan = wingmanPlan(pilot, me, leader);
      // Joining the fight: the leader's target, or whoever threatens the leader.
      if (!plan) { const lt = enemies.find((o) => o.id === leader.pilot?.targetId); if (lt) pilot.targetId = lt.id; }
    }
    if (!plan && (pilot.role === 'interceptor' || pilot.jet)) plan = interceptorPlan(pilot, me, enemies.find((o) => o.id === pilot.targetId) ?? null, threat);
    if (!plan) {
      const t = enemies.find((o) => o.id === pilot.targetId) ?? null;
      if (threat) plan = { dir: breakTurn(st, threat), maxG: s.maxG, fire: false, mode: 'defend' };
      else if (t) plan = { ...attackRun(pilot, st, t), maxG: s.maxG, mode: 'attack' };
      else plan = { dir: headingDir(pilot.patrolHeading, Math.max(-0.2, Math.min(0.2, (pilot.patrolHeight - st.pos.y) / 500))), maxG: s.maxG, fire: false, mode: 'patrol' };
    }
  }
  pilot.mode = plan.mode;
  let { dir, maxG, fire } = plan;
  // Energy: slow, with no shot coming and nobody on his tail, he eases the pull (and, using the
  // vertical, lowers the nose). The jet never lets its speed go.
  const ias = st.out?.ias ?? 999;
  const vs = stallSpeed(pilot.model, st.mass);
  const shotComing = target && distance(st, target.state) < s.fireRange * 1.5;
  if (pilot.jet && ias < ROLE.jetMinSpeed) {
    // Slow, the jet levels off and lets its engines build speed (never a climb, never a hard turn).
    maxG = Math.min(maxG, 2);
    if (!threat && dir.y > 0) dir = headingDir(Math.atan2(dir.x, -dir.z), 0);
  }
  else if (ias < s.minSpeed * vs && !shotComing && pilot.mode !== 'defend' && pilot.mode !== 'dive') {
    maxG = Math.min(maxG, 1.8);
    if (s.useVertical) dir = headingDir(heading, -0.25);
  }
  // Slow, nobody climbs: he levels off and lets the speed build first (every skill).
  if (ias < AI.climbSpeed * vs && dir.y > 0 && pilot.mode !== 'defend') {
    const h = Math.hypot(dir.x, dir.z) || 1;
    dir = { x: dir.x / h, y: 0, z: dir.z / h };
  }
  if (blind) { dir = pilot.lastDir ?? dir; maxG = Math.min(maxG, 3); fire = false; } else pilot.lastDir = dir;
  // The ground comes first: the height a pull-out at his g limit needs from this dive, plus a margin.
  const agl = st.pos.y - heightOf(st.pos.x, st.pos.z);
  const pullOut = pullOutHeight(st, s.maxG);
  const attacking = pilot.mode === 'dive'; // an attack dive goes lower, and he watches it closely
  const floor = attacking ? AI.attackFloor : AI.floor;
  const look = attacking ? AI.attackLook : AI.floorLook;
  if (agl < floor + pullOut || agl + Math.min(0, st.vel.y) * look < floor) {
    dir = headingDir(heading, 0.4);
    maxG = s.maxG;
    fire = false;
  }
  // A leader with a wingman, not fighting, leaves him some power in hand to keep his place.
  const hasWingman = others.some((o) => o.pilot?.leaderId === me.id && !isDown(o.state));
  const easy = ['climb', 'patrol', 'transit', 'home', 'outbound'].includes(pilot.mode);
  const throttle = plan.throttle ?? (hasWingman && easy ? AI.leaderThrottle : 1);
  const c = steer(st, { dir, maxG, throttle }, pilot.steer, dt);
  const m = pilot.model;
  // (A wingman keeps the same power as his leader, so he can hold his place.)
  const fighting = ['attack', 'defend', 'bounce', 'climb', 'extend', 'zoom', 'formation'].includes(pilot.mode);
  const powerLevel = fighting ? (m.hasBoost ? POWER.BOOST : m.hasEmergency ? POWER.EMERGENCY : POWER.NORMAL) : POWER.NORMAL;
  return { ...c, powerLevel, fireMg: fire, fireCannon: fire, ...actions };
}
