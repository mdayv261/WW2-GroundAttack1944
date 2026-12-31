// The AI's roles (Phase 6 part B; D65). Each returns { dir, maxG, fire, mode }; aiPilot.js adds the
// common safety rules (energy, blackout, the ground).
//   - Interceptor: climbs to a height advantage, coming round to put the sun behind him (S89), then
//     bounces: a diving pass at the target, and zooms away to climb again — boom and zoom. He turns
//     with the enemy only if his type turns as well (judged by stall speed, i.e. wing loading).
//   - Me 262 (spec §5): only slashing passes; after each he extends straight away at high speed,
//     never slowing to turn, then comes round for another.
//   - Wingman (S88): keeps station on his leader; attacks the leader's target, or whoever threatens him.
//   - Anyone damaged past his skill's limit breaks off and heads for home.
// Pure.

import { vec, rotate } from '../core/math3.js';
import { SUN } from '../world/sun.js';
import { stallSpeed } from '../physics/performance.js';
import { headingDir } from './steering.js';
import { attackRun, breakTurn } from './fight.js';
import { distance, ahead, toward } from './perception.js';

/** Angle (rad) between the nose and the direction to a point. */
function offAngle(st, p) {
  const n = rotate(st.q, vec(1, 0, 0));
  const d = toward(st, p);
  return Math.acos(Math.max(-1, Math.min(1, n.x * d.x + n.y * d.y + n.z * d.z)));
}

/** Role settings (design choices). */
export const ROLE = Object.freeze({
  advantage: 700, // m of height above the target before bouncing
  bounceRange: 4000, // m: within this, with the height, he dives in
  sunOffset: 2500, // m: he climbs towards a point this far sun-side of the target
  zoomSeconds: 7, zoomClimb: 0.6, // s and rad of the zoom after a pass
  extendSeconds: 14, // Me 262: straight away after a pass
  passOver: 180, // m: inside this, or the target behind him, the pass is over
  jetMinSpeed: 150, jetMaxG: 3.5, // m/s indicated (about 540 km/h) and g: the Me 262 keeps its speed
  jetFiringPass: 800, // m: inside this on a pass the jet pulls as hard as its pilot will to track
  jetCommit: 1500, // m: lined up inside this, the jet makes its pass
  jetSpeedEdge: 30, // m/s: this much faster than the target, the jet attacks without a height advantage
  jetRunRange: 1200, jetRunTo: 3500, // m: closer than this without height or speed, the jet runs until this far clear
  jetFireReach: 1.4, // the jet opens fire this much further out: its closing speed leaves little time
  passMinSeconds: 4, passedRange: 1200, // a pass is over once he is past the target, after turning in
  bounceCone: 0.7, missCone: 1.05, // rad: dives in with the target within 40° of the nose; past 60°, the pass is missed
  setUpBehind: 2500, // m behind the target he sets up his pass from
  setUpNear: 1500, setUpFade: 3000, // m: the set-up offsets fade to nothing between 4,500 m and 1,500 m
  jetAdvantage: 400, // m: the jet needs less height; its speed is its advantage
  leakScore: 0.25, // a fuel leak alone: an Ace (breaks off at 0.3) carries on, a cautious pilot would too
  turnMargin: 1.05, // his stall speed this much above the enemy's: his type turns worse
  station: { across: 150, back: 80 }, // m: wingman's place beside and behind the leader
  stationGain: 0.004, // throttle per m of station error
});

/** How badly damaged (0..1): the worst of engine loss, structure, fire, wounds and a fuel leak. */
export function damageScore(state) {
  const d = state.damage;
  if (!d) return 0;
  const engine = 1 - Math.min(...state.engines.map((e) => (e.seized ? 0 : e.health ?? 1)));
  return Math.max(engine, d.structure, d.fire ? 1 : 0, d.wounded, d.fuelLeak > 0 ? ROLE.leakScore : 0);
}

/** Heading home: away from the fight, a shallow climb, full power. */
export function homePlan(pilot, st) {
  return { dir: headingDir(pilot.homeHeading ?? Math.atan2(st.vel.x, -st.vel.z), 0.05), maxG: 3, fire: false, mode: 'home' };
}

/** Does this pilot's type turn worse than the target's? (Higher stall speed: higher wing loading.) */
export function turnsWorse(pilot, me, target) {
  if (pilot.jet) return true;
  if (!target.model) return false;
  return stallSpeed(pilot.model, me.state.mass) > stallSpeed(target.model, target.state.mass) * ROLE.turnMargin;
}

