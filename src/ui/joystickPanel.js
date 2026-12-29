// F2 joystick screen: shows whether the stick is seen, its live axes and buttons, and lets the
// player flip an axis, re-learn an axis, the hat or a button, or go back to the defaults.
// Written for this game; the joystick logic it drives is adapted from Dawn Patrol (D33).

import { BUTTON_LABELS } from '../input/joystickMapping.js';

const AXES = [['roll', 'Roll (stick left-right)'], ['pitch', 'Pitch (stick forward-back)'], ['yaw', 'Rudder (twist)'], ['throttle', 'Throttle (slider)']];

export function createJoystickPanel(element, joystick) {
  let visible = false;
  element.style.display = 'none';

  element.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const { act, name } = b.dataset;
    if (act === 'learn') joystick.startLearn(name);
    if (act === 'invert') joystick.toggleInvert(name);
    if (act === 'clear') joystick.clearButton(name);
    if (act === 'reset') joystick.reset();
    if (act === 'close') toggle();
    b.blur();
  });

  function toggle() {
    visible = !visible;
    element.style.display = visible ? 'block' : 'none';
    if (!visible) joystick.cancelLearn();
  }

  let signature = '';

  // Rebuild the table only when something changes (a rebuild every frame would swallow clicks);
  // otherwise just move the live bars and highlight held buttons.
  function render() {
    if (!visible) return;
    const pad = joystick.pad;
    const m = joystick.mapping;
    const sig = JSON.stringify([m, pad?.id ?? null, joystick.learning, joystick.message]);
    if (sig !== signature) {
      signature = sig;
      build(pad, m);
    }
    for (const [name] of AXES) {
      const marker = element.querySelector(`[data-bar="${name}"]`);
      if (marker) marker.style.left = `${(((pad?.axes?.[m.axes[name].index] ?? 0) + 1) / 2) * 100}%`;
    }
    for (const [action, i] of Object.entries(m.buttons)) {
      const row = element.querySelector(`[data-button="${action}"]`);
      if (row) row.classList.toggle('down', Boolean(i !== null && pad?.buttons?.[i]?.pressed));
    }
    const hat = joystick.hat();
    const hatCell = element.querySelector('[data-hat]');
    if (hatCell) hatCell.textContent = `x ${hat.x}, y ${hat.y}`;
  }

  function build(pad, m) {
    const rows = AXES.map(([name, label]) => {
      const a = m.axes[name];
      return `<tr><td>${label}</td><td>axis ${a.index}${a.invert ? ' (flipped)' : ''}</td><td><span class="jbar"><span data-bar="${name}"></span></span></td>
        <td><button data-act="invert" data-name="${name}">Flip</button> <button data-act="learn" data-name="${name}">Learn</button></td></tr>`;
    }).join('');
    const buttons = Object.entries(m.buttons).map(([action, i]) => `<tr data-button="${action}"><td>${BUTTON_LABELS[action]}</td><td>${i === null ? '—' : `button ${i + 1}`}</td><td></td>
        <td><button data-act="learn" data-name="button:${action}">Learn</button> <button data-act="clear" data-name="${action}">Clear</button></td></tr>`).join('');
    element.innerHTML = `
      <div class="jhead"><b>Joystick (F2)</b> <button data-act="close">Close</button></div>
      <p>${pad ? `Found: ${pad.id}` : `No joystick seen. ${joystick.describe()} Press the trigger once with this window active.`}</p>
      ${joystick.learning ? `<p class="warn">${joystick.learning}</p>` : ''}
      ${joystick.message ? `<p>${joystick.message}</p>` : ''}
      <table>${rows}
        <tr><td>Hat (look around)</td><td>${m.hat.type}</td><td data-hat></td><td><button data-act="learn" data-name="hat">Learn</button></td></tr>
        ${buttons}</table>
      <p><button data-act="reset">Back to defaults</button></p>`;
  }
  return { toggle, render, get visible() { return visible; } };
}
