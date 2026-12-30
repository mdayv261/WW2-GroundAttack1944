// Airframe and pilot g limits (DECISIONS D15).
//   - Airframe: past the design (limit) load the aircraft is overstressed; past the break-up
//     load the wings fail.
//   - Pilot (no g-suit; product owner's figures, D44 amending D15): grey from +4.1 g, blackout at
//     +4.7 g, loss of consciousness (G-LOC) at +5.4 g; red from -2 g, redout at -3 g and
//     incapacitation beyond it. How fast these build and clear is in pilot.js.

export const PILOT_LIMITS = Object.freeze({
  greyStart: 4.1, blackout: 4.7, gLoc: 5.4, // positive g
  redStart: -2, redout: -3, incapacitated: -3, // negative g
});

export function checkStructure(model, state, nz) {
  const s = state.structure;
  const lim = model.structure;
  s.maxG = Math.max(s.maxG, nz);
  s.minG = Math.min(s.minG, nz);
  const over = nz > lim.designPositive || nz < lim.designNegative;
  if (over && !s.overstressed) s.overstressCount += 1;
  s.overstressed = over;
  if (nz > lim.breakPositive || nz < lim.breakNegative) s.broken = true;
  s.pilot = nz > PILOT_LIMITS.gLoc ? 'gloc' : nz > PILOT_LIMITS.blackout ? 'blackout'
    : nz < PILOT_LIMITS.incapacitated ? 'incapacitated' : nz <= PILOT_LIMITS.redout ? 'redout' : 'normal';
}
