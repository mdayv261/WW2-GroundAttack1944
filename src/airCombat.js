// AI aircraft in a flight (Phase 6; D63, D65): opponents flown by their AI pilots through the same
// flight model, weapons and damage as the player's (spec §5), in pairs (leader and wingman, S88),
// drawn with their side's colours, leaving damage trails, and marked for the Tab marker. Roles:
//   - fighters: placed ahead of the player, coming at him (a dogfight);
//   - interceptors: placed off to one side and below, vectored onto the player by ground control;
//   - fighter-bombers: coming in from their own side's lines to attack the target range (or the
//     airfield) with their bombs, rockets or guns, then heading home.
// Watch mode: the player's own aircraft is flown by an AI pilot too, and the player looks on.

import { createAiPilot, aiStep, isDown } from './ai/aiPilot.js';
import { makeAiAircraft, stepAiAircraft } from './ai/flight.js';
import { downReason } from './ai/duel.js';
import { loadoutsFor, releaseBombs, fireRockets, jettison } from './weapons/armament.js';
import { spawn } from './weapons/projectiles.js';
import { createAircraftPlaceholder } from './render/aircraftPlaceholder.js';
import { damageTrails } from './aircraftDamage.js';

/** Placement choices (m, rad). */
const START = {
  distance: 4000, pairGap: 250, offset: 600, // fighters ahead of the player
  interceptFrom: 9000, interceptBelow: 500, // interceptors to one side, below
  attackFrom: 12000, attackHeight: 2000, // fighter-bombers from their own lines, above the target
};
const WRECK_SECONDS = 20; // a crashed AI aircraft is cleared after this
/** The way home for each side's aircraft: the Allies west (Normandy), the Germans east (D65). */
export const HOME_HEADING = { Allied: -Math.PI / 2, German: Math.PI / 2 };

/** A fighter-bomber's loadout: rockets if it has them, else the first loadout with stores. */
export function attackLoadout(type) {
  const list = loadoutsFor(type).map((l) => l.id);
  return list.includes('rockets') ? 'rockets' : list.find((id) => id !== 'clean' && id !== 'gondolas') ?? 'clean';
}

/** The role opponents take by default: the Allied player meets interceptors, the German fighter-bombers. */
export const defaultRole = (playerSide) => (playerSide === 'German' ? 'attacker' : 'interceptor');

