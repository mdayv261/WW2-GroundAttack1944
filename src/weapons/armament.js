// An aircraft's weapons in flight (Phase 5): guns firing at their rate while the trigger is held,
// bombs released, rockets fired in pairs or a salvo, and stores jettisoned. Stores add mass and drag
// to the flight state until they go (state.mass, state.storeDragArea). Pure: the projectiles are
// handed to `spawn` (src/weapons/projectiles.js); no rendering (D3).

import { unwrap } from '../aircraft/common.js';
import { ARMAMENT } from '../aircraft/armament.js';
import { GUNS, ROCKETS, BOMBS, FUZES, roundOf } from './weaponData.js';
import { vec, add, sub, scale, rotate, length } from '../core/math3.js';

/** The pilot's eye, where the sight line starts (shared with the cockpit camera). Display estimates. */
export const EYE = Object.freeze({ aboveCg: 0.75, behindCgFraction: 0.05 });
/** Gun dispersion (rad, standard deviation): not found; a typical 2 mil for fixed aircraft guns. */
export const DISPERSION = 0.002;
/** Every this many rounds is a tracer, for the display (belt make-up not found). */
export const TRACER_EVERY = 4;

const unit = (v) => scale(v, 1 / (length(v) || 1));

/** The loadouts offered for an aircraft: [{ id, label }]. */
export function loadoutsFor(aircraftId) {
  return Object.entries(ARMAMENT[aircraftId]?.loadouts ?? { clean: { label: 'Guns only' } }).map(([id, l]) => ({ id, label: l.label }));
}

/**
 * The weapons of one aircraft with one loadout. model: the built aircraft (for its length);
 * fuze: 'instant' | 'short' | 'long' for the bombs.
 */
export function createArmament(model, aircraftId, loadoutId = 'clean', fuze = 'short') {
  const data = unwrap(ARMAMENT[aircraftId] ?? { nation: 'US', sight: 'N-3B', guns: [], loadouts: { clean: { stations: [] } } });
  const loadout = data.loadouts[loadoutId] ?? data.loadouts.clean;
  const eye = vec(-EYE.behindCgFraction * model.length, EYE.aboveCg, 0);
  const guns = [...data.guns, ...(loadout.guns ?? [])].map((g) => {
    const pos = vec(...g.at);
    // Harmonised guns point at the sight line `harmonise` m ahead; the others parallel to it.
    const dir = g.harmonise ? unit(sub(add(eye, vec(g.harmonise, 0, 0)), pos)) : vec(1, 0, 0);
    const w = unwrap(GUNS[g.type]);
    return { type: g.type, trigger: g.trigger, pos, dir, rounds: g.rounds, rate: w.rate, velocity: w.velocity, round: roundOf(w, 'gun'), timer: 0, fired: 0 };
  });
  const stations = loadout.stations.map((s, k) => ({ ...s, id: k, pos: vec(...s.at), mass: unwrap(s.store === 'bomb' ? BOMBS[s.type] : ROCKETS[s.type]).mass, drag: s.drag ?? 0, gone: false }));
  const launchers = (loadout.launchers ?? []).map((l) => ({ ...l, mass: unwrap(ROCKETS.m8).launcherMass, gone: false }));
  const rails = loadout.rails ?? null;
  return {
    aircraftId, loadoutId, nation: data.nation, sight: data.sight, eye, guns, stations, launchers, rails,
    store: loadout.store ?? null, // a store the flight model already knows (the Bf 109's gondolas)
    fuze, fuzeDelay: unwrap(FUZES[data.nation === 'German' ? 'German' : data.nation === 'British' ? 'British' : 'US'])[fuze],
    seed: 12345, released: [], // the last projectiles released, for the weapon view
  };
}

/** Mass and drag area of everything the aircraft still carries. */
export function storeLoad(arm) {
  let mass = 0;
  let drag = 0;
  for (const s of arm.stations) if (!s.gone) { mass += s.mass; drag += s.drag; }
  for (const l of arm.launchers) if (!l.gone) { mass += l.mass; drag += l.drag; }
  if (arm.rails) { mass += arm.rails.mass; drag += arm.rails.drag; }
  return { mass, drag };
}

/** Put the stores on a new flight state (its mass is the aircraft without stores). */
export function loadStores(arm, state, model) {
  const { mass, drag } = storeLoad(arm);
  state.mass += mass;
  state.storeDragArea = drag;
  if (arm.store && !state.stores.includes(arm.store)) {
    state.stores.push(arm.store); // its drag is in the flight model's own store table
    state.mass += model.stores[arm.store]?.mass ?? 0;
  }
}

