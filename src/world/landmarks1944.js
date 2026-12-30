// The big landmarks of 1944 that pilots navigated by: the Gothic cathedrals and the Eiffel Tower,
// drawn as simple recognisable shapes (src/render/landmarkMeshes.js). Every value is wrapped like
// the aircraft data (sourced or estimate) and tested; sources in docs/MAP_DATA.md (S58, the
// Wikipedia article of each building, revisions listed there).
// A cathedral: west front with its towers (and spires, where they stood in 1944), a nave and choir
// running east, and a crossing spire where there was one. Heights are the top of each part above the
// ground (m); `axis` is the compass direction from the west front to the choir (deg).

import { sourced, estimate, unwrap } from '../aircraft/common.js';
import { toGame } from './geo.js';

const EAST = estimate(90, 'Cathedrals are built with the choir to the east; taken due east');
const towerBody = (spireTop) => estimate(spireTop * 0.5, 'Height of the stone tower under the spire not given; taken as half the spire top, as on the Gothic fronts');

export const LANDMARKS_1944 = [
  {
    id: 'chartres', name: 'Chartres Cathedral', kind: 'cathedral',
    lat: sourced(48.4478, 'S58'), lon: sourced(1.4878, 'S58'), axis: EAST,
    length: sourced(130, 'S58'), nave: sourced(37, 'S58', 'Nave height 37 m'),
    // North spire 113 m (Flamboyant, 1513), south spire 105 m (c. 1160): the two unequal spires.
    westTowers: [
      { side: 'north', top: sourced(113, 'S58', 'North spire, 113 m'), body: towerBody(113) },
      { side: 'south', top: sourced(105, 'S58', 'South spire, 105 m'), body: towerBody(105) },
    ],
    crossingSpire: null, note: 'Saved from destruction on 16 August 1944 (S58)',
  },
  {
    id: 'rouen', name: 'Rouen Cathedral', kind: 'cathedral',
    lat: sourced(49.4402, 'S58'), lon: sourced(1.095, 'S58'), axis: EAST,
    length: sourced(144, 'S58', 'Exterior length'), nave: sourced(28, 'S58', 'Nave vault 28 m'),
    westTowers: [
      { side: 'north', top: sourced(82, 'S58', 'Saint-Romain tower, 82 m (burnt in June 1944, still standing)'), body: sourced(82, 'S58') },
      { side: 'south', top: sourced(75, 'S58', 'Butter Tower, 75 m'), body: sourced(75, 'S58') },
    ],
    crossingSpire: sourced(151, 'S58', 'Cast-iron spire, 151 m, completed 1882: the tallest in France'),
  },
  {
    id: 'reims', name: 'Reims Cathedral', kind: 'cathedral',
    lat: sourced(49.25389, 'S58'), lon: sourced(4.03417, 'S58'), axis: EAST,
    length: sourced(149.17, 'S58'), nave: estimate(38, 'Nave height not given in S58; typical of the great French Gothic naves (Chartres 37 m, Amiens 42 m)'),
    // Towers 81 m, never given their spires.
    westTowers: [
      { side: 'north', top: sourced(81, 'S58', 'Towers 81 m; their spires were never built'), body: sourced(81, 'S58') },
      { side: 'south', top: sourced(81, 'S58'), body: sourced(81, 'S58') },
    ],
    crossingSpire: null,
  },
  {
    id: 'amiens', name: 'Amiens Cathedral', kind: 'cathedral',
    lat: sourced(49.895, 'S58'), lon: sourced(2.30222, 'S58'), axis: EAST,
    length: sourced(145, 'S58'), nave: sourced(42.3, 'S58', 'Height 42.30 m'),
    westTowers: [
      { side: 'north', top: estimate(62, 'West tower heights not given in S58; estimated from the nave height (about 1.5 times)'), body: estimate(62, 'As the tower top') },
      { side: 'south', top: estimate(62, 'As the north tower'), body: estimate(62, 'As the tower top') },
    ],
    crossingSpire: sourced(112.7, 'S58', 'Flèche 112.70 m, ground to the cockerel'),
  },
  {
    id: 'beauvais', name: 'Beauvais Cathedral', kind: 'cathedral',
    lat: sourced(49.4326, 'S58'), lon: sourced(2.0814, 'S58'), axis: EAST,
    // Only the choir and transept were built (the tower fell in 1573): a short, very tall block.
    length: sourced(72.5, 'S58'), nave: sourced(48.5, 'S58', 'Highest Gothic choir: 48.5 m under the vault'),
    westTowers: [], crossingSpire: null, note: 'Spared serious damage in the war although the town was almost destroyed (S58)',
  },
  {
    id: 'evreux', name: 'Évreux Cathedral', kind: 'cathedral',
    lat: sourced(49.02417, 'S58'), lon: sourced(1.15083, 'S58'), axis: EAST,
    length: estimate(100, 'Length not given in S58; a mid-sized cathedral'),
    nave: estimate(25, 'Nave height not given in S58; a mid-sized Gothic nave'),
    // The spire burnt in the June 1940 bombing and was not rebuilt until 1953: no spires in 1944.
    westTowers: [
      { side: 'north', top: estimate(45, 'Tower height not given in S58; its spire burnt in June 1940 (S58), so the stump only'), body: estimate(45, 'As the tower top') },
    ],
    crossingSpire: null, note: 'Central spire burnt in June 1940, rebuilt 1953 (S58)',
  },
  {
    id: 'orleans', name: 'Orléans Cathedral', kind: 'cathedral',
    lat: sourced(47.90111, 'S58'), lon: sourced(1.91056, 'S58'), axis: EAST,
    length: estimate(140, 'Length not given in S58; similar to the other great cathedrals'),
    nave: estimate(32, 'Nave height not given in S58'),
    westTowers: [
      { side: 'north', top: sourced(88, 'S58', 'Towers 88 m each'), body: sourced(88, 'S58') },
      { side: 'south', top: sourced(88, 'S58'), body: sourced(88, 'S58') },
    ],
    crossingSpire: sourced(114, 'S58', 'Highest point, the bell tower, 114 m'),
  },
  {
    id: 'eiffel', name: 'Eiffel Tower', kind: 'tower',
    lat: sourced(48.858222, 'S58'), lon: sourced(2.2945, 'S58'), axis: estimate(0, 'Square plan; orientation not needed for the shape'),
    height: sourced(300, 'S58', 'Architectural height 300 m; the broadcast aerial was added in 1957'),
    base: estimate(125, 'Width between the legs at the ground, not given in S58 (about 125 m)'),
  },
];

/** The landmarks in game coordinates, plain numbers. */
export const LANDMARKS = LANDMARKS_1944.map((w) => {
  const l = unwrap(w);
  const p = toGame(l.lat, l.lon);
  return { ...l, x: p.x, z: p.z };
});
