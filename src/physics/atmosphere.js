// International Standard Atmosphere (ICAO 1993), troposphere and lower stratosphere to 20 km.
// Gives temperature, pressure, density and speed of sound at a geometric height. Heights in this
// game stay below 15 km, where the difference between geometric and geopotential height is under
// 0.25%, so the two are treated as the same.

const T0 = 288.15; // K, sea-level temperature
const P0 = 101325; // Pa, sea-level pressure
const LAPSE = 0.0065; // K per metre, temperature fall in the troposphere
const H_TROPOPAUSE = 11000; // m
const R_AIR = 287.05287; // J/(kg K), gas constant of dry air
const GAMMA = 1.4; // ratio of specific heats of air
const G = 9.80665; // m/s²

const EXP_TROPO = G / (R_AIR * LAPSE); // 5.2559
const T_TROPOPAUSE = T0 - LAPSE * H_TROPOPAUSE; // 216.65 K
const P_TROPOPAUSE = P0 * (T_TROPOPAUSE / T0) ** EXP_TROPO; // 22632 Pa

export const SEA_LEVEL = Object.freeze({ temperature: T0, pressure: P0, density: P0 / (R_AIR * T0) });

/** Air properties at height h (m). */
export function atmosphere(h) {
  let temperature;
  let pressure;
  if (h <= H_TROPOPAUSE) {
    temperature = T0 - LAPSE * h;
    pressure = P0 * (temperature / T0) ** EXP_TROPO;
  } else {
    temperature = T_TROPOPAUSE;
    pressure = P_TROPOPAUSE * Math.exp((-G * (h - H_TROPOPAUSE)) / (R_AIR * T_TROPOPAUSE));
  }
  const density = pressure / (R_AIR * temperature);
  const speedOfSound = Math.sqrt(GAMMA * R_AIR * temperature);
  return { temperature, pressure, density, speedOfSound };
}

/** Height (m) in the standard atmosphere where the pressure is p (Pa). Inverse of atmosphere(). */
export function pressureAltitude(p) {
  if (p >= P_TROPOPAUSE) return (T0 / LAPSE) * (1 - (p / P0) ** (1 / EXP_TROPO));
  return H_TROPOPAUSE - ((R_AIR * T_TROPOPAUSE) / G) * Math.log(p / P_TROPOPAUSE);
}

/** Air density for a given pressure and temperature. */
export const densityOf = (pressure, temperature) => pressure / (R_AIR * temperature);

/**
 * Indicated (equivalent) airspeed from true airspeed at height h: the speed the pilot's dial shows
 * (instrument errors ignored).
 */
export function equivalentAirspeed(tas, h) {
  return tas * Math.sqrt(atmosphere(h).density / SEA_LEVEL.density);
}

export function trueFromEquivalent(eas, h) {
  return eas / Math.sqrt(atmosphere(h).density / SEA_LEVEL.density);
}