function dropStore(arm, state, item) {
  item.gone = true;
  state.mass -= item.mass;
  state.storeDragArea = storeLoad(arm).drag;
}

/** A pseudo-random number in -1..1 (repeatable per armament, for the tests). */
function rand(arm) {
  arm.seed = (arm.seed * 1103515245 + 12345) % 2147483648;
  return (arm.seed / 2147483648) * 2 - 1;
}

/** World position and velocity of a point fixed to the aircraft, and a body direction turned to world. */
function launch(state, pos, dir, speed) {
  return { pos: add(state.pos, rotate(state.q, pos)), vel: add(state.vel, scale(rotate(state.q, dir), speed)) };
}

/**
 * Fire the guns for one step: { mg, cannon } held. An aircraft with one kind of gun fires it from
 * either trigger. Calls spawn({ kind: 'bullet', ... }) for each round.
 */
export function fireGuns(arm, state, triggers, dt, spawn) {
  const kinds = new Set(arm.guns.map((g) => g.trigger));
  for (const g of arm.guns) {
    const held = kinds.size === 1 ? triggers.mg || triggers.cannon : triggers[g.trigger];
    if (!held || g.rounds <= 0) { g.timer = Math.min(g.timer, 0); continue; }
    g.timer += dt;
    const interval = 1 / g.rate;
    while (g.timer >= 0 && g.rounds > 0) {
      g.timer -= interval;
      g.rounds -= 1;
      g.fired += 1;
      const d = unit(add(g.dir, vec(0, rand(arm) * DISPERSION, rand(arm) * DISPERSION)));
      const { pos, vel } = launch(state, g.pos, d, g.velocity);
      spawn({ kind: 'bullet', type: g.type, round: g.round, pos, vel, tracer: g.fired % TRACER_EVERY === 1, life: 6 });
    }
  }
}

/** Release every bomb carried (armed, with the chosen fuze). Returns how many went. */
export function releaseBombs(arm, state, spawn, armed = true) {
  let n = 0;
  for (const s of arm.stations) {
    if (s.gone || s.store !== 'bomb') continue;
    dropStore(arm, state, s);
    const { pos, vel } = launch(state, s.pos, vec(1, 0, 0), 0);
    const p = spawn({ kind: 'bomb', type: s.type, round: roundOf(unwrap(BOMBS[s.type]), 'bomb'), pos, vel, armed, fuzeDelay: arm.fuzeDelay, life: 120 });
    if (p) arm.released = [p];
    n += 1;
  }
  return n;
}

/** Fire rockets: the next pair (one from each side, outboard first) or every rocket left (salvo). */
export function fireRockets(arm, state, spawn, salvo = false) {
  const left = arm.stations.filter((s) => !s.gone && s.store === 'rocket');
  if (!left.length) return 0;
  const outboard = (side) => left.filter((s) => Math.sign(s.pos.z) === side).sort((a, b) => Math.abs(b.pos.z) - Math.abs(a.pos.z))[0];
  const pick = salvo ? left : [outboard(-1), outboard(1)].filter(Boolean);
  arm.released = [];
  for (const s of pick) {
    dropStore(arm, state, s);
    const w = unwrap(ROCKETS[s.type]);
    const { pos, vel } = launch(state, s.pos, vec(1, 0, 0), 0);
    const p = spawn({ kind: 'rocket', type: s.type, round: roundOf(w, 'rocket'), pos, vel, armed: true, fuzeDelay: w.fuzeDelay ?? 0, life: 30 });
    if (p) arm.released.push(p);
  }
  return pick.length;
}

/**
 * Jettison: bombs fall unarmed and M10 launchers drop with any rockets in them. Rocket rails stay,
 * and RP-3s cannot be jettisoned except by firing (S57). Returns what went, for the notice.
 */
export function jettison(arm, state, spawn) {
  const bombs = releaseBombs(arm, state, spawn, false);
  let launchers = 0;
  for (const l of arm.launchers) {
    if (l.gone) continue;
    dropStore(arm, state, l);
    launchers += 1;
  }
  if (launchers) for (const s of arm.stations) if (!s.gone && s.type === 'm8') dropStore(arm, state, s);
  return { bombs, launchers };
}

/** Rounds left by trigger, and stores left, for the displays. */
export function ammunition(arm) {
  const count = (t) => arm.guns.filter((g) => g.trigger === t).reduce((n, g) => n + g.rounds, 0);
  const left = (store) => arm.stations.filter((s) => !s.gone && s.store === store).length;
  return { mg: count('mg'), cannon: count('cannon'), bombs: left('bomb'), rockets: left('rocket') };
}