export function createAirCombat(scene, puff) {
  let list = [];
  let watch = null; // the AI pilot flying the player's aircraft in watch mode
  const notices = [];
  const clear = () => { for (const a of list) scene.remove(a.mesh); list = []; };
  // The target an attacker goes for: the standing ground target for its pair, else the nearest standing one.
  const chooser = (groundTargets, fallback, pair) => () => {
    const live = groundTargets().filter((t) => t.state !== 'destroyed' && t.type !== 'flak');
    if (!live.length) return fallback;
    return live[pair % live.length];
  };
  return {
    /** The AI aircraft (for hit tests, perception and flak): [{ id, state, side, ... }]. */
    get aircraft() { return list; },
    get watching() { return Boolean(watch); },
    /**
     * A new flight. opts: { count, type, skill, role: 'fighter' | 'interceptor' | 'attacker' } or
     * null; player: { state, model, side }; ground: the terrain or null; scene: { target (a point the
     * attackers go for when there is no target range), groundTargets() }.
     */
    start(opts, player, ground, where = {}) {
      clear();
      watch = null;
      if (!opts?.count) return;
      const p = player.state;
      const h = Math.atan2(p.vel.x, -p.vel.z);
      const role = opts.role ?? 'fighter';
      const groundAt = (x, z) => ground?.height(x, z) ?? 0;
      for (let k = 0; k < opts.count; k += 1) {
        const pair = Math.floor(k / 2);
        const wing = k % 2; // 0 leader, 1 wingman
        const across = (wing ? 1 : -1) * START.pairGap / 2 + pair * START.offset;
        let x;
        let z;
        let heading;
        let altitude;
        const spec = { id: `ai${k + 1}`, type: opts.type, skill: opts.skill, ground, pilot: { role, leaderId: wing ? `ai${k}` : null } };
        if (role === 'attacker') {
          const target = where.target ?? { x: p.pos.x, y: groundAt(p.pos.x, p.pos.z), z: p.pos.z };
          const back = HOME_HEADING.Allied; // they come from the Allied side
          heading = back + Math.PI;
          const ux = Math.sin(back);
          const uz = -Math.cos(back);
          x = target.x + ux * START.attackFrom - uz * across;
          z = target.z + uz * START.attackFrom + ux * across;
          altitude = target.y + START.attackHeight + wing * 60;
          spec.loadout = attackLoadout(opts.type);
          spec.pilot = { role, homeHeading: back, groundTarget: chooser(where.groundTargets ?? (() => []), { pos: target }, k) };
        } else if (role === 'interceptor') {
          // Off the player's left, below him, turning in towards him.
          const sx = -Math.cos(h);
          const sz = -Math.sin(h);
          x = p.pos.x + sx * START.interceptFrom + Math.sin(h) * across;
          z = p.pos.z + sz * START.interceptFrom - Math.cos(h) * across;
          altitude = Math.max(groundAt(x, z) + 400, p.pos.y - START.interceptBelow) + wing * 60;
          heading = Math.atan2(-sx, sz);
          spec.pilot.homeHeading = HOME_HEADING[player.side === 'German' ? 'Allied' : 'German'];
        } else {
          const ux = Math.sin(h);
          const uz = -Math.cos(h);
          x = p.pos.x + ux * START.distance - uz * (across + START.offset / 2);
          z = p.pos.z + uz * START.distance + ux * (across + START.offset / 2);
          altitude = p.pos.y + wing * 60;
          heading = h + Math.PI;
        }
        const a = makeAiAircraft({ ...spec, x, z, altitude, heading });
        a.mesh = createAircraftPlaceholder(a.model);
        a.downAt = null;
        a.shots = 0;
        scene.add(a.mesh);
        list.push(a);
      }
      const what = { fighter: 'ahead', interceptor: 'scrambled to intercept', attacker: 'inbound to attack' }[role];
      notices.push(`${opts.count} × ${list[0].name} (${opts.skill}) ${what}`);
    },
    /**
     * Watch mode: an AI pilot of `skill` flies the player's aircraft (player: { model, state, arm,
     * side }) in `role`; groundTarget() for an attacker.
     */
    watchPlayer(player, skill, role, groundTarget) {
      watch = createAiPilot(player.model, player.arm, skill, { role, homeHeading: HOME_HEADING[player.side], groundTarget, patrolHeight: player.state.pos.y });
      notices.push(`Watching: an AI ${skill} pilot flies your aircraft (C for the views, Tab for targets)`);
    },
    /** In watch mode, before the player's physics step: the AI pilot moves the player's controls. */
    flyPlayer(dt, heightOf, player, controls, world, rand = Math.random) {
      if (!watch || isDown(player.state)) return;
      const me = { ...player, pilot: watch };
      const c = aiStep(watch, me, [me, ...list], heightOf, dt, rand);
      for (const k of ['pitch', 'roll', 'yaw', 'throttle', 'powerLevel', 'fireMg', 'fireCannon']) controls[k] = c[k];
      const put = (q) => spawn(world, { ...q, owner: 'player' });
      if (c.jettison && !watch.dropped) { watch.dropped = true; jettison(player.arm, player.state, put); fireRockets(player.arm, player.state, put, true); }
      if (c.release === 'bombs') releaseBombs(player.arm, player.state, put);
      if (c.release === 'rockets') fireRockets(player.arm, player.state, put, false);
    },
    /** One physics step: each AI pilot flies and fights; player: { id, state, side, model }. */
    step(dt, world, heightOf, player, rand = Math.random) {
      const everyone = [player, ...list];
      for (const a of list) {
        const before = a.rounds;
        stepAiAircraft(a, everyone, heightOf, dt, rand, (q) => spawn(world, q));
        a.shots += a.rounds - before;
      }
    },
    /** Each frame: meshes follow, trails, wrecks cleared, notices of aircraft going down. */
    frame(dt, nowS) {
      for (const a of list) {
        const { pos, q } = a.state;
        a.mesh.position.set(pos.x, pos.y, pos.z);
        a.mesh.quaternion.set(q.x, q.y, q.z, q.w);
        if (a.mesh.userData.gear) a.mesh.userData.gear.visible = false;
        damageTrails(a.model, a.state, dt, puff);
        if (isDown(a.state) && a.downAt === null) {
          a.downAt = nowS;
          notices.push(`${a.name} down: ${downReason(a.state)}`);
        }
        if (a.jettisoned && !a.toldJettison) { a.toldJettison = true; notices.push(`${a.name} jettisons its stores`); }
      }
      const gone = (x) => x.downAt !== null && x.state.crashed && nowS - x.downAt > WRECK_SECONDS;
      for (const a of list.filter(gone)) scene.remove(a.mesh);
      list = list.filter((x) => !gone(x));
    },
    /** For the target marker: each AI aircraft as a target ({ id, pos, size, name, state }). */
    markers() {
      return list.map((a) => ({ id: a.id, pos: a.state.pos, size: { l: a.model.length, w: a.model.span, h: 0 }, name: a.name, state: isDown(a.state) ? 'destroyed' : 'intact', aircraft: true }));
    },
    takeNotice() { return notices.length ? notices.splice(0).join(' · ') : null; },
    /** Rounds fired by AI aircraft within `near` m of (x, y, z) this frame, for the sound. */
    shotsNear(x, y, z, near = 800) {
      let n = 0;
      for (const a of list) {
        if (Math.hypot(a.state.pos.x - x, a.state.pos.y - y, a.state.pos.z - z) < near) n += a.shots;
        a.shots = 0;
      }
      return n;
    },
  };
}
