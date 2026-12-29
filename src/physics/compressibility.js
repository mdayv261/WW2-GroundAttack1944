// Compressibility: above the critical Mach number, shock waves form on the wing. Drag rises
// steeply, the centre of lift moves aft so the nose tucks down, and the elevator loses its bite.
// The P-47D-30's dive-recovery flaps restore the lift distribution and cancel most of the tuck.

/** Effects at Mach number `mach`: extra drag coefficient, pitching moment coefficient, elevator factor. */
export function compressibility(model, mach, diveFlapsOut) {
  const c = model.compressibility;
  const x = Math.max(0, mach - c.mcrit);
  let cd = c.dragRise * x ** 4 + c.dragRiseSteep * x * x;
  let cm = -c.tuck * x;
  const elevatorFactor = Math.max(0.3, 1 - c.elevatorLoss * x);
  if (diveFlapsOut && c.hasDiveFlaps) {
    cm *= 1 - c.diveFlapRelief;
    cd += c.diveFlapDrag;
  }
  return { cd, cm, elevatorFactor, excess: x };
}
