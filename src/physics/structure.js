// Airframe and pilot g limits (DECISIONS D15).
//   - Airframe: past the design (limit) load the aircraft is overstressed; past the break-up
//     load the wings fail.
//   - Pilot (no g-suit): +6 g blackout and -2 g redout. Phase 1 only reports these; the vision
//     effects and how fast they build come in Phase 2.

export const PILOT_LIMITS = Object.freeze({ blackout: 6, redout: -2 }); // product owner's figures (D15)

export function checkStructure(model, state, nz) {
  const s = state.structure;
  const lim = model.structure;
  s.maxG = Math.max(s.maxG, nz);
  s.minG = Math.min(s.minG, nz);
  const over = nz > lim.designPositive || nz < lim.designNegative;
  if (over && !s.overstressed) s.overstressCount += 1;
  s.overstressed = over;
  if (nz > lim.breakPositive || nz < lim.breakNegative) s.broken = true;
  s.pilot = nz > PILOT_LIMITS.blackout ? 'blackout' : nz < PILOT_LIMITS.redout ? 'redout' : 'normal';
}
