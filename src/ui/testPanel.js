// Test panel: choose an aircraft, an air start or a runway start, and the airfield (the 1944
// airfields, src/world/airfields1944.js): the aircraft's own side's fields are listed first. An air
// start is over the airfield at the chosen height and speed. Phase 7 replaces it with the real menus.

import { KEY_HELP } from '../input/keyboard.js';
import { UNIT } from '../core/units.js';
import { AIRFIELDS } from '../world/airfieldFlats.js';

export function createTestPanel(element, aircraft, onStart) {
  const options = Object.entries(aircraft).map(([id, a]) => `<option value="${id}">${a.name}</option>`).join('');
  element.innerHTML = `
    <div class="row"><label>Aircraft <select id="tp-aircraft">${options}</select></label></div>
    <div class="row"><label>Start <select id="tp-start-type">
      <option value="air">Air start</option><option value="runway">Runway</option>
    </select></label></div>
    <div class="row"><label>Airfield <select id="tp-airfield"></select></label></div>
    <div class="row tp-air"><label>Height (m) <input id="tp-height" type="number" value="3000" min="200" max="11000" step="100"></label></div>
    <div class="row tp-air"><label>Speed (km/h, true) <input id="tp-speed" type="number" value="450" min="200" max="750" step="10"></label></div>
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
  const showAir = () => {
    for (const row of element.querySelectorAll('.tp-air')) row.style.display = get('#tp-start-type').value === 'air' ? '' : 'none';
  };
  get('#tp-aircraft').addEventListener('change', fillAirfields);
  get('#tp-start-type').addEventListener('change', showAir);
  const start = () => {
    const base = { id: get('#tp-aircraft').value, airfield: get('#tp-airfield').value };
    if (get('#tp-start-type').value === 'air') {
      onStart({ ...base, altitude: Number(get('#tp-height').value), speed: Number(get('#tp-speed').value) * UNIT.KMH });
    } else onStart({ ...base, onGround: true });
    get('#tp-start').blur(); // keep the keys for flying, not the button
  };
  get('#tp-start').addEventListener('click', start);
  fillAirfields();
  showAir();
  return { start };
}
