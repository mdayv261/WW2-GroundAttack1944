// Damage to an aircraft (Phase 5 part C; D62), for the player and the AI alike: what a hit in each
// zone (src/physics/damageZones.js) does, and how damage grows over time (coolant and oil running
// out, fuel leaking, fire). The flight model reads the result: engine health and seizure, control
// effectiveness, extra drag, structural weakening and the pilot's state. Pure; random draws come
// from the caller's rand() so the tests can repeat them.
// How fast leaks run, how often hits start fires and so on were not found in any source read: every
// figure below is an estimate (D62), chosen so a 2 cm hit is serious and a 3.7 cm hit grave.

import { estimate, unwrap } from '../aircraft/common.js';
import { damageZones } from './damageZones.js';

export const DAMAGE_DATA = {
  energyForFull: estimate(2.5e5, 'Shell energy (J, motion plus explosive) for the gravest hit: a 3.7 cm or 40 mm shell; a 2 cm shell about 0.4'),
  fillingEnergy: estimate(4.2e6, 'TNT about 4.2 MJ/kg (standard figure)'),
  engineLoss: estimate(0.6, 'Engine health lost to a full-severity hit'),
  engineFire: estimate(0.1, 'Chance a full-severity engine hit starts a fire'),
  engineOil: estimate(0.3, 'Chance a full-severity engine hit holes the oil system'),
  coolantLeak: estimate(0.06, 'Share of the coolant lost per second after a full-severity radiator hit (S24: the cooling system was vulnerable to ground fire)'),
  coolantLow: estimate(0.3, 'Coolant share below which the engine overheats'),
  oilLeak: estimate(0.02, 'Share of the oil lost per second after a full-severity oil hit'),
  oilLow: estimate(0.2, 'Oil share below which the engine runs dry'),
  seizeSeconds: estimate(60, 'Seconds of overheating or running dry before the engine seizes ("within a minute or two"; the Bf 109 could fly about five minutes with its radiators closed, S27 summary)'),
  armouredOil: estimate(0.5, 'Share of an oil hit an armoured cooler ring still lets through (Fw 190)'),
  fuelLeak: estimate(0.8, 'Fuel lost (kg/s) from an unprotected tank after a full-severity hit'),
  sealedLeak: estimate(0.1, 'Fuel lost (kg/s) from a self-sealing tank, sealing over 15 s'),
  sealSeconds: estimate(15, 'Seconds for a self-sealing tank to close'),
  fuelFire: estimate(0.2, 'Chance a full-severity hit on an unprotected tank starts a fire'),
  sealedFire: estimate(0.05, 'Chance for a self-sealing tank'),
  pilotArmourStops: estimate(0.5, 'Chance pilot armour stops a hit on the cockpit'),
  pilotKilled: estimate(0.25, 'Product owner (D62): about one pilot hit in four kills'),
  woundPerHit: estimate(0.5, 'Wound (0..1) from a full-severity cockpit hit, plus 0.2'),
  wingWeaken: estimate(0.2, 'Structural damage from a full-severity wing hit (raised in Phase 6: 20 mm hits did serious harm)'),
  wingDrag: estimate(0.03, 'Drag area (m²) added by a full-severity wing hit'),
  aileronLoss: estimate(0.25, 'Aileron effect lost to a full-severity wing hit'),
  wingOff: estimate(0.15, 'Chance a hit of severity 0.9 or more takes the wing off'),
  tailLoss: estimate(0.35, 'Elevator or rudder effect lost to a full-severity tail hit'),
  bodyWeaken: estimate(0.08, 'Structural damage from a full-severity fuselage or tail hit (raised in Phase 6)'),
  fireSeconds: estimate(45, 'Product owner (D62): a fire burns through the wing in about 30-60 s'),
  fireOutSpeed: estimate(180, 'Indicated airspeed (m/s, about 400 mph) above which a dive may blow the fire out'),
  fireOutChance: estimate(0.12, 'Chance per second of blowing the fire out in such a dive'),
  woundGain: estimate(0.5, 'A fully wounded pilot feels g half as much again'),
};
export const DAMAGE_RULES = unwrap(DAMAGE_DATA);
const R = DAMAGE_RULES;

/** A fresh damage record for an aircraft (zones built from the model). */
export function createDamage(model) {
  const { zones, protection } = damageZones(model);
  const liquid = !['radial', 'jet'].includes(protection.cooling);
  return {
    zones, protection,
    engines: model.engines.map(() => ({ coolant: liquid ? 1 : null, coolantLeak: 0, oil: 1, oilLeak: 0, hot: 0 })),
    fuelLeak: 0, sealing: 0, fire: false, fireTime: 0,
    controls: { elevator: 1, aileron: 1, rudder: 1 },
    structure: 0, dragArea: 0,
    wounded: 0, killed: false,
    events: [], // notices since last read
  };
}

/** Severity (0..1) of a shell: its energy of motion and explosive against the gravest hit. */
export function severity(mass, speed, filling = 0) {
  return Math.min(1, (0.5 * mass * speed * speed + filling * R.fillingEnergy) / R.energyForFull);
}

const say = (d, text) => { if (!d.events.includes(text)) d.events.push(text); };

