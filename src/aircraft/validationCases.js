// Sourced performance figures the flight model is checked against (docs/AIRCRAFT_DATA.md; results
// in docs/FLIGHT_VALIDATION.md). Each case states the source's conditions: mass, power setting,
// configuration. SI units. Kinds:
//   speed    level speed (m/s true) at `altitude`
//   climb    best climb rate (m/s) at `altitude`
//   time     time (s) to climb from sea level to `altitude`
//   ceiling  service ceiling (m, where climb falls to 100 ft/min)
//   stall    1 g stall (m/s equivalent airspeed); `flaps` 0..1
//   takeoffRun  ground run (m) of the scripted take-off (src/physics/scriptedPilot.js), paved runway
//   takeoff20   distance (m) to 20 m height in the same take-off
//   vmc         minimum control speed on one engine (m/s at sea level): other engine windmilling, full
//               power, 5° bank towards the live engine (src/physics/engineOut.js)
//   minOneEngine  lowest speed (m/s at sea level) at which the aircraft can be flown on one engine,
//               dead engine feathered, as much power on the live engine as the rudder can hold
//   oneEngineSpeed  top level speed (m/s true) on one engine at `altitude`
// `calibration: 'cd0'` marks the one point each fitted value is fitted to (scripts/calibrate.mjs);
// every other row is an independent check. `estimateTarget: true` marks a target that is itself a
// game-website estimate (D13). `decision` marks a row awaiting the product owner's decision on how to
// compare it; such rows are reported but not yet counted by the test. `reportOnly` marks a game-website
// target that disagrees with the model by more than the tolerance: reported, not counted (D36).

import { UNIT } from '../core/units.js';

const KMH = UNIT.KMH;
const MPH = UNIT.MPH;
const FT = UNIT.FT;

/**
 * German data sheets give a landing (touchdown) speed, not a stall speed. Touchdown is normally
 * 10-20% above the stall; the midpoint, 15%, is used to turn it into a stall target. Estimate,
 * chosen by the product owner's option (a), D29.
 */
export const TOUCHDOWN_MARGIN = 1.15;

