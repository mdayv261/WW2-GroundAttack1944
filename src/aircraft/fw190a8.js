// Focke-Wulf Fw 190 A-8 (BMW 801 D-2). Figures: docs/AIRCRAFT_DATA.md, section "Focke-Wulf Fw 190 A-8".

import { UNIT } from '../core/units.js';
import { sourced, estimate, calibrated } from './common.js';
import { CALIBRATION } from './calibration.js';

const PS = UNIT.PS;
const CAL = CALIBRATION.fw190a8;

export const fw190a8 = {
  id: 'fw190a8',
  name: 'Focke-Wulf Fw 190 A-8',
  side: 'German',
  nation: 'DE',
  mass: {
    reference: sourced(4300, 'S1', 'Normaljäger take-off weight; S3 also 4300 kg'),
    empty: sourced(3200, 'S2', 'Rüstgewicht (equipped weight)'),
    fuel: sourced(640 * 0.72, 'S2', '640 l × 0.72 kg/l'),
  },
  dimensions: {
    span: sourced(10.5, 'S4'),
    length: sourced(8.95, 'S4'),
    wingArea: sourced(18.3, 'S4'),
  },
  wing: {
    clMax: estimate(1.45, 'NACA 230-series wing with fuselage, clean; no sourced clean stall speed'),
    cd0: calibrated(CAL.cd0, 'S3: 614 km/h at 5.8 km, climb-and-combat power, 4300 kg'),
  },
  tail: {
    horizontalIncidence: calibrated(CAL.tailIncidence, 'Rigging (D46): the tailplane setting at which level flight at 350 km/h indicated, 3,000 m, needs no elevator trim'),
  },
  flaps: {
    maxAngle: estimate(60 * UNIT.DEG, 'Not found in an allowed source; typical split-type landing flap angle. Electrically set to three positions (up, take-off, landing)'),
    fixedPositions: estimate(true, 'Electrically set to three positions: up, take-off and landing (kept at the product owner\'s choice, D48)'),
    takeoffAngle: estimate(10 * UNIT.DEG, 'Not found in an allowed source; a small take-off setting, as on electrically set flaps of the period'),
    speedLimits: estimate([[10 * UNIT.DEG, 450 * UNIT.KMH], [60 * UNIT.DEG, 310 * UNIT.KMH]], 'Landing flaps 310 km/h IAS from S46 (game website, D13). S46 gives 700 km/h for the take-off position, above the aircraft\'s top speed; capped at an estimated 450 km/h, between the Bf 109 and P-47 figures'),
  },
  engine: {
    name: 'BMW 801 D-2',
    reduction: estimate(0.54, 'Propeller to crankshaft speed ratio; not found'),
    rotation: estimate(1, 'Propeller turns clockwise seen from behind; not found'),
    sfc: estimate(0.31 / 3.6e6, 'Fuel use kg per joule (0.31 kg/kWh) for a 1944 radial; not found'),
    ratings: {
      combat: {
        rpm: sourced(2400, 'S1'),
        boost: sourced(1.32 * UNIT.ATA, 'S1'),
        power: sourced([[0, 1580 * PS], [5200, 1360 * PS]], 'S2', 'Steig- u. Kampfleistung, 1.32 ata'),
      },
      emergency: {
        rpm: sourced(2700, 'S1'),
        boost: sourced(1.42 * UNIT.ATA, 'S1'),
        power: [
          sourced([0, 1800 * PS], 'S2', 'Start- u. Notleistung, 1.42 ata'),
          estimate([5600, 1550 * PS], 'Full-throttle height and power not found; height set so the speed peak with ram falls near S3\'s 6.3 km, power scaled like the combat rating'),
        ],
      },
      boost: {
        rpm: sourced(2700, 'S1'),
        boost: sourced(1.65 * UNIT.ATA, 'S5', '1.65 ata in the second supercharger gear (1.58 in the first)'),
        power: [
          sourced([0, 1980 * PS], 'S29', 'Increased boost 1.65 ata'),
          estimate([4900, 1700 * PS], 'Full-throttle height and power not found; height set so the speed peak with ram falls near S3\'s 5.5 km'),
        ],
        limit: { runSeconds: sourced(600, 'S5', 'Increased boost: 10 min') },
      },
    },
  },
  propeller: { diameter: sourced(3.3, 'S2'), blades: sourced(3, 'S2') },
  gear: {
    track: estimate(3.5, 'Wide-tracked undercarriage (S29); width not found'),
    maxSink: sourced(4.5, 'S29', 'Designed to withstand a sink rate of 4.5 m/s'),
  },
  compressibility: { mcrit: estimate(0.74, 'Critical Mach number not found; typical for a thin-section 1940s fighter wing') },
  structure: {
    designPositive: sourced(6.0, 'S4', 'Abfanglastvielfaches at 4450 kg'),
    breakPositive: estimate(13, 'S46 game value ≈ +13 g (D13, D15)'),
    breakNegative: estimate(-6, 'S46 game value ≈ -6 g (D13, D15)'),
  },
};
