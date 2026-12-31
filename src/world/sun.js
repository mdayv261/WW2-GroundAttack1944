// The sun's place in the sky (Phase 6 part B; D65), shared by the sky and the AI pilots' awareness
// of the sun. Fixed at mid-afternoon on a summer day of 1944 (product owner): 15 July 1944, 15:00
// German summer time (13:00 UT), at the middle of the game area. Formulas: declination from the day
// of the year (S86), elevation and azimuth from the latitude, declination and hour angle (S87).
// Pure.

import { sourced, estimate, unwrap } from '../aircraft/common.js';

export const SUN_TIME_DATA = {
  dayOfYear: estimate(196, 'Product owner: mid-July 1944; 15 July is day 197 of the leap year 1944, N counted from 0'),
  utcHours: estimate(13, 'Product owner: mid-afternoon, 15:00 German summer time (UT + 2)'),
  latitude: estimate(48.6, 'Middle of the game area (47.0-50.2 N)'),
  longitude: estimate(1.75, 'Middle of the game area (1.0 W-4.5 E)'),
  obliquityFactor: sourced(0.39779, 'S86', 'δ = −arcsin[0.39779 cos(0.98565°(N+10) + 1.914° sin(0.98565°(N−2)))]'),
};
const T = unwrap(SUN_TIME_DATA);
const RAD = Math.PI / 180;

/** The sun's declination (rad) on day N of the year (S86; errors under 0.2°). */
export function declination(N) {
  return -Math.asin(T.obliquityFactor * Math.cos((0.98565 * (N + 10) + 1.914 * Math.sin(0.98565 * (N - 2) * RAD)) * RAD));
}

/**
 * Elevation and azimuth (rad; azimuth clockwise from north) at latitude, longitude (deg), day N and
 * hour (UT), by the subsolar-point form (S87). The equation of time (a few minutes) is left out.
 */
export function sunPosition(lat, lon, N, utcHours) {
  const d = declination(N + utcHours / 24);
  const hour = (utcHours + lon / 15 - 12) * 15 * RAD; // hour angle, local solar time
  const phi = lat * RAD;
  const sx = Math.cos(d) * Math.sin(-hour);
  const sy = Math.cos(phi) * Math.sin(d) - Math.sin(phi) * Math.cos(d) * Math.cos(-hour);
  const sz = Math.sin(phi) * Math.sin(d) + Math.cos(phi) * Math.cos(d) * Math.cos(-hour);
  return { elevation: Math.asin(sz), azimuth: (Math.atan2(sx, sy) + 2 * Math.PI) % (2 * Math.PI) };
}

/** Unit vector towards the sun in world axes (+X east, +Y up, +Z south). */
export function sunDirection(p = sunPosition(T.latitude, T.longitude, T.dayOfYear, T.utcHours)) {
  const c = Math.cos(p.elevation);
  return { x: Math.sin(p.azimuth) * c, y: Math.sin(p.elevation), z: -Math.cos(p.azimuth) * c };
}

export const SUN = sunDirection();