export const validationCases = {
  p47d30: [
    { source: 'S23', label: 'Military power (D-40 specification)', mass: 13230 * UNIT.LB, setting: 'combat',
      points: [{ kind: 'speed', altitude: 25400 * FT, value: 430 * MPH, calibration: 'cd0' }] },
    { source: 'S23', label: 'Water injection, 70 inHg (D-40 specification)', mass: 13230 * UNIT.LB, setting: 'boost',
      points: [{ kind: 'speed', altitude: 23200 * FT, value: 444 * MPH }] },
    { source: 'S23', label: 'Service ceiling (D-40 specification)', mass: 13230 * UNIT.LB, setting: 'combat',
      points: [{ kind: 'ceiling', value: 42000 * FT }] },
    { source: 'S41', label: 'Game take-off run (conditions not stated), military power', mass: 13230 * UNIT.LB, setting: 'combat',
      points: [{ kind: 'takeoffRun', value: 700, estimateTarget: true, reportOnly: 'game value, no period figure found; take-off distances depend mostly on pilot technique (flap setting, lift-off speed), which the sources do not state (D36)' }] },
    { source: 'S41', label: 'Game climb rate, military power (height not stated; sea level assumed)', mass: 5300, setting: 'combat',
      points: [{ kind: 'climb', altitude: 0, value: 15.6, estimateTarget: true }] },
    { source: 'S52', label: 'Climb at 10,000 ft density height, military power, 13,000 lb (cross-check of S52)', mass: 13000 * UNIT.LB, setting: 'combat',
      points: [{ kind: 'climb', altitude: 10000 * FT, value: 2165 * UNIT.FPM, reportOnly: 'computed comparative figure (S52); kept to show that S52 reads low against the flight-tested figures (D38)' }] },
  ],
  typhoon1b: [
    { source: 'S24', label: 'Sabre IIA, 4-blade propeller', mass: 11400 * UNIT.LB, setting: 'combat',
      points: [{ kind: 'speed', altitude: 12500 * FT, value: 422 * MPH, calibration: 'cd0' }] },
    { source: 'S24', label: 'F.S. supercharger, 3,700 rpm', mass: 11400 * UNIT.LB, setting: 'combat',
      points: [{ kind: 'climb', altitude: 14300 * FT, value: 2740 * UNIT.FPM, calibration: 'fsPower' }] },
    { source: 'S44', label: 'Game take-off run (conditions not stated)', mass: 11400 * UNIT.LB, setting: 'combat',
      points: [{ kind: 'takeoffRun', value: 580, estimateTarget: true, reportOnly: 'game value, no period figure found; take-off distances depend mostly on pilot technique (flap setting, lift-off speed), which the sources do not state (D36)' }] },
    { source: 'S24', label: 'Service ceiling', mass: 11400 * UNIT.LB, setting: 'combat',
      points: [{ kind: 'ceiling', value: 31800 * FT }] },
    { source: 'S24', label: 'Stall (configuration not stated; taken as flaps and wheels down)', mass: 11400 * UNIT.LB,
      points: [{ kind: 'stall', flaps: 1, value: 88 * MPH }] },
  ],
  bf109g6: [
    { source: 'S6', label: 'G-6, climb-and-combat power', mass: 3200, setting: 'combat',
      points: [
        { kind: 'speed', altitude: 0, value: 495 * KMH },
        { kind: 'speed', altitude: 6500, value: 625 * KMH, calibration: 'cd0' },
      ] },
    { source: 'S6', label: 'G-6, emergency power with MW 50', mass: 3200, setting: 'boost',
      points: [{ kind: 'speed', altitude: 0, value: 570 * KMH }] },
    { source: 'S43', label: 'G-14/U4 with gondola guns, climb-and-combat power (calculated)', mass: 3501, setting: 'combat', stores: ['gondolas'],
      points: [
        { kind: 'speed', altitude: 0, value: 486 * KMH },
        { kind: 'speed', altitude: 3000, value: 548 * KMH },
        { kind: 'speed', altitude: 6000, value: 606 * KMH },
        { kind: 'speed', altitude: 9000, value: 582 * KMH },
      ] },
    { source: 'S43', label: 'G-14/U4 with gondola guns, MW 50 (calculated)', mass: 3501, setting: 'boost', stores: ['gondolas'],
      points: [
        { kind: 'speed', altitude: 0, value: 557 * KMH },
        { kind: 'speed', altitude: 3000, value: 628 * KMH },
        { kind: 'speed', altitude: 5000, value: 652 * KMH },
      ] },
    { source: 'S6', label: 'G-6, climb-and-combat power', mass: 3200, setting: 'combat',
      points: [
        { kind: 'time', altitude: 6000, value: 7 * UNIT.MIN },
        { kind: 'ceiling', value: 11500 },
      ] },
    { source: 'S6', label: 'Take-off on Startleistung 1.42 ata, take-off flaps (scripted pilot; D46)', mass: 3200, setting: 'emergency',
      points: [
        { kind: 'takeoffRun', value: 300, reportOnly: 'take-off distances depend mostly on pilot technique (flap setting, lift-off speed), which the sources do not state (D36)' },
        { kind: 'takeoff20', value: 585, reportOnly: 'take-off distances depend mostly on pilot technique (flap setting, lift-off speed), which the sources do not state (D36)' },
      ] },
    { source: 'S6', label: 'Stall, flaps and wheels down: landing speed 170 km/h ÷ 1.15 touchdown margin (D29)', mass: 3200,
      points: [{ kind: 'stall', flaps: 1, value: (170 * KMH) / TOUCHDOWN_MARGIN }] },
  ],
  fw190a8: [
    { source: 'S3', label: 'Climb-and-combat power, 2400 rpm, 1.32 ata', mass: 4300, setting: 'combat',
      points: [{ kind: 'speed', altitude: 5800, value: 614 * KMH, calibration: 'cd0' }] },
    { source: 'S3', label: 'Emergency power, 2700 rpm, 1.42 ata', mass: 4300, setting: 'emergency',
      points: [
        { kind: 'speed', altitude: 0, value: 548 * KMH },
        { kind: 'speed', altitude: 6300, value: 644 * KMH },
      ] },
    { source: 'S3', label: 'Increased boost, 1.58/1.65 ata', mass: 4300, setting: 'boost',
      points: [
        { kind: 'speed', altitude: 0, value: 578 * KMH },
        { kind: 'speed', altitude: 5500, value: 652 * KMH },
      ] },
    { source: 'S3', label: 'Climb-and-combat power', mass: 4300, setting: 'combat',
      points: [
        { kind: 'climb', altitude: 5500, value: 9.6 },
        { kind: 'ceiling', value: 9950 },
      ] },
    { source: 'S2', label: 'Time to 8 km (rating not stated; climb-and-combat assumed)', mass: 4365, setting: 'combat',
      points: [{ kind: 'time', altitude: 8000, value: 13.4 * UNIT.MIN }] },
    { source: 'S3', label: 'Take-off on concrete, Start- u. Notleistung, take-off flaps (scripted pilot; D46)', mass: 4300, setting: 'emergency',
      points: [
        { kind: 'takeoffRun', value: 430, reportOnly: 'take-off distances depend mostly on pilot technique (flap setting, lift-off speed), which the sources do not state (D36)' },
        { kind: 'takeoff20', value: 715, reportOnly: 'take-off distances depend mostly on pilot technique (flap setting, lift-off speed), which the sources do not state (D36)' },
      ] },
    { source: 'S2', label: 'Take-off (surface not stated), take-off flaps (scripted pilot; D46); S2 and S3 disagree by 20%', mass: 4365, setting: 'emergency',
      points: [
        { kind: 'takeoffRun', value: 350, reportOnly: 'take-off distances depend mostly on pilot technique (flap setting, lift-off speed), which the sources do not state (D36)' },
        { kind: 'takeoff20', value: 650, reportOnly: 'take-off distances depend mostly on pilot technique (flap setting, lift-off speed), which the sources do not state (D36)' },
      ] },
    { source: 'S2', label: 'Stall at 3.8 t, flaps and wheels down: landing speed 165 km/h ÷ 1.15 touchdown margin (D29)', mass: 3800,
      points: [{ kind: 'stall', flaps: 1, value: (165 * KMH) / TOUCHDOWN_MARGIN }] },
  ],
  p38j25: [
    { source: 'S49', label: 'P-38J 42-67869, 60 in Hg, 3,000 rpm (war emergency)', mass: 16597 * UNIT.LB, setting: 'emergency',
      points: [
        { kind: 'speed', altitude: 25800 * FT, value: 421.5 * MPH, calibration: 'cd0' },
        { kind: 'speed', altitude: 0, value: 345 * MPH },
        { kind: 'climb', altitude: 0, value: 4000 * UNIT.FPM, reportOnly: 'two Wright Field tests of P-38Js disagree by 11% on the sea-level climb at 60 in Hg (S49 4,000 ft/min, S51 3,570); the model agrees with S51 (D38)' },
        { kind: 'time', altitude: 23400 * FT, value: 6.49 * UNIT.MIN },
      ] },
    { source: 'S49', label: 'Service ceiling (rating not stated; military assumed)', mass: 16597 * UNIT.LB, setting: 'combat',
      points: [{ kind: 'ceiling', value: 40000 * FT }] },
    { source: 'S52', label: 'Climb at 10,000 ft density height, military power, 15,000 lb', mass: 15000 * UNIT.LB, setting: 'combat',
      points: [{ kind: 'climb', altitude: 10000 * FT, value: 2960 * UNIT.FPM, reportOnly: 'computed comparative figures (S52 letter): the same table gives the P-47 2,165 ft/min, where the model validated against S23 gives about 2,550 (+18%), so S52 reads low for both aircraft (D38)' }] },
    { source: 'S51', label: 'P-38J-15 43-28392, 60 in Hg, 3,000 rpm (weight not stated; 16,597 lb assumed)', mass: 16597 * UNIT.LB, setting: 'emergency',
      points: [
        { kind: 'climb', altitude: 0, value: 3570 * UNIT.FPM },
        { kind: 'speed', altitude: 24000 * FT, value: 413 * MPH },
        { kind: 'speed', altitude: 19800 * FT, value: 402.5 * MPH },
      ] },
    { source: 'S15', label: 'Stall, power off, 19,000 lb (indicated airspeed)', mass: 19000 * UNIT.LB,
      points: [
        { kind: 'stall', flaps: 0, value: 105 * MPH, reportOnly: 'the manual\'s indicated stall speeds imply a lift coefficient of 2.0 clean and 3.7 with flaps down, beyond any 1940s wing (probably airspeed-indicator error near the stall); the product owner accepted the model\'s higher figures (D39)' },
        { kind: 'stall', flaps: 1, value: 78 * MPH, reportOnly: 'as above; model figure accepted by the product owner (D39)' },
      ] },
    { source: 'S15', label: 'Lowest speed on one engine, landing gear up ("reduce power to gain directional control")', mass: 16597 * UNIT.LB, setting: 'emergency',
      points: [{ kind: 'minOneEngine', value: 130 * MPH }] },
  ],
  mosquitofb6: [
    { source: 'S13', label: 'HJ.679, F.S. gear, +18 lb, drop tanks off', mass: 20000 * UNIT.LB, setting: 'emergency',
      points: [{ kind: 'speed', altitude: 12000 * FT, value: 368 * MPH, calibration: 'cd0' }] },
    { source: 'S13', label: 'HJ.679, +18 lb, with drop tanks', mass: 20000 * UNIT.LB, setting: 'emergency', stores: ['dropTanks'],
      points: [
        { kind: 'speed', altitude: 11900 * FT, value: 363 * MPH, calibration: 'dropTankDragArea' },
        { kind: 'speed', altitude: 4700 * FT, value: 351 * MPH },
      ] },
    { source: 'S14', label: 'HX.809, F.S. gear, +18 lb (stores not stated; clean assumed)', mass: 20000 * UNIT.LB, setting: 'emergency',
      points: [{ kind: 'speed', altitude: 12500 * FT, value: 363 * MPH }] },
    { source: 'S14', label: 'HX.809, +25 lb (150 grade fuel)', mass: 20000 * UNIT.LB, setting: 'boost',
      points: [
        { kind: 'speed', altitude: 7200 * FT, value: 369 * MPH },
        { kind: 'speed', altitude: 0, value: 354 * MPH },
      ] },
    { source: 'S13', label: 'HJ.679 climb, +9 lb, 2,850 rpm, drop tanks, 21,020 lb', mass: 21020 * UNIT.LB, setting: 'combat', stores: ['dropTanks'],
      points: [
        { kind: 'climb', altitude: 10400 * FT, value: 1740 * UNIT.FPM },
        { kind: 'time', altitude: 20000 * FT, value: 12.85 * UNIT.MIN },
        { kind: 'ceiling', value: 29800 * FT },
      ] },
    { source: 'S26', label: 'Stall (Pilot\'s Notes; weight not stated, 20,000 lb assumed)', mass: 20000 * UNIT.LB,
      points: [
        { kind: 'stall', flaps: 0, value: 120 * MPH },
        { kind: 'stall', flaps: 1, value: 100 * MPH },
      ] },
  ],
  me262a1a: [
    { source: 'S18', label: 'RAE, 8,700 rpm, 14,730 lb', mass: 14730 * UNIT.LB, setting: 'combat',
      points: [
        { kind: 'speed', altitude: 0, value: 488 * MPH, calibration: 'speedLoss' },
        { kind: 'speed', altitude: 23000 * FT, value: 530 * MPH },
        { kind: 'climb', altitude: 0, value: 3300 * UNIT.FPM },
        { kind: 'climb', altitude: 15000 * FT, value: 2000 * UNIT.FPM },
      ] },
    { source: 'S30', label: 'Service ceiling, gross weight', mass: 6473, setting: 'combat',
      points: [{ kind: 'ceiling', value: 11450 }] },
    { source: 'S47', label: 'Stall, full fuel, wheels and flaps down, slats open', mass: 6474,
      points: [{ kind: 'stall', flaps: 1, value: 202 * KMH }] },
    { source: 'S47', label: 'Minimum single-engine speed ("turn only towards the good engine below this")', mass: 14730 * UNIT.LB, setting: 'combat',
      points: [{ kind: 'vmc', value: 260 * KMH }] },
    { source: 'S47', label: 'Speed on one engine, 450-500 km/h (height and weight not stated; 3 km and the RAE weight taken)', mass: 14730 * UNIT.LB, setting: 'combat',
      points: [{ kind: 'oneEngineSpeed', altitude: 3000, value: 475 * KMH, reportOnly: 'S47 gives a band, 450-500 km/h, without height or weight; the model gives about 460 km/h at 1 km and less higher up at the RAE weight (D38)' }] },
  ],
};
