// Messerschmitt Bf 109 G-6 with MW 50 (DB 605 AM), D16.
// Figures: docs/AIRCRAFT_DATA.md, section "Messerschmitt Bf 109 G-6".

import { UNIT } from '../core/units.js';
import { sourced, estimate, calibrated } from './common.js';
import { CALIBRATION } from './calibration.js';

const PS = UNIT.PS;
const CAL = CALIBRATION.bf109g6;

export const bf109g6 = {
  id: 'bf109g6',
  name: 'Messerschmitt Bf 109 G-6 (MW 50)',
  side: 'German',
  nation: 'DE',
  mass: {
    reference: sourced(3200, 'S6', 'G-6 take-off weight'),
    empty: sourced(2260, 'S6'),
    fuel: sourced(400 * 0.72, 'S6', '400 l × 0.72 kg/l'),
  },
  dimensions: {
    span: sourced(9.92, 'S43'),
    length: sourced(8.95, 'S27'),
    wingArea: sourced(16.1, 'S43'),
  },
  wing: {
    clMax: estimate(1.5, 'Slatted wing, clean; no sourced clean stall speed'),
    cd0: calibrated(CAL.cd0, 'S6: 625 km/h at 6.5 km, climb-and-combat power, 3200 kg'),
  },
  tail: {
    horizontalIncidence: calibrated(CAL.tailIncidence, 'Rigging (D46): the tailplane setting at which level flight at 350 km/h indicated, 3,000 m, needs no elevator trim'),
  },
  flaps: {
    maxAngle: estimate(40 * UNIT.DEG, 'Not found in an allowed source (S11 says only that the flap position is shown by lines painted on the flap); typical slotted-flap landing angle'),
    takeoffAngle: estimate(20 * UNIT.DEG, 'Not found in an allowed source; half travel'),
    speedLimits: estimate([[20 * UNIT.DEG, 409 * UNIT.KMH], [40 * UNIT.DEG, 260 * UNIT.KMH]], 'S45 (game website, D13): take-off flaps 409 km/h, landing 260 km/h IAS. No period figure found'),
  },
  engine: {
    name: 'DB 605 AM',
    reduction: sourced(1 / 1.685, 'S42', 'Reduction gear 1:1.685'),
    rotation: sourced(1, 'S42', 'Luftschraube rechts (clockwise seen from behind)'),
    sfc: sourced(0.225 / (PS * 3600), 'S42', '225 g/PS h at Kurzleistung'),
    ratings: {
      combat: {
        rpm: sourced(2600, 'S42'),
        boost: sourced(1.30 * UNIT.ATA, 'S7', 'Steig- und Kampfleistung 1.30 ata (DB 605 A)'),
        power: sourced([[0, 1275 * PS], [5800, 1250 * PS]], 'S42', 'Kurzleistung'),
      },
      emergency: {
        rpm: sourced(2800, 'S7'),
        boost: sourced(1.42 * UNIT.ATA, 'S7', 'Start- und Notleistung 1.42 ata'),
        power: [
          sourced([0, 1475 * PS], 'S6', 'Startleistung 1475 PS (also S7)'),
          estimate([5700, 1420 * PS], 'Full-throttle height and power at 1.42 ata not found; shaped like the sourced combat rating'),
        ],
      },
      boost: {
        rpm: sourced(2800, 'S42'),
        boost: estimate(1.70 * UNIT.ATA, 'Boost with MW 50 not found in the sources read; display only'),
        power: sourced([[0, 1800 * PS], [4000, 1700 * PS]], 'S42', 'Höchstleistung with MW 50'),
        limit: {
          runSeconds: sourced(600, 'S6', '2 × 10 min methanol'),
          uses: sourced(2, 'S6', '2 × 10 min methanol'),
        },
      },
    },
  },
  propeller: { diameter: sourced(3.0, 'S6'), blades: sourced(3, 'S6') },
  gear: { track: estimate(2.0, 'Narrow track, fuselage-mounted legs (S27); width not found'), cgHeight: estimate(1.5, 'Smaller aircraft; not found') },
  hasRudderTrim: sourced(false, 'S11', 'AFDU: "As there is no rudder trimming device, it is necessary to apply right rudder for take-off and left rudder at high speeds"'),
  compressibility: { mcrit: estimate(0.75, 'Critical Mach number not found; a dive test reached M 0.805 (archive site 109 G page), so drag rise starts below that') },
  structure: {
    breakPositive: estimate(13, 'S45 game value ≈ +13 g (D13, D15)'),
    breakNegative: estimate(-6, 'S45 game value ≈ -6 g (D13, D15)'),
  },
  stores: {
    gondolas: {
      mass: sourced(215, 'S43', 'Two MG 151 gondola guns with ammunition'),
      dragArea: calibrated(CAL.gondolaDragArea, 'S10: two underwing guns cost about 7 mph at top speed'),
    },
  },
};
