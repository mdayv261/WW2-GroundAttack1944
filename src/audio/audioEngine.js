// The sound system (D61): one browser AudioContext, a master volume and mute, and the shared pieces
// the sounds are built from (a noise buffer, short bursts, tones). Sounds are made in code; nothing is
// recorded. Browsers allow sound only after a click or key press, so start() is called from the
// Start button.

export function createAudioEngine() {
  let ctx = null;
  let master = null;
  let noise = null;
  let volume = 0.6;
  let muted = false;
  const apply = () => { if (master) master.gain.value = muted ? 0 : volume; };
  return {
    /** Create or resume the sound (after a user gesture). */
    start() {
      if (!ctx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return;
        ctx = new Ctx();
        master = ctx.createGain();
        master.connect(ctx.destination);
        noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
        const d = noise.getChannelData(0);
        for (let k = 0; k < d.length; k += 1) d[k] = Math.random() * 2 - 1;
        apply();
      }
      if (ctx.state === 'suspended') ctx.resume();
    },
    get ready() { return Boolean(ctx); },
    get ctx() { return ctx; },
    get out() { return master; },
    get now() { return ctx?.currentTime ?? 0; },
    get muted() { return muted; },
    setVolume(v) { volume = v; apply(); },
    toggleMute() { muted = !muted; apply(); return !muted; },
    /** A looping noise source (for engines, wind, jets). */
    noiseSource() {
      const s = ctx.createBufferSource();
      s.buffer = noise;
      s.loop = true;
      return s;
    },
    /**
     * A short noise burst through a band filter: a shot, a clang, a boom.
     * { when (s from now), freq (Hz), q, decay (s), gain, type ('bandpass' | 'lowpass') }
     */
    burst({ when = 0, freq = 1000, q = 1, decay = 0.1, gain = 0.5, type = 'bandpass' }) {
      if (!ctx) return;
      const t = ctx.currentTime + when;
      const src = this.noiseSource();
      const f = ctx.createBiquadFilter();
      f.type = type;
      f.frequency.value = freq;
      f.Q.value = q;
      const g = ctx.createGain();
      g.gain.setValueAtTime(gain, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + decay);
      src.connect(f).connect(g).connect(master);
      src.start(t, Math.random() * 1.5);
      src.stop(t + decay + 0.05);
    },
    /** A tone that slides from f0 to f1 Hz over `duration` s: thumps, whooshes' undertone, whistles. */
    tone({ when = 0, f0 = 100, f1 = 50, duration = 0.2, gain = 0.4, type = 'sine' }) {
      if (!ctx) return null;
      const t = ctx.currentTime + when;
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.setValueAtTime(f0, t);
      o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + duration);
      const g = ctx.createGain();
      g.gain.setValueAtTime(gain, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + duration);
      o.connect(g).connect(master);
      o.start(t);
      o.stop(t + duration + 0.05);
      return o;
    },
  };
}
