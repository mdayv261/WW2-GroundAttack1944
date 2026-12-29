// The 1944 airfields: Luftwaffe airfields (German starts, Allied targets) and Allied advanced landing
// grounds in Normandy (Allied starts), June-August 1944. Every value is wrapped like the aircraft
// data (src/aircraft/common.js): sourced, estimate or calibrated, and tested
// (tests/world/airfields.test.js). Sources: docs/MAP_DATA.md, "1944 airfields".
// Each airfield has one runway: centre (lat, lon), true heading of one end (deg), length and width
// (m), and surface ('paved' concrete, or 'grass' for grass and the square-mesh or pierced-steel tracks
// of the landing grounds). The ground is flattened around it (src/world/airfieldFlats.js).

import { sourced, estimate } from '../aircraft/common.js';
import { UNIT } from '../core/units.js';

const FT = UNIT.FT;
const DMS = (d, m, s) => d + m / 60 + s / 3600;

// Shared estimates.
const LW_RUNWAY = estimate(1600, 'Luftwaffe airfields in France were given concrete runways of about 1,500-1,800 m; this one\'s 1944 length not found');
const LW_WIDTH = estimate(50, 'Typical concrete runway width; not found');
const PAVED = estimate('paved', 'Concrete runway: the Luftwaffe built hard runways at its main French airfields; this one not confirmed');
const RAF_ALG = sourced(3600 * FT, 'S55', 'B-3 Sainte-Croix-sur-Mer: "a 3,600 foot runway" of square mesh track; taken for the other RAF fields');
const US_ALG = sourced(5000 * FT, 'S54', 'US fighter-bomber fields: 120 × 5,000 ft');
const ALG_WIDTH = sourced(120 * FT, 'S54', 'US standard 120 ft; RAF fields taken the same');
const TRACK = sourced('grass', 'S55', 'Square mesh track laid on grass (B-3); modelled as firm grass');
const ALG_HEADING = estimate(270, 'Runway heading not found; taken east-west, along the prevailing westerly wind');
const MODERN_HEADING = (deg) => estimate(deg, 'Heading of the main modern runway on the wartime site (OpenStreetMap); the 1944 layout not found');
const NO_RUNWAY = estimate(90, 'No runway remains on the site (OpenStreetMap) and the 1944 layout was not found; taken east-west');

const wrap = (v, source) => (typeof v === 'object' ? v : sourced(v, source));
const lw = (id, name, lat, lon, source, extra = {}) => ({
  id, name, side: 'German', lat: wrap(lat, source), lon: wrap(lon, source),
  heading: extra.heading ?? NO_RUNWAY, length: extra.length ?? LW_RUNWAY, width: extra.width ?? LW_WIDTH, surface: extra.surface ?? PAVED,
});
const alg = (id, name, lat, lon, us, extra = {}) => ({
  id, name, side: 'Allied', lat: sourced(lat, 'S54'), lon: sourced(lon, 'S54'),
  heading: extra.heading ?? ALG_HEADING, length: us ? US_ALG : RAF_ALG, width: ALG_WIDTH, surface: TRACK,
});

export const AIRFIELDS_1944 = [
  // Luftwaffe airfields (all used by the Luftwaffe during the occupation, S55).
  lw('chateaudun', 'Châteaudun', 48.05806, 1.37639, 'S55', { heading: MODERN_HEADING(98) }),
  lw('etampes', 'Étampes-Mondésir',
    estimate(48.3814, 'Position of the modern Étampes-Mondésir aerodrome, on the wartime site; checked: the modern runway in OpenStreetMap lies 125 m from this point. Wikipedia\'s A-52 coordinates (S54) place it near Sens, about 100 km away: an error'),
    estimate(2.0753, 'As the latitude'), 'S55', { heading: MODERN_HEADING(56) }),
  lw('creil', 'Creil', DMS(49, 15, 13), DMS(2, 31, 10), 'S54', { heading: MODERN_HEADING(65) }),
  lw('juvincourt', 'Juvincourt', 49.4375, 3.88306, 'S55'),
  lw('chartres', 'Chartres', 48.45889, 1.52389, 'S55', { heading: MODERN_HEADING(93) }),
  lw('dreux', 'Dreux', 48.70611, 1.36167, 'S55', {
    heading: sourced(20, 'S55', 'Primary runway 02/20, concrete, built in the 1930s'),
    length: sourced(1692, 'S55', '1,692 m (5,500 ft)'),
    surface: sourced('paved', 'S55', 'Two concrete runways'),
  }),
  lw('evreux', 'Évreux', 49.02861, 1.21972, 'S55', { heading: MODERN_HEADING(40), surface: sourced('paved', 'S55', '"In the 1930s concrete runways were constructed"') }),
  lw('beauvais', 'Beauvais-Tillé', 49.45444, 2.11278, 'S55', { heading: MODERN_HEADING(123) }),
  lw('cormeilles', 'Cormeilles-en-Vexin', 49.09667, 2.04083, 'S55', { heading: MODERN_HEADING(45) }),
  lw('villacoublay', 'Villacoublay', 48.77306, 2.19972, 'S55', { heading: MODERN_HEADING(88) }),
  lw('lebourget', 'Le Bourget', 48.96, 2.435, 'S55', { heading: MODERN_HEADING(25) }),
  lw('orly', 'Orly', 48.72333, 2.37944, 'S55', { heading: MODERN_HEADING(74) }),
  lw('melun', 'Melun-Villaroche', 48.60528, 2.67083, 'S55', { heading: MODERN_HEADING(103) }),
  lw('orleans', 'Orléans-Bricy', 47.9875, 1.76056, 'S55', { heading: MODERN_HEADING(69) }),
  lw('laonathies', 'Laon-Athies', 49.59639, 3.70861, 'S55'),
  lw('laoncouvron', 'Laon-Couvron', 49.63333, 3.54833, 'S55', { heading: MODERN_HEADING(23) }),
  // Allied advanced landing grounds in Normandy, east of 1° W (S54).
  alg('B-2', 'B-2 Bazenville', DMS(49, 18, 17), -DMS(0, 33, 43), false),
  alg('B-3', 'B-3 Sainte-Croix-sur-Mer', DMS(49, 19, 8), -DMS(0, 31, 6), false),
  alg('B-5', 'B-5 Le Fresne-Camilly', DMS(49, 15, 58), -DMS(0, 29, 7), false),
  alg('B-6', 'B-6 Coulombs', DMS(49, 14, 41), -DMS(0, 33, 7), false),
  alg('B-7', 'B-7 Martragny', DMS(49, 15, 11), -DMS(0, 36, 58), false),
  alg('B-8', 'B-8 Sommervieu', DMS(49, 18, 0), -DMS(0, 40, 43), false),
  alg('B-10', 'B-10 Plumetot', DMS(49, 16, 42), -DMS(0, 21, 20), false),
  alg('B-11', 'B-11 Longues-sur-Mer', DMS(49, 20, 34), -DMS(0, 41, 27), false),
  alg('A-1', 'A-1 Saint-Pierre-du-Mont', DMS(49, 23, 27), -DMS(0, 56, 41), true),
  alg('A-9', 'A-9 Le Molay', DMS(49, 15, 42), -DMS(0, 53, 29), true),
  alg('A-12', 'A-12 Lignerolles', DMS(49, 10, 32), -DMS(0, 47, 24), true),
  alg('A-13', 'A-13 Tour-en-Bessin', DMS(49, 17, 27), -DMS(0, 44, 59), true),
];
