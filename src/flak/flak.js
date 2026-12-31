// Flak in action (Phase 5 part C; D62): each gun site watches for an enemy aircraft within its
// range, waits its reaction time, then fires at its rate, aiming ahead of the aircraft by the
// shell's flight time (and up for its drop), with an aiming error. Shells are projectiles
// (src/weapons/projectiles.js); a miss bursts when it self-destructs. Pure.

import { unwrap } from '../aircraft/common.js';
import { FLAK_GUNS, FLAK_SKILL, FLAK_AIM } from './flakData.js';
import { firingTable, lookUp } from '../weapons/firingTable.js';

const GUNS = unwrap(FLAK_GUNS);
const SKILL = unwrap(FLAK_SKILL);
const AIM = unwrap(FLAK_AIM);
/** Lowest angle (rad) a gun fires at: not into the ground or along it (estimate). */
const MIN_ELEVATION = 0.03;

export const flakGun = (type) => GUNS[type];

/** A shell's ballistic body for the projectile system. */
export function flakRound(type) {
  const g = GUNS[type];
  return { mass: g.mass, area: Math.PI * (g.calibre / 2) ** 2, form: g.form };
}

const flightTable = (type) => firingTable(`flak:${type}`, flakRound(type), GUNS[type].velocity, GUNS[type].range);

/** Where gun `type` at `gun` must aim (world point) to meet a target at `pos` moving at `vel`. */
export function leadPoint(gun, pos, vel, type) {
  const rows = flightTable(type);
  let { t } = lookUp(rows, Math.hypot(pos.x - gun.x, pos.y - gun.y, pos.z - gun.z));
  let aim = pos;
  let drop = 0;
  for (let k = 0; k < 3; k += 1) {
    aim = { x: pos.x + vel.x * t, y: pos.y + vel.y * t, z: pos.z + vel.z * t };
    ({ t, drop } = lookUp(rows, Math.hypot(aim.x - gun.x, aim.y - gun.y, aim.z - gun.z)));
  }
  return { x: aim.x, y: aim.y + drop, z: aim.z, t };
}

/** Gaussian random number (mean 0, deviation 1) from rand(). */
function gauss(rand) {
  return Math.sqrt(-2 * Math.log(Math.max(1e-9, rand()))) * Math.cos(2 * Math.PI * rand());
}

/**
 * One step of every site against the aircraft: one { id?, pos, vel, side } or a list (each site
 * engages the nearest enemy in range). sites: [{ type, target (the gun
 * as a ground target), timer, seen }]. skill: 'Novice' | 'Regular' | 'Ace'. Calls spawn(shell).
 */
export function stepFlak(sites, aircraft, dt, skill, spawn, rand = Math.random) {
  const s = SKILL[skill] ?? SKILL.Regular;
  const list = Array.isArray(aircraft) ? aircraft : [aircraft];
  for (const site of sites) {
    const g = GUNS[site.type];
    const t = site.target;
    if (t.state === 'destroyed') { site.seen = 0; continue; }
    const muzzle = { x: t.pos.x, y: t.pos.y + 2, z: t.pos.z };
    // The crew engages the nearest enemy aircraft within range and above the lowest elevation (Phase 6).
    let best = null;
    let bestD = Infinity;
    for (const a of list) {
      if (g.side === a.side) continue;
      const d = Math.hypot(a.pos.x - muzzle.x, a.pos.y - muzzle.y, a.pos.z - muzzle.z);
      if (d <= g.range && (a.pos.y - muzzle.y) / d >= MIN_ELEVATION && d < bestD) { best = a; bestD = d; }
    }
    if (!best) { site.seen = 0; continue; }
    const key = best.id ?? 'one';
    if (site.onId !== key) { site.onId = key; site.seen = 0; } // a new target: they must find it first
    site.seen = (site.seen ?? 0) + dt;
    // The crew's lead error wanders: they walk their fire onto (and off) the target.
    const keep = Math.exp(-dt / AIM.drift);
    const kick = s.error * Math.sqrt(1 - keep * keep);
    site.bias ??= { x: gauss(rand) * s.error, y: gauss(rand) * s.error, z: gauss(rand) * s.error };
    site.bias = { x: site.bias.x * keep + gauss(rand) * kick, y: site.bias.y * keep + gauss(rand) * kick, z: site.bias.z * keep + gauss(rand) * kick };
    if (site.seen < s.reaction) continue;
    site.timer = (site.timer ?? 0) + dt;
    const interval = 1 / g.rate;
    while (site.timer >= interval) {
      site.timer -= interval;
      const aim = leadPoint(muzzle, best.pos, best.vel, site.type);
      let ux = aim.x - muzzle.x;
      let uy = aim.y - muzzle.y;
      let uz = aim.z - muzzle.z;
      const n = Math.hypot(ux, uy, uz);
      ux = ux / n + site.bias.x + gauss(rand) * AIM.dispersion;
      uy = uy / n + site.bias.y + gauss(rand) * AIM.dispersion;
      uz = uz / n + site.bias.z + gauss(rand) * AIM.dispersion;
      const m = Math.hypot(ux, uy, uz);
      spawn({ kind: 'shell', type: site.type, round: flakRound(site.type), pos: muzzle, vel: { x: (ux / m) * g.velocity, y: (uy / m) * g.velocity, z: (uz / m) * g.velocity }, tracer: true, life: g.selfDestruct, burstAtEnd: g.filling > 0 });
    }
  }
}
