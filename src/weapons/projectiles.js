// Everything in flight after it leaves an aircraft: bullets and shells, rockets and bombs (Phase 5).
// Each step moves them (src/weapons/ballistics.js) and checks them against the ground; what happens
// is reported as events for the targets (Part B) and the display:
//   { type: 'impact', kind, weapon, pos, vel, surface }  a round, rocket or bomb reaching the ground
//   { type: 'hit', kind, weapon, pos, vel, target, normal, range } a round, rocket or bomb striking a target (Part B)
//   { type: 'explosion', kind, weapon, pos, filling }     a rocket or armed bomb going off (after its fuze delay)
//   { type: 'aircraftHit', kind, weapon, pos, vel, zone, engine, aircraft, owner } a flak shell or a
//     round striking an aircraft (Part C; Phase 6: any aircraft but the one that fired it)
//   { type: 'airburst', weapon, pos }                     a flak shell that missed bursting as it self-destructs
// Pure: no rendering (D3).

import { stepProjectile } from './ballistics.js';
import { unwrap } from '../aircraft/common.js';
import { ROCKETS, BOMBS } from './weaponData.js';

/** Most projectiles kept in flight at once; the oldest bullets go first beyond this. */
export const MAX_PROJECTILES = 3000;

export function createProjectiles() {
  return { list: [], fuzes: [], events: [], nextId: 1 };
}

/** Add a projectile: { kind, type, round, pos, vel, tracer?, armed?, fuzeDelay?, life (s) }. Returns it. */
export function spawn(world, p) {
  if (world.list.length >= MAX_PROJECTILES) {
    const k = world.list.findIndex((q) => q.kind === 'bullet');
    if (k < 0) return null;
    world.list.splice(k, 1);
  }
  const proj = { ...p, pos: { ...p.pos }, vel: { ...p.vel }, age: 0, id: world.nextId, done: false };
  world.nextId += 1;
  world.list.push(proj);
  return proj;
}

const fillingOf = (p) => unwrap((p.kind === 'bomb' ? BOMBS : ROCKETS)[p.type])?.filling ?? 0;

/**
 * Move everything one step. ground: { height(x, z), surface(x, z) } or null (flat y = 0).
 * hitTest(from, to): the target the path from → to strikes ({ target, point, normal }) or null.
 * Events of this step are in world.events (cleared at the start of each step).
 */
export function stepProjectiles(world, dt, ground, hitTest = null, aircraftTest = null) {
  world.events.length = 0;
  const heightAt = (x, z) => ground?.height(x, z) ?? 0;
  for (const p of world.list) {
    const from = { ...p.pos };
    stepProjectile(p, dt);
    p.range = (p.range ?? 0) + Math.hypot(p.pos.x - from.x, p.pos.y - from.y, p.pos.z - from.z);
    // Flak shells and gun rounds against the aircraft (never the one that fired them); then the ground targets.
    if (p.kind === 'shell' || p.kind === 'bullet') {
      const h = aircraftTest?.(from, p.pos, p);
      if (h) {
        p.done = true;
        world.events.push({ type: 'aircraftHit', kind: p.kind, weapon: p.type, pos: { ...p.pos }, vel: { ...p.vel }, zone: h.zone, engine: h.engine, aircraft: h.aircraft ?? null, owner: p.owner ?? null, id: p.id });
        continue;
      }
    }
    const struck = p.kind === 'shell' ? null : hitTest?.(from, p.pos);
    if (struck) {
      p.pos = { ...struck.point };
      p.done = true;
      world.events.push({ type: 'hit', kind: p.kind, weapon: p.type, pos: { ...p.pos }, vel: { ...p.vel }, target: struck.target, normal: struck.normal, range: p.range, id: p.id });
      if (p.kind !== 'bullet' && p.armed) world.fuzes.push({ at: p.age + (p.fuzeDelay ?? 0), age: p.age, p });
      continue;
    }
    const h = heightAt(p.pos.x, p.pos.z);
    if (p.pos.y <= h) {
      p.pos.y = h;
      p.done = true;
      world.events.push({ type: 'impact', kind: p.kind, weapon: p.type, pos: { ...p.pos }, vel: { ...p.vel }, surface: ground?.surface?.(p.pos.x, p.pos.z) ?? 'grass', id: p.id });
      if (p.kind !== 'bullet' && p.armed) world.fuzes.push({ at: p.age + (p.fuzeDelay ?? 0), age: p.age, p });
    } else if (p.age > p.life) {
      p.done = true;
      if (p.burstAtEnd) world.events.push({ type: 'airburst', weapon: p.type, pos: { ...p.pos }, id: p.id });
    }
  }
  world.list = world.list.filter((p) => !p.done);
  // Delayed fuzes run on after impact; the projectile lies where it struck.
  for (const f of world.fuzes) {
    f.age += dt;
    if (f.age >= f.at) {
      f.fired = true;
      world.events.push({ type: 'explosion', kind: f.p.kind, weapon: f.p.type, pos: { ...f.p.pos }, filling: fillingOf(f.p), id: f.p.id });
    }
  }
  world.fuzes = world.fuzes.filter((f) => !f.fired);
}
