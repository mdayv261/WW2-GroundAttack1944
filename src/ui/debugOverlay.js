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

export function createDebugOverlay(element) {
  let visible = true;
  const show = (v) => { visible = v; element.style.display = v ? 'block' : 'none'; };
  show(true);

  function update(model, state, controls) {
    if (!visible || !state.out.air) return;
    const u = unitsFor(model);
    const o = state.out;
    const f = (x, [k, unit], digits = 0) => `${(x / k).toFixed(digits)} ${unit}`;
    const ias = equivalentAirspeed(o.speed, state.pos.y);
    const left = timeLeft(state.engine);
    const s = state.structure;
    const lines = [
      `<b>${model.name}</b>`,
      `IAS ${f(ias, u.speed)} · TAS ${f(o.speed, u.speed)} · Mach ${o.mach.toFixed(2)}`,
      `Height ${f(state.pos.y, u.height)} · Climb ${f(state.vel.y, u.climb, u.climb[1] === 'm/s' ? 1 : 0)}`,
      `AoA ${(o.alpha * DEG).toFixed(1)}° · Sideslip ${(o.beta * DEG).toFixed(1)}° · g ${(o.nz ?? 1).toFixed(2)}`,
      `Thrust ${(o.thrust / 1000).toFixed(1)} kN · Lift ${(o.lift / 1000).toFixed(1)} kN · Drag ${(o.drag / 1000).toFixed(1)} kN`,
      `Power ${f(o.power, u.power)} (${RATING_NAMES[o.rating]}) · ${o.rpm} rpm · throttle ${(controls.throttle * 100).toFixed(0)}%`,
      `Selected: ${POWER_NAMES[controls.powerLevel]}${left !== null ? ` · ${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')} left` : ''}`,
      `Trim ${(controls.pitchTrim * 100).toFixed(0)}% · Flaps ${(state.flaps * 100).toFixed(0)}% · Gear ${state.gearPos >= 1 ? 'down' : state.gearPos <= 0 ? 'up' : `moving ${(state.gearPos * 100).toFixed(0)}%`}${model.compressibility.hasDiveFlaps ? ` · Dive flaps ${controls.diveFlaps ? 'OUT' : 'in'}` : ''} · Cooling ${controls.coolingFlaps ? 'open' : 'closed'}`,
      `Mass ${state.mass.toFixed(0)} kg`,
    ];
    if (o.stalled > 0.3) lines.push('<span class="warn">STALL</span>');
    if (s.pilot === 'blackout') lines.push('<span class="warn">PILOT BLACKING OUT (over +6 g)</span>');
    if (s.pilot === 'redout') lines.push('<span class="warn">PILOT REDDING OUT (below −2 g)</span>');
    if (s.overstressed) lines.push('<span class="warn">AIRFRAME OVERSTRESSED</span>');
    if (s.broken) lines.push('<span class="warn">STRUCTURAL FAILURE: wings have failed</span>');
    if (state.crashed) lines.push(`<span class="warn">CRASHED: ${state.crashReason ?? 'ground contact'}. Press R to restart</span>`);
    else if (state.onGround) lines.push(`On the ground · brakes ${controls.brake ? 'ON' : 'off'}`);
    element.innerHTML = lines.join('<br>');
  }
  return { update, toggle: () => show(!visible) };
}
