// Unit conversion factors: multiply a value in the named unit to get SI.
// Example: 300 * UNIT.MPH gives metres per second. Divide to convert back for display.
// These are exact definitions or standard constants, not aircraft data.

export const UNIT = Object.freeze({
  // length
  FT: 0.3048,
  IN: 0.0254,
  KM: 1000,
  // speed
  MPH: 0.44704,
  KMH: 1 / 3.6,
  KT: 1852 / 3600,
  FPM: 0.3048 / 60, // feet per minute
  // mass and force
  LB: 0.45359237, // pound mass to kg
  LBF: 4.4482216, // pound force to newtons
  KP: 9.80665, // kilopond (kgf) to newtons
  // power
  HP: 745.69987, // mechanical horsepower to watts
  PS: 735.49875, // metric horsepower (Pferdestärke) to watts
  // pressure
  ATA: 98066.5, // technical atmosphere, absolute
  INHG: 3386.389, // inch of mercury
  PSI: 6894.757, // pound per square inch (RAF boost is gauge, above 1 standard atmosphere)
  // area and volume
  SQFT: 0.09290304,
  LITRE: 0.001,
  IMPGAL: 0.00454609,
  USGAL: 0.003785411784,
  // time and angle
  MIN: 60,
  HOUR: 3600,
  DEG: Math.PI / 180,
  RPM: (2 * Math.PI) / 60, // revolutions per minute to radians per second
});

/** Standard gravity, m/s². */
export const G0 = 9.80665;
