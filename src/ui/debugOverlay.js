// F3 flight-data readout. Units follow the aircraft's nation (D19): Allied mph / ft / ft/min and
// horsepower, German km/h / m / m/s and PS. Reads the flight state; never changes it.

import { UNIT } from '../core/units.js';
import { equivalentAirspeed } from '../physics/atmosphere.js';
import { timeLeft } from '../physics/engine.js';
import { POWER } from '../core/controlInput.js';

const DEG = 180 / Math.PI;
const POWER_NAMES = { [POWER.NORMAL]: 'normal', [POWER.EMERGENCY]: 'emergency', [POWER.BOOST]: 'boost' };
const RATING_NAMES = { combat: 'climb & combat', emergency: 'emergency', boost: 'boost (MW 50 / water / increased)' };

function unitsFor(model) {
  if (model.nation === 'DE') {
    return { speed: [UNIT.KMH, 'km/h'], height: [1, 'm'], climb: [1, 'm/s'], power: [UNIT.PS, 'PS'] };
  }
  return { speed: [UNIT.MPH, 'mph'], height: [UNIT.FT, 'ft'], climb: [UNIT.FPM, 'ft/min'], power: [UNIT.HP, 'hp'] };
}

/**
 * Elevator trim as the tailplane angle it gives, in degrees, + nose up (D46): the trim range is a share of the
 * full elevator, which the model expresses as an equivalent tailplane angle.
 */
export function trimDegrees(model, controls) {
  return (controls.pitchTrim * model.controls.trim * model.controls.elevator) / UNIT.DEG;
}

function trimText(model, controls) {
  const deg = trimDegrees(model, controls);
  if (Math.abs(deg) < 0.05) return '0.0°';
  return `${deg > 0 ? '+' : '−'}${Math.abs(deg).toFixed(1)}° ${deg > 0 ? 'nose up' : 'nose down'}`;
}

