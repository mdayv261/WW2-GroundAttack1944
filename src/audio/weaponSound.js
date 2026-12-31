// Weapon sound (D61): each shot a sharp crack by calibre (and a low thump for the heavier guns),
// at the guns' real rates but no more than the ear can separate; the rocket's whoosh; the bomb's
// release clunk and, in the weapon view or near the camera, its whistle as it falls; bursts as a
// deep boom that arrives late and fainter with distance; a clang when a round strikes a target.

import { GUN_SOUND, atDistance, shotsToPlay } from './soundData.js';

/** Display choices. */
const LOOK = {
  cockpit: 0.7, // own guns heard from the cockpit
  whistle: { from: 1400, to: 450, gain: 0.12, near: 400 }, // Hz over the fall; heard within `near` m of the camera
  boomPerKgCubeRoot: 0.18, // loudness per (kg of filling)^(1/3)
};

export function createWeaponSound(audio) {
  let whistle = null; // { osc, gain, id }
  const stopWhistle = () => {
    if (!whistle) return;
    whistle.gain.gain.setTargetAtTime(0, audio.now, 0.05);
    whistle.osc.stop(audio.now + 0.3);
    whistle = null;
  };
  return {
    /** Shots fired this frame by gun type ({ type: count }), spread over the frame. */
    guns(counts, dt, view) {
      if (!audio.ready) return;
      const k = view === 'cockpit' ? LOOK.cockpit : 1;
      for (const [type, count] of Object.entries(counts)) {
        const s = GUN_SOUND[type];
        if (!s || !count) continue;
        const n = shotsToPlay(count, dt);
        for (let i = 0; i < n; i += 1) {
          const when = (i / n) * dt;
          audio.burst({ when, freq: s.freq * (0.9 + 0.2 * Math.random()), q: 0.9, decay: s.decay, gain: s.gain * k });
          if (s.thump) audio.tone({ when, f0: s.thump * 1.6, f1: s.thump, duration: s.decay * 1.5, gain: s.gain * 0.6 * k });
        }
      }
    },
    /** Flak guns firing this frame (heard as distant thumps), at most a few a frame. */
    flak(count) {
      if (!audio.ready || !count) return;
      for (let i = 0; i < Math.min(count, 3); i += 1) audio.tone({ when: Math.random() * 0.05, f0: 90, f1: 45, duration: 0.25, gain: 0.25 });
    },
    rocket() {
      if (!audio.ready) return;
      audio.burst({ freq: 700, q: 0.5, decay: 1.1, gain: 0.5, type: 'lowpass' });
      audio.tone({ f0: 180, f1: 60, duration: 0.8, gain: 0.25 });
    },
    bombRelease() {
      if (!audio.ready) return;
      audio.tone({ f0: 160, f1: 90, duration: 0.12, gain: 0.35, type: 'square' });
    },
    /** Bursts and target hits of this frame, heard from the camera position. */
    events(events, cam) {
      if (!audio.ready) return;
      for (const e of events) {
        const d = Math.hypot(e.pos.x - cam.x, e.pos.y - cam.y, e.pos.z - cam.z);
        if (e.type === 'explosion') {
          const { delay, gain } = atDistance(d, 120);
          const size = Math.cbrt(Math.max(1, e.filling)) * LOOK.boomPerKgCubeRoot;
          audio.burst({ when: delay, freq: 160, q: 0.6, decay: 1.2 + size, gain: Math.min(1, size * gain * 2), type: 'lowpass' });
          audio.tone({ when: delay, f0: 70, f1: 30, duration: 1.0 + size, gain: Math.min(0.9, size * gain * 2) });
        } else if (e.type === 'airburst') {
          const { delay, gain } = atDistance(d, 150);
          if (gain > 0.05) audio.burst({ when: delay, freq: 400, q: 0.8, decay: 0.3, gain: 0.5 * gain, type: 'lowpass' });
        } else if (e.type === 'aircraftHit') {
          audio.burst({ freq: 2200, q: 3, decay: 0.15, gain: 0.9 }); // a shell striking your own aircraft
          audio.tone({ f0: 300, f1: 120, duration: 0.2, gain: 0.5, type: 'square' });
        } else if (e.type === 'hit' && e.kind === 'bullet') {
          const { delay, gain } = atDistance(d, 60);
          if (gain > 0.05) audio.burst({ when: delay, freq: 3200, q: 6, decay: 0.08, gain: 0.3 * gain });
        }
      }
    },
    /** Each frame: the falling bomb the camera follows or is near (with its id and age), or null. */
    bomb(p, nearCamera) {
      if (!audio.ready) return;
      if (!p || p.done || p.kind !== 'bomb' || !nearCamera) { stopWhistle(); return; }
      const { ctx, out } = audio;
      if (!whistle || whistle.id !== p.id) {
        stopWhistle();
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        const gain = ctx.createGain();
        gain.gain.value = 0;
        osc.connect(gain).connect(out);
        osc.start();
        whistle = { osc, gain, id: p.id };
      }
      const W = LOOK.whistle;
      const fall = Math.min(1, p.age / 12);
      whistle.osc.frequency.setTargetAtTime(W.from + (W.to - W.from) * fall, audio.now, 0.1);
      whistle.gain.gain.setTargetAtTime(W.gain * Math.min(1, p.age / 1.5), audio.now, 0.1);
    },
    stopWhistle,
  };
}