/** A hit in `zone` (engine index for engine parts) of severity s. state.engines carry health and seizure. */
export function applyHit(state, zone, engine, s, rand = Math.random) {
  const d = state.damage;
  const e = engine ?? 0;
  const eng = state.engines[e];
  const ed = d.engines[e];
  switch (zone) {
    case 'engine':
      eng.health = Math.max(0, (eng.health ?? 1) - R.engineLoss * s);
      say(d, state.engines.length > 1 ? `${e ? 'Right' : 'Left'} engine hit` : 'Engine hit: losing power');
      if (eng.health <= 0) seize(state, e, 'Engine destroyed');
      if (rand() < R.engineOil * s) { ed.oilLeak += R.oilLeak * s; say(d, 'Oil system hit: oil pressure falling'); }
      if (rand() < R.engineFire * s) startFire(d);
      break;
    case 'radiator':
      if (ed.coolant === null) break;
      ed.coolantLeak += R.coolantLeak * s;
      say(d, 'Coolant hit: engine will overheat');
      break;
    case 'oil':
      ed.oilLeak += R.oilLeak * s * (d.protection.oilArmour ? R.armouredOil : 1);
      say(d, 'Oil cooler hit: oil pressure falling');
      break;
    case 'fuel':
      if (d.protection.selfSealing) { d.fuelLeak += R.sealedLeak * s; d.sealing = R.sealSeconds; say(d, 'Fuel tank hit (self-sealing)'); }
      else { d.fuelLeak += R.fuelLeak * s; say(d, 'Fuel tank hit: fuel leaking'); }
      if (rand() < (d.protection.selfSealing ? R.sealedFire : R.fuelFire) * s) startFire(d);
      break;
    case 'cockpit':
      if (d.protection.pilotArmour && rand() < R.pilotArmourStops) { say(d, 'Hit on the armour behind the seat'); break; }
      if (rand() < R.pilotKilled) {
        d.killed = true;
        state.crashed = true;
        state.crashReason = 'the pilot was killed';
        say(d, 'The pilot has been killed');
      } else {
        d.wounded = Math.min(1, d.wounded + R.woundPerHit * s + 0.2);
        say(d, 'Pilot wounded');
      }
      break;
    case 'leftWing': case 'rightWing':
      d.structure += R.wingWeaken * s;
      d.dragArea += R.wingDrag * s;
      d.controls.aileron *= 1 - R.aileronLoss * s;
      say(d, `${zone === 'leftWing' ? 'Left' : 'Right'} wing hit`);
      if (s >= 0.9 && rand() < R.wingOff) { d.structure = 1; say(d, 'A wing has come off'); }
      break;
    case 'tail':
      if (rand() < 0.5) { d.controls.elevator *= 1 - R.tailLoss * s; say(d, 'Tail hit: elevator damaged'); }
      else { d.controls.rudder *= 1 - R.tailLoss * s; say(d, 'Tail hit: rudder damaged'); }
      d.structure += R.bodyWeaken * s;
      break;
    default:
      d.structure += R.bodyWeaken * s;
      say(d, 'Fuselage hit');
  }
  if (d.structure >= 1) state.structure.broken = true;
}

function startFire(d) {
  if (d.fire) return;
  d.fire = true;
  d.fireTime = 0;
  say(d, 'FIRE! Dive fast to blow it out');
}

function seize(state, e, text) {
  const eng = state.engines[e];
  if (eng.seized) return;
  eng.seized = true;
  eng.health = 0;
  say(state.damage, state.engines.length > 1 ? `${e ? 'Right' : 'Left'} engine: ${text.toLowerCase()}` : text);
}

/** A burst near the aircraft (its own bomb): structural damage and hits on parts, by its share (0..1). */
export function applyBurst(state, share, rand = Math.random) {
  const parts = ['engine', 'leftWing', 'rightWing', 'tail', 'fuel', 'fuselage'];
  state.damage.structure += 0.5 * share;
  for (let k = 0; k < 3; k += 1) applyHit(state, parts[Math.floor(rand() * parts.length)], Math.floor(rand() * state.engines.length), share * 0.6, rand);
}

/** One step: leaks, overheating, seizure, fire. ias in m/s. */
export function stepDamage(model, state, dt, ias, rand = Math.random) {
  const d = state.damage;
  d.engines.forEach((ed, i) => {
    if (ed.coolant !== null && ed.coolantLeak > 0) ed.coolant = Math.max(0, ed.coolant - ed.coolantLeak * dt);
    if (ed.oilLeak > 0) ed.oil = Math.max(0, ed.oil - ed.oilLeak * dt);
    const dry = (ed.coolant !== null && ed.coolant < R.coolantLow) || ed.oil < R.oilLow;
    if (dry && !state.engines[i].seized && (state.engines[i].running !== false || state.engines[i].lit)) {
      if (ed.hot === 0) say(d, ed.oil < R.oilLow ? 'Oil pressure gone: the engine will seize' : 'Engine overheating: it will seize');
      ed.hot += dt / R.seizeSeconds;
      if (ed.hot >= 1) seize(state, i, 'Engine seized');
    }
  });
  if (d.fuelLeak > 0) {
    state.mass = Math.max(model.mass.empty, state.mass - d.fuelLeak * dt);
    if (d.sealing > 0) { d.sealing -= dt; if (d.sealing <= 0) { d.fuelLeak = 0; say(d, 'The tank has sealed'); } }
  }
  if (d.fire) {
    d.fireTime += dt;
    d.structure += dt / R.fireSeconds;
    if (ias > R.fireOutSpeed && rand() < R.fireOutChance * dt) { d.fire = false; say(d, 'The fire is out'); }
    if (d.structure >= 1 && !state.structure.broken) { state.structure.broken = true; say(d, 'The fire has burnt through the wing'); }
  }
}

/** The pilot's controls as the damaged aircraft passes them on (control surfaces weakened or jammed). */
export function damagedControls(state, controls) {
  const c = state.damage?.controls;
  if (!c || (c.elevator === 1 && c.aileron === 1 && c.rudder === 1)) return controls;
  return { ...controls, pitch: controls.pitch * c.elevator, roll: controls.roll * c.aileron, yaw: controls.yaw * c.rudder };
}

/** Notices since the last call. */
export function takeDamageEvents(state) {
  return state.damage ? state.damage.events.splice(0) : [];
}
