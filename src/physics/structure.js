// Airframe and pilot g limits (DECISIONS D15).
//   - Airframe: past the design (limit) load the aircraft is overstressed; past the break-up
//     load the wings fail.
//   - Pilot (no g-suit; product owner's figures, D64 amending D44 and D15): grey from +5 g, blackout
//     at +6 g, loss of consciousness (G-LOC) at +6.7 g; red from -2 g, redout at -3 g and
//     incapacitation beyond it. How fast these build and clear is in pilot.js.

export const PILOT_LIMITS = Object.freeze({
  greyStart: 5, blackout: 6, gLoc: 6.7, // positive g (D64)
  redStart: -2, redout: -3, incapacitated: -3, // negative g
});

/** Share of the airframe's strength lost at full blast damage (state.blastDamage = 1; D58, estimate). */
export const BLAST_WEAKENING = 0.5;

export function checkStructure(model, state, nz) {
  const s = state.structure;
  // Battle damage (D62; part B's bomb blast) weakens the airframe.
  const k = 1 - BLAST_WEAKENING * Math.min(1, state.damage?.structure ?? state.blastDamage ?? 0);
  const m = model.structure;
  const lim = k === 1 ? m : { designPositive: m.designPositive * k, designNegative: m.designNegative * k, breakPositive: m.breakPositive * k, breakNegative: m.breakNegative * k };
  s.maxG = Math.max(s.maxG, nz);
  s.minG = Math.min(s.minG, nz);
  const over = nz > lim.designPositive || nz < lim.designNegative;
  if (over && !s.overstressed) s.overstressCount += 1;
  s.overstressed = over;
  if (nz > lim.breakPositive || nz < lim.breakNegative) s.broken = true;
  s.pilot = nz > PILOT_LIMITS.gLoc ? 'gloc' : nz > PILOT_LIMITS.blackout ? 'blackout'
    : nz < PILOT_LIMITS.incapacitated ? 'incapacitated' : nz <= PILOT_LIMITS.redout ? 'redout' : 'normal';
}
