// Constant-speed propeller, by momentum (actuator-disc) theory.
//
// The governor holds the engine speed, so all the shaft power goes into the propeller. Momentum
// theory says how much thrust that power can make: at speed V a propeller giving thrust T must
// accelerate the air through it by an induced velocity v, and the power needed is T (V + v).
// A "profile efficiency" (below 1) covers blade drag and the energy left in the slipstream's swirl.
// At rest this gives the static thrust; at speed, thrust ≈ efficiency × power ÷ speed.
// A propeller at rest or slow is less efficient than in cruise (its blades work at high angles,
// near their own stall), so the profile efficiency rises from a static value to the cruise value
// as the speed builds up (desc.staticEfficiency, desc.fullEfficiencySpeed).

/** Induced velocity (m/s) through a disc of area A making thrust T at speed V in air of density rho. */
export function inducedVelocity(T, V, rho, A) {
  return 0.5 * (-V + Math.sqrt(V * V + (2 * T) / (rho * A)));
}

/** Profile efficiency at forward speed V: from the static value to the cruise value, smoothly. */
export function profileEfficiency(desc, V) {
  if (desc.staticEfficiency === undefined) return desc.profileEfficiency;
  const t = Math.min(1, Math.max(0, V / desc.fullEfficiencySpeed));
  const smooth = t * t * (3 - 2 * t);
  return desc.staticEfficiency + (desc.profileEfficiency - desc.staticEfficiency) * smooth;
}

/**
 * Thrust (N) from shaft power P (W) at forward speed V (m/s).
 * desc: { diameter (m), profileEfficiency }.
 */
export function propellerThrust(desc, P, V, rho) {
  const A = (Math.PI * desc.diameter * desc.diameter) / 4;
  const Puse = Math.max(0, P) * profileEfficiency(desc, V);
  if (Puse === 0) return 0;
  const v = Math.max(0, V);
  // Solve T (v + vi(T)) = Puse by Newton's method from the high-speed estimate.
  const staticThrust = Math.cbrt(Puse * Puse * 2 * rho * A);
  let T = Math.min(staticThrust, v > 1 ? Puse / v : staticThrust);
  for (let i = 0; i < 30; i += 1) {
    const vi = inducedVelocity(T, v, rho, A);
    const f = T * (v + vi) - Puse;
    const root = Math.sqrt(v * v + (2 * T) / (rho * A));
    const dvi = 0.5 / (rho * A * root); // d(vi)/dT
    const df = v + vi + T * dvi;
    const next = T - f / df;
    if (Math.abs(next - T) < 1e-3) return Math.max(0, next);
    T = Math.max(0, next);
  }
  return T;
}

/**
 * Extra velocity of the slipstream far behind the propeller (m/s): twice the induced velocity.
 * The tail sees part of it, which keeps the elevator and rudder working at low speed.
 */
export function slipstreamVelocity(desc, T, V, rho) {
  const A = (Math.PI * desc.diameter * desc.diameter) / 4;
  return 2 * inducedVelocity(Math.max(0, T), Math.max(0, V), rho, A);
}