/** Interceptor (and Me 262): climb for height out of the sun, bounce, zoom (or extend) away, again. */
export function interceptorPlan(pilot, me, target, threat) {
  const st = me.state;
  const s = pilot.skill;
  if (threat) return { dir: breakTurn(st, threat), maxG: pilot.jet ? ROLE.jetMaxG : s.maxG, fire: false, mode: 'defend' };
  if (!target) return null;
  const t = target.state;
  const range = distance(st, t);
  pilot.timer = (pilot.timer ?? 0) - pilot.dt;
  pilot.phase ??= 'climb';
  if ((pilot.phase === 'zoom' || pilot.phase === 'extend') && pilot.timer > 0) {
    const climb = pilot.phase === 'zoom' ? ROLE.zoomClimb : 0.08;
    return { dir: headingDir(Math.atan2(st.vel.x, -st.vel.z), climb), maxG: 3, fire: false, mode: pilot.phase };
  }
  if (pilot.phase === 'zoom' || pilot.phase === 'extend') pilot.phase = 'climb';
  // The jet, close without height or speed, runs straight away until well clear, then comes round.
  if (pilot.phase === 'run' && range > ROLE.jetRunTo) pilot.phase = 'climb';
  // A turning fight only if his type turns as well and the enemy is close and slow enough to catch.
  const dogfight = !turnsWorse(pilot, me, target) && range < 1500 && !s.useVertical;
  if (dogfight) { const a = attackRun(pilot, st, target); return { ...a, maxG: s.maxG, mode: 'attack' }; }
  if (pilot.phase === 'climb') {
    const high = st.pos.y > t.pos.y + (pilot.jet ? ROLE.jetAdvantage : ROLE.advantage);
    // The jet attacks on speed as well as height; caught close without either, it runs to build speed.
    const fast = pilot.jet && (st.out?.ias ?? 0) > (t.out?.ias ?? 0) + ROLE.jetSpeedEdge;
    // He dives in only with the target in front of him: a pass begun from the side never lines up.
    const lined = offAngle(st, t.pos) < ROLE.bounceCone;
    // Lined up and close, the jet commits to the pass rather than turn away.
    const committed = pilot.jet && range < ROLE.jetCommit;
    // A target running away, tail on, is simply chased down.
    const fleeing = t.vel.x * (t.pos.x - st.pos.x) + t.vel.y * (t.pos.y - st.pos.y) + t.vel.z * (t.pos.z - st.pos.z) > 0;
    if ((high || fast || committed || fleeing) && lined && range < ROLE.bounceRange) { pilot.phase = 'bounce'; pilot.bounceTime = 0; }
    else if (fleeing && range >= ROLE.bounceRange) return { dir: toward(st, t.pos), maxG: 3, fire: false, mode: 'climb' };
    else if (pilot.jet && range < ROLE.jetRunRange && !lined) pilot.phase = 'run';
    else {
      // Towards a set-up point above and behind the target, sun-side if he minds the sun; climbing.
      // The offsets shrink as he closes, so the run-in ends lined up on the target.
      const fade = Math.max(0, Math.min(1, (range - ROLE.setUpNear) / ROLE.setUpFade));
      const sh = Math.hypot(SUN.x, SUN.z) || 1;
      const sun = (s.sunRange >= 1500 ? ROLE.sunOffset : 0) * fade;
      const tv = Math.hypot(t.vel.x, t.vel.z) || 1;
      const back = ROLE.setUpBehind * fade;
      const goal = vec(
        t.pos.x + (SUN.x / sh) * sun - (t.vel.x / tv) * back,
        t.pos.y + (pilot.jet ? ROLE.jetAdvantage : ROLE.advantage + 300),
        t.pos.z + (SUN.z / sh) * sun - (t.vel.z / tv) * back,
      );
      const d = toward(st, goal);
      const climb = Math.max(-0.1, Math.min(pilot.jet ? 0.08 : 0.3, (goal.y - st.pos.y) / 800)); // the jet climbs shallow, keeping its speed
      return { dir: headingDir(Math.atan2(d.x, -d.z), climb), maxG: 3, fire: false, mode: 'climb' };
    }
  }
  if (pilot.phase === 'run') {
    const away = toward(st, t.pos);
    return { dir: headingDir(Math.atan2(-away.x, away.z), -0.03), maxG: 2, fire: false, mode: 'extend' };
  }
  // The bounce: a diving pass with the guns; then away once the pass is made (close, or past him).
  pilot.bounceTime = (pilot.bounceTime ?? 0) + pilot.dt;
  // The jet makes its pass whatever the aspect, head-on included: there is no time to manoeuvre.
  const a = pilot.jet ? attackRun(pilot, st, target, ROLE.jetFireReach, false) : attackRun(pilot, st, target);
  const missed = offAngle(st, t.pos) > ROLE.missCone && pilot.bounceTime > ROLE.passMinSeconds;
  if (range < ROLE.passOver || missed || (!ahead(st, t) && range < ROLE.passedRange)) {
    pilot.phase = pilot.jet ? 'extend' : 'zoom';
    pilot.timer = pilot.jet ? ROLE.extendSeconds : ROLE.zoomSeconds;
  }
  // The jet keeps its pull gentle until the firing pass itself.
  return { ...a, maxG: pilot.jet && range > ROLE.jetFiringPass ? ROLE.jetMaxG : s.maxG, mode: 'bounce' };
}

/** Wingman: on station off the leader's right, unless there is a fight to join. Returns null to fight. */
export function wingmanPlan(pilot, me, leader) {
  if (!leader || leader.down || leader.pilot?.mode === 'attack' || leader.pilot?.mode === 'bounce' || leader.pilot?.mode === 'defend' || leader.pilot?.mode === 'dive') return null;
  const ls = leader.state;
  const r = rotate(ls.q, vec(-ROLE.station.back, 0, ROLE.station.across));
  const goal = vec(ls.pos.x + r.x + ls.vel.x * 2, ls.pos.y + ls.vel.y * 2, ls.pos.z + r.z + ls.vel.z * 2);
  const st = me.state;
  const gap = Math.hypot(goal.x - st.pos.x, goal.z - st.pos.z);
  const closing = (st.vel.x - ls.vel.x) * (goal.x - st.pos.x) / (gap || 1) + (st.vel.z - ls.vel.z) * (goal.z - st.pos.z) / (gap || 1);
  const throttle = Math.max(0.3, Math.min(1, 0.75 + ROLE.stationGain * (gap - 20) - 0.02 * closing));
  return { dir: toward(st, goal), maxG: 3, fire: false, mode: 'formation', throttle };
}