export function createDebugOverlay(element) {
  let visible = true;
  const show = (v) => { visible = v; element.style.display = v ? 'block' : 'none'; };
  show(true);

  /** One line per engine on the twins and the jet; null for a single-engine fighter (power line above). */
  function engineLine(model, state, controls, u, f, levers) {
    const engines = state.out.engines ?? [];
    if (engines.length < 2) return null;
    const side = ['L', 'R'];
    const parts = engines.map((e, i) => {
      if (model.jet) {
        const what = e.failed ? 'FAILED' : e.starting ? 'starting' : e.surging ? '<span class="warn">COMPRESSOR STALL</span>' : e.running ? '' : 'out';
        return `${side[i]} ${Math.round(e.rpm)} rpm ${Math.round(e.egt)} °C ${(e.thrust / 1000).toFixed(1)} kN ${what}`;
      }
      if (!e.running) return `${side[i]} stopped${e.feathered ? ', feathered' : ', windmilling'}`;
      return `${side[i]} ${f(e.power, u.power)} ${e.rpm} rpm`;
    });
    const sel = levers ? ` · throttle moves ${levers.selected === 'both' ? 'both' : side[levers.selected]} (K)` : '';
    return `Engines: ${parts.join(' · ')}${sel}`;
  }

  function update(model, state, controls, levers = null) {
    if (!visible || !state.out.air) return;
    const u = unitsFor(model);
    const o = state.out;
    const f = (x, [k, unit], digits = 0) => `${(x / k).toFixed(digits)} ${unit}`;
    const ias = equivalentAirspeed(o.speed, state.pos.y);
    const left = model.jet ? null : timeLeft(state.engine); // jets have no rating timers
    const s = state.structure;
    const lines = [
      `<b>${model.name}</b>`,
      `IAS ${f(ias, u.speed)} · TAS ${f(o.speed, u.speed)} · Mach ${o.mach.toFixed(2)}`,
      `Height ${f(state.pos.y, u.height)} · Climb ${f(state.vel.y, u.climb, u.climb[1] === 'm/s' ? 1 : 0)}`,
      `AoA ${(o.alpha * DEG).toFixed(1)}° · Sideslip ${(o.beta * DEG).toFixed(1)}° · g ${(o.nz ?? 1).toFixed(2)}`,
      `Thrust ${(o.thrust / 1000).toFixed(1)} kN · Lift ${(o.lift / 1000).toFixed(1)} kN · Drag ${(o.drag / 1000).toFixed(1)} kN`,
      model.jet ? `Throttle ${(controls.throttle * 100).toFixed(0)}%`
        : `Power ${f(o.power, u.power)} (${RATING_NAMES[o.rating] ?? 'engine stopped'}) · ${o.rpm} rpm · throttle ${(controls.throttle * 100).toFixed(0)}%`,
      engineLine(model, state, controls, u, f, levers),
      `Selected: ${POWER_NAMES[controls.powerLevel]}${left !== null ? ` · ${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')} left` : ''}`,
      `Trim ${trimText(model, controls)} · Flaps ${Math.round(state.flaps * model.flaps.maxAngle / UNIT.DEG)}° · Gear ${state.gearPos >= 1 ? 'down' : state.gearPos <= 0 ? 'up' : `moving ${(state.gearPos * 100).toFixed(0)}%`}${model.compressibility.hasDiveFlaps ? ` · Dive flaps ${controls.diveFlaps ? 'OUT' : 'in'}` : ''} · Cooling ${controls.coolingFlaps ? 'open' : 'closed'}`,
      `Mass ${state.mass.toFixed(0)} kg`,
    ].filter((line) => line !== null);
    if (model.slats && state.slats > 0.5) lines.push('Slats out');
    if (o.stalled > 0.3) lines.push('<span class="warn">STALL</span>');
    const p = state.pilot;
    if (p?.out === 'gloc') lines.push('<span class="warn">PILOT UNCONSCIOUS (G-LOC): controls not answering</span>');
    else if (p?.out === 'redout') lines.push('<span class="warn">PILOT INCAPACITATED (beyond −3 g): controls not answering</span>');
    else if (p?.grey > 0.05) lines.push(`<span class="warn">PILOT GREYING OUT ${(p.grey * 100).toFixed(0)}%</span>`);
    else if (p?.red > 0.05) lines.push(`<span class="warn">PILOT REDDING OUT ${(p.red * 100).toFixed(0)}%</span>`);
    const fd = state.flapDamage;
    if (fd?.torn) lines.push(`<span class="warn">FLAP TORN AWAY (${fd.torn}): the aircraft rolls ${fd.torn}; hold it with aileron</span>`);
    else if (fd?.jammed) lines.push('<span class="warn">FLAPS JAMMED: overspeed damage</span>');
    if (fd?.over > 0) lines.push(`<span class="warn">FLAP SPEED LIMIT: ${Math.round(fd.over * 100)}% over</span>`);
    if (s.overstressed) lines.push('<span class="warn">AIRFRAME OVERSTRESSED</span>');
    if (s.broken) lines.push('<span class="warn">STRUCTURAL FAILURE: wings have failed</span>');
    const dmg = damageLine(state);
    if (dmg) lines.push(`<span class="warn">DAMAGE: ${dmg}</span>`);
    if (state.crashed) lines.push(`<span class="warn">CRASHED: ${state.crashReason ?? 'ground contact'}. Press R to restart</span>`);
    else if (state.onGround) {
      const brakes = controls.brake ? 'ON' : controls.brakeLeft && controls.brakeRight ? 'ON (both)' : controls.brakeLeft ? 'LEFT' : controls.brakeRight ? 'RIGHT' : 'off';
      lines.push(`On the ground · brakes ${brakes}`);
    }
    element.innerHTML = lines.join('<br>');
  }
  return { update, toggle: () => show(!visible) };
}

/** Battle damage in a few words (Phase 5 part C), or null when undamaged. */
export function damageLine(state) {
  const d = state.damage;
  if (!d) return null;
  const parts = [];
  const twin = state.engines.length > 1;
  state.engines.forEach((e, i) => {
    const name = twin ? `${i ? 'right' : 'left'} engine` : 'engine';
    const ed = d.engines[i];
    if (e.seized) parts.push(`${name} dead`);
    else {
      if ((e.health ?? 1) < 1) parts.push(`${name} ${Math.round((e.health ?? 1) * 100)}%`);
      if (ed.coolant !== null && ed.coolant < 1) parts.push(`coolant ${Math.round(ed.coolant * 100)}%`);
      if (ed.oil < 1) parts.push(`oil ${Math.round(ed.oil * 100)}%`);
      if (ed.hot > 0) parts.push(`${name} overheating`);
    }
  });
  if (d.fuelLeak > 0) parts.push('fuel leaking');
  if (d.fire) parts.push('FIRE');
  const c = d.controls;
  for (const [k, v] of Object.entries(c)) if (v < 0.95) parts.push(`${k} ${Math.round(v * 100)}%`);
  if (d.structure > 0.02) parts.push(`airframe ${Math.round((1 - Math.min(1, d.structure)) * 100)}%`);
  if (d.wounded > 0) parts.push('pilot wounded');
  return parts.length ? parts.join(' · ') : null;
}
