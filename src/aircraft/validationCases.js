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
    { source: 'S6', label: 'Take-off on Startleistung 1.42 ata, half flaps (scripted pilot)', mass: 3200, setting: 'emergency',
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
    { source: 'S3', label: 'Take-off on concrete, Start- u. Notleistung, half flaps (scripted pilot)', mass: 4300, setting: 'emergency',
      points: [
        { kind: 'takeoffRun', value: 430, reportOnly: 'take-off distances depend mostly on pilot technique (flap setting, lift-off speed), which the sources do not state (D36)' },
        { kind: 'takeoff20', value: 715, reportOnly: 'take-off distances depend mostly on pilot technique (flap setting, lift-off speed), which the sources do not state (D36)' },
      ] },
    { source: 'S2', label: 'Take-off (surface not stated), half flaps (scripted pilot); S2 and S3 disagree by 20%', mass: 4365, setting: 'emergency',
      points: [
        { kind: 'takeoffRun', value: 350, reportOnly: 'take-off distances depend mostly on pilot technique (flap setting, lift-off speed), which the sources do not state (D36)' },
        { kind: 'takeoff20', value: 650, reportOnly: 'take-off distances depend mostly on pilot technique (flap setting, lift-off speed), which the sources do not state (D36)' },
      ] },
    { source: 'S2', label: 'Stall at 3.8 t, flaps and wheels down: landing speed 165 km/h ÷ 1.15 touchdown margin (D29)', mass: 3800,
      points: [{ kind: 'stall', flaps: 1, value: (165 * KMH) / TOUCHDOWN_MARGIN }] },
  ],
};
