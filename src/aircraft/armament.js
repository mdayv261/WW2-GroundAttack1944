// Each aircraft's guns, gunsight and loadouts (Phase 5). Values wrapped and traced like the aircraft
// files (docs/AIRCRAFT_DATA.md; tests/weapons/weaponData.test.js). Body axes: +X forward, +Y up,
// +Z right, metres from the centre of gravity.
//
// Guns: type (src/weapons/weaponData.js GUNS), positions, rounds per gun, trigger ('mg' machine guns
// on the trigger, 'cannon' on the thumb button) and harmonisation range (m; null = parallel to the
// sight line, for guns on or near the centre line).
// Loadouts: stations, each one store: { store: 'bomb' | 'rocket', type, at: at([x, y, z]) }, plus fixed
// fittings (rocket rails) and jettisonable launchers, with the drag area each adds.

import { sourced, estimate } from './common.js';

const POS = 'Gun and store positions estimated from the general arrangement; not found';
const at = (list) => estimate(list, POS);
const US_HARMONISE = estimate(300, 'S72: US fighters harmonised at 150-300 m, longer later in the war; 300 m taken for mid-1944');
const HARMONISE = estimate(300, 'RAF and Luftwaffe 1944 harmonisation ranges not found (S72); 300 m taken, as the US');
const PARALLEL = estimate(null, 'Nose or fuselage guns close to the centre line: parallel to the sight line (S72: the P-38 nose battery needed no left-right harmonisation)');
// Store drag areas (m²): bombs as Cd 0.3 on their body section, with rack and interference.
const bombDrag = (diameterIn, why) => estimate(0.3 * Math.PI * (diameterIn * 0.0254 / 2) ** 2, `Cd 0.3 on the ${diameterIn} in body section, rack included; not found${why ? `; ${why}` : ''}`);
// Typhoon S24: rails cost about 15 mph and rails with rockets 38 mph at top speed. With drag ∝ V³ at
// constant power and the Typhoon's clean drag area (cd0 × S = 0.414 m²): rails 0.049 m², eight
// rockets 0.091 m².
const RP3_RAILS = estimate(0.049, 'S24: rails cost about 15 mph at about 412 mph; drag ∝ V³ at constant power');
const RP3_EACH = estimate(0.091 / 8, 'S24: rails and rockets 38 mph, rails 15 mph; drag ∝ V³ at constant power, shared over 8 rockets');
const M10_EACH = estimate(0.04, 'Three 4.5 in tubes 10 ft long (S69): Cd about 1.3 on their section; not found');
const rockets = (type, xs, y, zs) => zs.flatMap((z) => xs.map((x) => ({ store: 'rocket', type, at: at([x, y, z]) })));

