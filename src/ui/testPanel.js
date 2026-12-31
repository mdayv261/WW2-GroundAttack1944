// Test panel: choose an aircraft, its loadout and bomb fuze, an air start or a runway start, and the
// airfield (the 1944 airfields, src/world/airfields1944.js): the aircraft's own side's fields are
// listed first. An air start is over the airfield at the chosen height and speed. Phase 7 replaces it
// with the real menus.

import { KEY_HELP } from '../input/keyboard.js';
import { UNIT } from '../core/units.js';
import { AIRFIELDS } from '../world/airfieldFlats.js';
import { loadoutsFor } from '../weapons/armament.js';
import { ARMAMENT } from '../aircraft/armament.js';
import { FUZES } from '../weapons/weaponData.js';
import { unwrap } from '../aircraft/common.js';

export function createTestPanel(element, aircraft, onStart, onVolume = null) {
  const options = Object.entries(aircraft).map(([id, a]) => `<option value="${id}">${a.name}</option>`).join('');
  element.innerHTML = `
    <div class="row"><label>Aircraft <select id="tp-aircraft">${options}</select></label></div>
    <div class="row"><label>Loadout <select id="tp-loadout"></select></label></div>
    <div class="row tp-fuze"><label>Bomb fuze <select id="tp-fuze"></select></label></div>
    <div class="row"><label><input id="tp-targets" type="checkbox"> Target range (targets around the airfield)</label></div>
    <div class="row"><label>Opponents <select id="tp-opp"><option value="0">none</option><option>1</option><option>2</option><option>4</option></select></label>
      <select id="tp-opp-type"></select> <select id="tp-opp-skill"><option>Novice</option><option selected>Regular</option><option>Ace</option></select>
      <select id="tp-opp-role"><option value="auto">usual role</option><option value="fighter">fighters (dogfight)</option><option value="interceptor">interceptors</option><option value="attacker">fighter-bombers</option></select></div>
    <div class="row"><label>Watch <select id="tp-watch"><option value="">off: I fly</option><option>Novice</option><option>Regular</option><option>Ace</option></select> (an AI pilot flies my aircraft)</label></div>
    <div class="row"><label><input id="tp-flak" type="checkbox" checked> Flak</label>
      <label>accuracy <select id="tp-flak-skill"><option value="AI" selected>as the AI</option><option>Novice</option><option>Regular</option><option>Ace</option></select></label></div>
    <div class="row"><label>Start <select id="tp-start-type">
      <option value="air">Air start</option><option value="runway">Runway</option>
    </select></label></div>
    <div class="row"><label>Airfield <select id="tp-airfield"></select></label></div>
    <div class="row tp-air"><label>Height (m) <input id="tp-height" type="number" value="3000" min="200" max="11000" step="100"></label></div>
    <div class="row tp-air"><label>Speed (km/h, true) <input id="tp-speed" type="number" value="450" min="200" max="750" step="10"></label></div>
    <div class="row"><label>Sound volume <input id="tp-volume" type="range" min="0" max="1" step="0.05" value="0.6"></label></div>
    <div class="row"><button id="tp-start">Start</button></div>
    <details><summary>Keys</summary><table>${KEY_HELP.map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`).join('')}</table></details>
    <div class="credit">Map data © OpenStreetMap contributors (ODbL). Elevation produced using Copernicus WorldDEM-90 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.</div>`;
  const get = (id) => element.querySelector(id);

  // Airfields: the chosen aircraft's side first, then the other side's.
  const fillAirfields = () => {
    const side = aircraft[get('#tp-aircraft').value].side;
    const group = (s) => `<optgroup label="${s === 'German' ? 'Luftwaffe airfields' : 'Allied landing grounds'}">${
      AIRFIELDS.filter((g) => g.side === s).map((g) => `<option value="${g.id}">${g.name}</option>`).join('')}</optgroup>`;
    get('#tp-airfield').innerHTML = side === 'German' ? group('German') + group('Allied') : group('Allied') + group('German');
  };
  // Opponents: aircraft of the other side.
  const fillOpponents = () => {
    const side = aircraft[get('#tp-aircraft').value].side;
    get('#tp-opp-type').innerHTML = Object.entries(aircraft).filter(([, a]) => a.side !== side).map(([k, a]) => `<option value="${k}">${a.name}</option>`).join('');
  };
  // Loadouts of the chosen aircraft, and the bomb fuze settings of its nation.
  const fillLoadouts = () => {
    const id = get('#tp-aircraft').value;
    get('#tp-loadout').innerHTML = loadoutsFor(id).map((l) => `<option value="${l.id}">${l.label}</option>`).join('');
    const nation = ARMAMENT[id]?.nation ?? 'US';
    const f = unwrap(FUZES[nation]);
    const names = { instant: 'instantaneous', short: 'short delay', long: 'long delay (low level)' };
    get('#tp-fuze').innerHTML = Object.entries(f).map(([k, s]) => `<option value="${k}"${k === 'long' ? ' selected' : ''}>${names[k]}: ${s} s</option>`).join('');
  };
  const showAir = () => {
    for (const row of element.querySelectorAll('.tp-air')) row.style.display = get('#tp-start-type').value === 'air' ? '' : 'none';
  };
  get('#tp-aircraft').addEventListener('change', () => { fillAirfields(); fillLoadouts(); fillOpponents(); });
  get('#tp-start-type').addEventListener('change', showAir);
  const start = () => {
    const base = { id: get('#tp-aircraft').value, airfield: get('#tp-airfield').value, loadout: get('#tp-loadout').value, fuze: get('#tp-fuze').value, targets: get('#tp-targets').checked, flak: get('#tp-flak').checked, flakSkill: get('#tp-flak-skill').value,
      opponents: Number(get('#tp-opp').value), opponentType: get('#tp-opp-type').value, opponentSkill: get('#tp-opp-skill').value,
      opponentRole: get('#tp-opp-role').value, watch: get('#tp-watch').value };
    if (get('#tp-start-type').value === 'air') {
      onStart({ ...base, altitude: Number(get('#tp-height').value), speed: Number(get('#tp-speed').value) * UNIT.KMH });
    } else onStart({ ...base, onGround: true });
    get('#tp-start').blur(); // keep the keys for flying, not the button
  };
  get('#tp-start').addEventListener('click', start);
  get('#tp-volume').addEventListener('input', (e) => onVolume?.(Number(e.target.value)));
  fillAirfields();
  fillLoadouts();
  fillOpponents();
  showAir();
  return { start };
}
