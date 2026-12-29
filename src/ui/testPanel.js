// Phase 1 test panel: choose an aircraft and an air-start height and speed, and see the keys.
// Phase 7 replaces it with the real menus.

import { KEY_HELP } from '../input/keyboard.js';
import { UNIT } from '../core/units.js';

export function createTestPanel(element, aircraft, onStart) {
  const options = Object.entries(aircraft).map(([id, a]) => `<option value="${id}">${a.name}</option>`).join('');
  element.innerHTML = `
    <div class="row"><label>Aircraft <select id="tp-aircraft">${options}</select></label></div>
    <div class="row"><label>Height (m) <input id="tp-height" type="number" value="3000" min="200" max="11000" step="100"></label></div>
    <div class="row"><label>Speed (km/h, true) <input id="tp-speed" type="number" value="450" min="200" max="750" step="10"></label></div>
    <div class="row"><button id="tp-start">Air start</button></div>
    <details><summary>Keys</summary><table>${KEY_HELP.map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`).join('')}</table></details>`;
  const get = (id) => element.querySelector(id);
  const start = () => {
    onStart({
      id: get('#tp-aircraft').value,
      altitude: Number(get('#tp-height').value),
      speed: Number(get('#tp-speed').value) * UNIT.KMH,
    });
    get('#tp-start').blur(); // keep the keys for flying, not the button
  };
  get('#tp-start').addEventListener('click', start);
  return { start };
}
