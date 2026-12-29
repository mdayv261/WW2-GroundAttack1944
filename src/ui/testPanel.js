// Test panel: choose an aircraft and where to start (air start at a height and speed, or on the
// runway or the grass strip), and see the keys. Phase 7 replaces it with the real menus.

import { KEY_HELP } from '../input/keyboard.js';
import { UNIT } from '../core/units.js';
import { AIRFIELD } from '../world/airfield.js';

export function createTestPanel(element, aircraft, onStart) {
  const options = Object.entries(aircraft).map(([id, a]) => `<option value="${id}">${a.name}</option>`).join('');
  element.innerHTML = `
    <div class="row"><label>Aircraft <select id="tp-aircraft">${options}</select></label></div>
    <div class="row"><label>Start <select id="tp-start-type">
      <option value="air">Air start</option><option value="paved">Runway (paved)</option><option value="grass">Grass strip</option>
    </select></label></div>
    <div class="row tp-air"><label>Height (m) <input id="tp-height" type="number" value="3000" min="200" max="11000" step="100"></label></div>
    <div class="row tp-air"><label>Speed (km/h, true) <input id="tp-speed" type="number" value="450" min="200" max="750" step="10"></label></div>
    <div class="row"><button id="tp-start">Start</button></div>
    <details><summary>Keys</summary><table>${KEY_HELP.map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`).join('')}</table></details>`;
  const get = (id) => element.querySelector(id);
  const showAir = () => {
    for (const row of element.querySelectorAll('.tp-air')) row.style.display = get('#tp-start-type').value === 'air' ? '' : 'none';
  };
  get('#tp-start-type').addEventListener('change', showAir);
  const start = () => {
    const type = get('#tp-start-type').value;
    const base = { id: get('#tp-aircraft').value };
    if (type === 'air') {
      onStart({ ...base, altitude: Number(get('#tp-height').value), speed: Number(get('#tp-speed').value) * UNIT.KMH });
    } else {
      onStart({ ...base, onGround: true, surface: type, x: type === 'grass' ? AIRFIELD.grass.offset : 0, z: 0, heading: 0 });
    }
    get('#tp-start').blur(); // keep the keys for flying, not the button
  };
  get('#tp-start').addEventListener('click', start);
  showAir();
  return { start };
}
