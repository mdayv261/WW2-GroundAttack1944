// AI aircraft in a flight (Phase 6 part A; D63): opponents placed ahead of the player, each flown
// by its AI pilot through the same flight model, weapons and damage as the player's (spec §5), drawn
// with its side's colours, leaving damage trails, and marked for the Tab marker.

import { AIRCRAFT } from './aircraft/index.js';
import { buildModel } from './physics/aircraftModel.js';
import { createFlightState, step } from './physics/flightModel.js';
import { createControlInput } from './core/controlInput.js';
import { createArmament, fireGuns } from './weapons/armament.js';
import { spawn } from './weapons/projectiles.js';
import { createAiPilot, aiStep, isDown } from './ai/aiPilot.js';
import { downReason } from './ai/duel.js';
import { createAircraftPlaceholder } from './render/aircraftPlaceholder.js';
import { damageTrails } from './aircraftDamage.js';

/** Placement choices. */
const START = { distance: 4000, pairGap: 250, offset: 600 };
const WRECK_SECONDS = 20; // a crashed AI aircraft is cleared after this

export function createAirCombat(scene, puff) {
  let list = [];
  const notices = [];
  const clear = () => { for (const a of list) scene.remove(a.mesh); list = []; };
  return {
    /** The AI aircraft (for hit tests and perception): [{ id, state, side, ... }]. */
    get aircraft() { return list; },
    /**
     * A new flight: `count` opponents of `type` and `skill`, starting ahead of the player (state)
     * and heading towards him. ground: the terrain (or null).
     */
    start(opts, player, ground) {
      clear();
      if (!opts?.count) return;
      const p = player.state;
      const h = Math.atan2(p.vel.x, -p.vel.z);
      const ux = Math.sin(h);
      const uz = -Math.cos(h);
      for (let k = 0; k < opts.count; k += 1) {
        const model = buildModel(AIRCRAFT[opts.type]);
        const pair = Math.floor(k / 2);
        const across = (k % 2 ? 1 : -1) * START.pairGap / 2 + pair * START.offset + START.offset / 2;
        const x = p.pos.x + ux * START.distance - uz * across;
        const z = p.pos.z + uz * START.distance + ux * across;
        const state = createFlightState(model, { x, z, altitude: p.pos.y + (k % 2) * 60, speed: 140, heading: h + Math.PI, ground });
        const arm = createArmament(model, opts.type, 'clean');
        const pilot = createAiPilot(model, arm, opts.skill, { patrolHeading: h + Math.PI, patrolHeight: p.pos.y });
        const mesh = createAircraftPlaceholder(model);
        scene.add(mesh);
        list.push({ id: `ai${k + 1}`, name: model.name, type: opts.type, side: model.side, skill: opts.skill, model, state, arm, pilot, controls: createControlInput(), mesh, downAt: null, shots: 0 });
      }
      notices.push(`${opts.count} × ${list[0].name} (${opts.skill}) ahead, ${START.distance / 1000} km`);
    },
    /** One physics step: each AI pilot flies and fights; player: { id, state, side }. */
    step(dt, world, heightOf, player, rand = Math.random) {
      const everyone = [player, ...list];
      for (const a of list) {
        if (isDown(a.state)) { a.down = true; continue; }
        Object.assign(a.controls, aiStep(a.pilot, a, everyone, heightOf, dt, rand));
        step(a.model, a.state, a.controls, dt);
        fireGuns(a.arm, a.state, { mg: a.controls.fireMg, cannon: a.controls.fireCannon }, dt, (p) => { a.shots += 1; spawn(world, { ...p, owner: a.id }); });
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
      }
      for (const a of list.filter((x) => x.downAt !== null && x.state.crashed && nowS - x.downAt > WRECK_SECONDS)) scene.remove(a.mesh);
      list = list.filter((x) => !(x.downAt !== null && x.state.crashed && nowS - x.downAt > WRECK_SECONDS));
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