export const ARMAMENT = {
  p47d30: {
    nation: 'US', sight: estimate('N-3B', 'Fixed reflector sight; the K-14 gyro sight reached P-47 units later (S73 gives no date)'),
    guns: [2.45, 2.75, 3.05, 3.35].flatMap((z) => [-z, z]).map((z) => ({ type: 'browning50', at: at([0.7, -0.15, z]), rounds: sourced(425, 'S41', '3,400 rounds ÷ 8 (D13 estimate)'), trigger: 'mg', harmonise: US_HARMONISE })),
    loadouts: {
      clean: { label: 'Guns only', stations: [] },
      bombs500: { label: '2 × 500 lb (AN-M64)', source: sourced(true, 'S23', '500 lb and 1,000 lb bombs'), stations: [-2.0, 2.0].map((z) => ({ store: 'bomb', type: 'anm64', at: at([0.2, -0.55, z]), drag: bombDrag(14.18) })) },
      bombs1000: { label: '2 × 1,000 lb (AN-M65)', source: sourced(true, 'S23', '500 lb and 1,000 lb bombs'), stations: [-2.0, 2.0].map((z) => ({ store: 'bomb', type: 'anm65', at: at([0.2, -0.6, z]), drag: bombDrag(18.8) })) },
      rockets: {
        label: '6 × M8 rockets + 2 × 500 lb', source: sourced(true, 'S38', 'P-47s carried M8s "from the second half of 1944"; at the edge of the period'),
        stations: [...[-2.0, 2.0].map((z) => ({ store: 'bomb', type: 'anm64', at: at([0.2, -0.55, z]), drag: bombDrag(14.18) })),
          ...rockets('m8', [0.3], -0.5, [-3.6, -3.75, -3.9, 3.6, 3.75, 3.9])],
        launchers: ['left', 'right'].map((side) => ({ side, drag: M10_EACH })),
      },
    },
  },
  typhoon1b: {
    nation: 'British', sight: estimate('GM.2', 'Fixed reflector sight; the Gyro Sight Mk II was in production from late 1943 (S73), its use on Typhoons in mid-1944 not found'),
    guns: [2.3, 2.75].flatMap((z) => [-z, z]).map((z) => ({ type: 'hispano20', at: at([1.1, -0.2, z]), rounds: sourced(140, 'S24', '140 rounds per gun (prototype P5216)'), trigger: 'cannon', harmonise: HARMONISE })),
    loadouts: {
      clean: { label: 'Guns only', stations: [] },
      bombs500: { label: '2 × 500 lb M.C.', source: sourced(true, 'S24', '2 × 500 lb or 2 × 1,000 lb'), stations: [-2.4, 2.4].map((z) => ({ store: 'bomb', type: 'mc500', at: at([0.2, -0.6, z]), drag: bombDrag(12.9) })) },
      bombs1000: { label: '2 × 1,000 lb M.C.', source: sourced(true, 'S24', '2 × 500 lb or 2 × 1,000 lb'), stations: [-2.4, 2.4].map((z) => ({ store: 'bomb', type: 'mc1000', at: at([0.2, -0.65, z]), drag: bombDrag(17.75) })) },
      rockets: {
        label: '8 × RP-3 (60 lb)', source: sourced(true, 'S24', '8 × RP-3'),
        stations: rockets('rp3', [0.2], -0.45, [-4.2, -3.8, -3.4, -3.0, 3.0, 3.4, 3.8, 4.2]).map((s) => ({ ...s, drag: RP3_EACH })),
        rails: { drag: RP3_RAILS, mass: estimate(80, 'Eight rails; mass not found') },
      },
    },
  },
  p38j25: {
    nation: 'US', sight: estimate('N-3B', 'Fixed reflector sight; type for the P-38J not found'),
    guns: [
      ...[[-0.12, 0.08], [0.12, 0.08], [-0.24, -0.02], [0.24, -0.02]].map(([z, y]) => ({ type: 'browning50', at: at([3.3, y, z]), rounds: sourced(500, 'S15', '300 to 500 rounds per machine gun'), trigger: 'mg', harmonise: PARALLEL })),
      { type: 'hispano20', at: at([3.1, -0.15, 0]), rounds: sourced(150, 'S15', '150 rounds for the cannon'), trigger: 'cannon', harmonise: PARALLEL },
    ],
    loadouts: {
      clean: { label: 'Guns only', stations: [] },
      bombs500: { label: '2 × 500 lb (AN-M64)', source: sourced(true, 'S15', '2 bombs up to 2,000 lb each (1945); 1944 loads a gap'), stations: [-1.6, 1.6].map((z) => ({ store: 'bomb', type: 'anm64', at: at([0.4, -0.6, z]), drag: bombDrag(14.18) })) },
      bombs1000: { label: '2 × 1,000 lb (AN-M65)', source: sourced(true, 'S15', '2 bombs up to 2,000 lb each (1945); 1944 loads a gap'), stations: [-1.6, 1.6].map((z) => ({ store: 'bomb', type: 'anm65', at: at([0.4, -0.65, z]), drag: bombDrag(18.8) })) },
      rockets: {
        label: '12 × M8 rockets (D17)', source: sourced(true, 'S25', '4 × M10 three-tube launchers (P-38L; accepted deviation D17)'),
        stations: rockets('m8', [0.3], -0.45, [-4.0, -4.15, -4.3, -3.2, -3.35, -3.5, 3.2, 3.35, 3.5, 4.0, 4.15, 4.3]),
        launchers: ['left', 'left', 'right', 'right'].map((side) => ({ side, drag: M10_EACH })),
      },
    },
  },
  mosquitofb6: {
    nation: 'British', sight: estimate('GM.2', 'Fixed reflector sight; type for the FB VI not found'),
    guns: [
      ...[[-0.1, 0.25], [0.1, 0.25], [-0.2, 0.35], [0.2, 0.35]].map(([z, y]) => ({ type: 'browning303', at: at([3.7, y, z]), rounds: sourced(750, 'S74', '3,000 rounds ÷ 4 (D13 estimate)'), trigger: 'mg', harmonise: PARALLEL })),
      ...[-0.3, -0.12, 0.12, 0.3].map((z) => ({ type: 'hispano20', at: at([1.6, -0.6, z]), rounds: sourced(150, 'S74', '600 rounds ÷ 4 (D13 estimate)'), trigger: 'cannon', harmonise: PARALLEL })),
    ],
    loadouts: {
      clean: { label: 'Guns only', stations: [] },
      bombsInternal: { label: '2 × 500 lb M.C. (bomb bay)', source: sourced(true, 'S26', 'Series ii carried 500 lb bombs'), stations: [-0.2, 0.2].map((z) => ({ store: 'bomb', type: 'mc500', at: at([-0.6, -0.5, z]), drag: estimate(0, 'In the bomb bay') })) },
      bombs4: { label: '4 × 500 lb M.C. (bay and wings)', source: sourced(true, 'S26', 'up to 2,000 lb of bombs'), stations: [
        ...[-0.2, 0.2].map((z) => ({ store: 'bomb', type: 'mc500', at: at([-0.6, -0.5, z]), drag: estimate(0, 'In the bomb bay') })),
        ...[-3.0, 3.0].map((z) => ({ store: 'bomb', type: 'mc500', at: at([0.3, -0.6, z]), drag: bombDrag(12.9) }))] },
      rockets: {
        label: '8 × RP-3 (60 lb)', source: sourced(true, 'S26', 'or eight RP-3 unguided rockets'),
        stations: rockets('rp3', [0.2], -0.5, [-4.6, -4.2, -3.8, -3.4, 3.4, 3.8, 4.2, 4.6]).map((s) => ({ ...s, drag: RP3_EACH })),
        rails: { drag: RP3_RAILS, mass: estimate(80, 'Eight rails; mass not found') },
      },
    },
  },
  bf109g6: {
    nation: 'German', sight: sourced('Revi 16B', 'S73', 'The Revi stayed in service; the EZ 42 only from July 1944'),
    guns: [
      ...[-0.13, 0.13].map((z) => ({ type: 'mg131', at: at([1.9, 0.45, z]), rounds: sourced(300, 'S27', '300 rpg'), trigger: 'mg', harmonise: PARALLEL })),
      { type: 'mg151', at: at([2.7, 0, 0]), rounds: sourced(200, 'S27', '200 rpg'), trigger: 'cannon', harmonise: PARALLEL },
    ],
    loadouts: {
      clean: { label: 'Guns only', stations: [] },
      gondolas: { label: 'Gondola guns (2 × MG 151/20)', store: 'gondolas', stations: [], guns: [-2.3, 2.3].map((z) => ({ type: 'mg151', at: at([0.6, -0.4, z]), rounds: sourced(135, 'S27', '135 rpg'), trigger: 'cannon', harmonise: HARMONISE })) },
      sc250: { label: 'SC 250', source: sourced(true, 'S11', 'A 250 K.G. bomb may be carried in place of the fuel tank'), stations: [{ store: 'bomb', type: 'sc250', at: at([0, -0.75, 0]), drag: bombDrag(14.5) }] },
    },
  },
  fw190a8: {
    nation: 'German', sight: sourced('Revi 16B', 'S73', 'The Revi stayed in service; the EZ 42 only from July 1944'),
    guns: [
      ...[-0.15, 0.15].map((z) => ({ type: 'mg131', at: at([1.8, 0.45, z]), rounds: sourced(475, 'S1', '2 MG 131 je 475 Schuß'), trigger: 'mg', harmonise: PARALLEL })),
      ...[-1.0, 1.0].map((z) => ({ type: 'mg151', at: at([0.6, -0.05, z]), rounds: sourced(250, 'S1', '2 MG 151 je 250 Schuß'), trigger: 'cannon', harmonise: HARMONISE })),
      ...[-2.6, 2.6].map((z) => ({ type: 'mg151', at: at([0.4, -0.1, z]), rounds: sourced(140, 'S1', '2 MG 151 außen je 140 Schuß'), trigger: 'cannon', harmonise: HARMONISE })),
    ],
    loadouts: {
      clean: { label: 'Guns only', stations: [] },
      sc250: { label: 'SC 250 (ETC 501)', source: estimate(true, 'ETC 501 rack (S4); its load not stated in the pages read; an SC 250 taken'), stations: [{ store: 'bomb', type: 'sc250', at: at([0.2, -0.75, 0]), drag: bombDrag(14.5) }] },
    },
  },
  me262a1a: {
    nation: 'German', sight: sourced('Revi 16B', 'S73', 'The Revi stayed in service; about 200 EZ 42 went to Fw 190 and Me 262 trials'),
    guns: [[-0.1, 0.12, 100], [0.1, 0.12, 100], [-0.12, -0.05, 80], [0.12, -0.05, 80]].map(([z, y, n]) => ({
      type: 'mk108', at: at([3.2, y, z]), rounds: estimate(n, 'S48 360 rounds in total; 100 upper, 80 lower (ASSUMPTION)'), trigger: 'cannon', harmonise: PARALLEL,
    })),
    loadouts: { clean: { label: 'Guns only', stations: [] } },
  },
};
