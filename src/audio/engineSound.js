// Engine and wind sound (D61): a piston engine's note at its firing frequency (rising with rpm),
// with a lower exhaust beat and a roar of filtered noise, louder with power; the jet a roar and a
// compressor whine rising with rpm; wind noise rising with airspeed. Quieter in the cockpit.

import { unwrap } from '../aircraft/common.js';
import { ENGINE_SOUND, firingFrequency } from './soundData.js';

/** Display choices. */
const LOOK = {
  pistonGain: 0.16, roarGain: 0.12, jetGain: 0.22, whine: 0.1, windGain: 0.18,
  cockpit: 0.55, // the engine heard through the airframe
  whinePerRpm: 1 / 6, // Hz per rpm for the jet's whine (display)
  windSpeed: 180, // m/s at which the wind reaches full loudness
  smooth: 0.08, // s for loudness and pitch to follow
};

/** The engine's climb-and-combat power (W), the top of its power table, for loudness. */
function maxPower(model) {
  const table = model.engine?.ratings?.combat?.power;
  return Array.isArray(table) ? Math.max(...table.map((p) => p[1])) : 1.5e6;
}

export function createEngineSound(audio) {
  let voices = null;
  let aircraftId = null;
  const stop = () => {
    for (const v of voices ?? []) for (const n of v.nodes) { try { n.stop?.(); } catch { /* already stopped */ } n.disconnect(); }
    voices = null;
  };
  const build = (id, count) => {
    stop();
    aircraftId = id;
    const { ctx, out } = audio;
    const data = unwrap(ENGINE_SOUND[id] ?? ENGINE_SOUND.p47d30);
    voices = [];
    for (let k = 0; k < count; k += 1) {
      const gain = ctx.createGain();
      gain.gain.value = 0;
      gain.connect(out);
      const nodes = [];
      const v = { data, gain, nodes };
      if (data.kind === 'jet') {
        const roar = audio.noiseSource();
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass'; lp.frequency.value = 900;
        roar.connect(lp).connect(gain);
        const whine = ctx.createOscillator();
        whine.type = 'sine';
        v.whineGain = ctx.createGain();
        whine.connect(v.whineGain).connect(gain);
        v.whine = whine;
        nodes.push(roar, whine);
      } else {
        const note = ctx.createOscillator();
        note.type = data.kind === 'radial' ? 'square' : 'sawtooth';
        const beat = ctx.createOscillator();
        beat.type = 'square';
        const tone = ctx.createBiquadFilter();
        tone.type = 'lowpass'; tone.frequency.value = data.kind === 'sabre' ? 1400 : 900;
        const noteGain = ctx.createGain(); noteGain.gain.value = 0.6;
        const beatGain = ctx.createGain(); beatGain.gain.value = 0.4;
        note.connect(noteGain).connect(tone);
        beat.connect(beatGain).connect(tone);
        tone.connect(gain);
        const roar = audio.noiseSource();
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass'; bp.frequency.value = 300; bp.Q.value = 0.7;
        v.roarGain = ctx.createGain();
        roar.connect(bp).connect(v.roarGain).connect(gain);
        v.note = note; v.beat = beat;
        nodes.push(note, beat, roar);
      }
      for (const n of nodes) n.start();
      voices.push(v);
    }
    // Wind over the airframe.
    const wind = audio.noiseSource();
    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass'; hp.frequency.value = 1200; hp.Q.value = 0.4;
    const windGain = ctx.createGain(); windGain.gain.value = 0;
    wind.connect(hp).connect(windGain).connect(out);
    wind.start();
    voices.push({ wind: true, gain: windGain, nodes: [wind] });
  };
  return {
    /** Each frame: id of the aircraft, its engine readouts (state.out.engines), true airspeed, the view. */
    update(id, engines, model, speed, view) {
      if (!audio.ready) return;
      const list = engines ?? [];
      if (!voices || id !== aircraftId || voices.length !== list.length + 1) build(id, Math.max(1, list.length));
      const t = audio.now;
      const inCockpit = view === 'cockpit' ? LOOK.cockpit : 1;
      voices.forEach((v, k) => {
        if (v.wind) {
          const w = Math.min(1, (speed / LOOK.windSpeed) ** 2);
          v.gain.gain.setTargetAtTime(w * LOOK.windGain, t, LOOK.smooth);
          return;
        }
        const e = list[k] ?? {};
        const running = e.running !== false && (e.rpm ?? 0) > 0;
        if (v.data.kind === 'jet') {
          const rpm = e.rpm ?? 0;
          const share = Math.min(1, rpm / (model.engine?.maxRpm ?? 8700));
          v.gain.gain.setTargetAtTime(running ? LOOK.jetGain * (0.3 + 0.7 * share) * inCockpit : 0, t, LOOK.smooth);
          v.whine.frequency.setTargetAtTime(Math.max(50, rpm * LOOK.whinePerRpm), t, LOOK.smooth);
          v.whineGain.gain.setTargetAtTime(LOOK.whine * share, t, LOOK.smooth);
          return;
        }
        const rpm = e.rpm ?? 0;
        const f = firingFrequency(rpm, v.data.cylinders);
        v.note.frequency.setTargetAtTime(Math.max(20, f), t, LOOK.smooth);
        v.beat.frequency.setTargetAtTime(Math.max(10, f / v.data.cylinders * 2), t, LOOK.smooth); // once a turn per bank
        const power = Math.min(1, (e.power ?? 0) / maxPower(model));
        v.roarGain.gain.setTargetAtTime(LOOK.roarGain * (0.3 + power), t, LOOK.smooth);
        v.gain.gain.setTargetAtTime(running ? LOOK.pistonGain * (0.45 + 0.55 * power) * inCockpit : 0, t, LOOK.smooth);
      });
    },
    stop,
  };
}
