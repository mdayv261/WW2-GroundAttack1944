// Messerschmitt Me 262 A-1a (two Junkers Jumo 004 B turbojets), flown as an interceptor (D9).
// Figures: docs/AIRCRAFT_DATA.md, "Messerschmitt Me 262 A-1a". Jet engine model: src/physics/jet.js.

import { UNIT } from '../core/units.js';
import { sourced, estimate, calibrated } from './common.js';
import { CALIBRATION } from './calibration.js';

const KMH = UNIT.KMH;
const MPH = UNIT.MPH;
const CAL = CALIBRATION.me262a1a;
const LB_PER_LBF_HOUR = UNIT.LB / (UNIT.LBF * 3600); // specific fuel consumption, to kg per N per s

export const me262a1a = {
  id: 'me262a1a',
  name: 'Messerschmitt Me 262 A-1a',
  side: 'German',
  nation: 'DE',
  mass: {
    reference: sourced(14730 * UNIT.LB, 'S18', 'RAE all-up weight, without ammunition'),
    empty: sourced(11120 * UNIT.LB, 'S18', 'Weight with tanks empty'),
    fuel: estimate(2479 * 0.83, 'S47 internal fuel 2,479 l of J2 at an estimated 0.83 kg/l'),
  },
  dimensions: {
    span: sourced(12.5, 'S47', '41 ft; NASM 12.5 m (S19)'),
    length: sourced(10.59, 'S47'),
    wingArea: sourced(226 * UNIT.SQFT, 'S18'),
  },
  radiusOfGyration: {
    roll: estimate(0.3, 'Engines under the wing: between the single-engine and twin-engine typical values (Roskam, Airplane Design Part V), × span'),
    pitch: estimate(0.35, 'Typical value for a jet fighter (Roskam), × length'),
    yaw: estimate(0.42, 'Typical value with engines out on the wing (Roskam), × (span + length)/2'),
  },
  tail: {
    horizontalIncidence: calibrated(CAL.tailIncidence, 'Rigging (D46): the tailplane setting at which level flight at 8,400 rpm (S47 maximum continuous), 3,000 m, needs no elevator trim'),
    verticalVolume: estimate(0.07, 'Vertical tail volume coefficient typical of twin-engine aircraft and jet fighters (Raymer, Aircraft Design: A Conceptual Approach, table of tail volume coefficients: 0.07, against 0.04 for single-engine aircraft); larger fins so the aircraft can be held straight on one engine'),
  },
  wing: {
    clMax: estimate(1.1, 'Thin wing with 18.5° sweep (S30), slats closed'),
    cd0: sourced(66 / (0.5 * 0.0023769 * 100 * 100 * 226), 'S18', 'Profile drag measured in flight: 66 lb at 100 ft/s (Table II gives the 66.3 lb estimate), on 226 sq ft'),
  },
  slats: {
    clMaxAdd: estimate(0.3, 'Typical gain in maximum lift from automatic leading-edge slats'),
    openCl: sourced(0.66, 'S47', 'Opening at 300 km/h in a glide (S47) at the 6,474 kg normal weight: wing lift coefficient 0.66. The same lift coefficient gives S47\'s 450 km/h in a turn at about 2.2 g'),
  },
  flaps: {
    maxAngle: sourced(50 * UNIT.DEG, 'S47', 'Flap gradations 0-50° marked on the flap'),
    takeoffAngle: sourced(20 * UNIT.DEG, 'S47', '"the 20 degree position used for take-off"'),
    speedLimits: estimate([[20 * UNIT.DEG, 529 * UNIT.KMH], [50 * UNIT.DEG, 380 * UNIT.KMH]], 'S48 (game website, D13): take-off flaps 529 km/h, landing 380 km/h IAS. S47 gives no flap limit (undercarriage 400 km/h)'),
    clMaxAdd: estimate(0.3, 'Inboard flaps between the nacelles and the fuselage; smaller gain than a full-span flap. With the slats, gives about 195 km/h at full weight against S47\'s 202 km/h'),
    clAdd: estimate(0.25, 'Inboard flaps only'),
  },
  coolingDrag: estimate(0, 'No radiator or cowl flaps'),
  pitchRigging: {
    rpm: sourced(8400, 'S47', 'Maximum continuous (90%), taken as the cruise setting: S47 gives no separate cruise rpm (cruising speed 750 km/h). Level flight at this rpm at the rigging height'),
  },
  engine: {
    type: 'jet',
    name: 'Junkers Jumo 004 B',
    staticThrust: sourced(1980 * UNIT.LBF, 'S33', '1,980 lbf at 8,700 rpm; RAE nominal 2,000 lb (S18)'),
    maxRpm: sourced(8700, 'S18', 'Take-off and military: 8,700 rpm (S47)'),
    continuousRpm: sourced(8400, 'S47', 'Maximum continuous'),
    idleRpm: estimate(3000, 'Idle not found; S47 taxis at 4,000-6,000 rpm, so idle lies below 4,000'),
    rpmExponent: estimate(3.5, 'Turbojet thrust rises about as rpm to the power 3-4 near full speed'),
    heightLaw: {
      climb: { n: sourced(1.4, 'S18', 'Thrust ∝ pressure / temperature^n, n = 1.4 in the climb'), speed: sourced(290 * MPH, 'S18', 'Climb at 290 mph mean true speed') },
      top: { n: sourced(2, 'S18', 'n = 2 at top speed'), speed: sourced(530 * MPH, 'S18', 'Top speed about 530 mph (Fig. 1)') },
    },
    speedLoss: calibrated(CAL.speedLoss, 'S18: 488 mph at sea level (Fig. 1), with the sourced drag (66 lb at 100 ft/s)'),
    tsfc: estimate(1.5 * LB_PER_LBF_HOUR, 'About 1.5 lb of fuel per lb of thrust per hour: S47\'s 45-50 minutes low down on the 2,479 l of internal fuel at near-full thrust'),
    accelRate: estimate([[0, 300], [4000, 300], [6000, 450], [7000, 700], [8700, 700]], 'Fastest spool-up, rpm per second, by rpm: idle to full in about 13 s, slowest low down ("sluggish throttle response", S33; "open very slowly to 7,000 rpm", S47)'),
    decelRate: estimate(1000, 'Spool-down rate, rpm per second'),
    surge: {
      belowRpm: sourced(7000, 'S47', 'Opening the throttles too fast up to 7,000 rpm risks a compressor stall'),
      margin: estimate(1500, 'Compressor stall when the throttle asks for more than 1,500 rpm above the engine\'s speed'),
      thrustFactor: estimate(0.3, 'Thrust left during a compressor stall'),
      rpmLoss: estimate(200, 'Engine speed lost per second while stalled'),
    },
    minStableRpm: estimate([[0, 1800], [4000, 2300], [8000, 4500], [11000, 6000]], 'Lowest rpm at which the engine keeps burning, by height (m): rises high up, where the injection pressure is insufficient (S47); values not found'),
    restart: {
      ceiling: sourced(4000, 'S47', 'Do not start above 4 km'),
      speed: sourced(300 * KMH, 'S47', 'Reduce airspeed to 300 km/h'),
      maxSpeed: estimate(340 * KMH, 'Highest indicated airspeed allowed for a relight: S47\'s 300 km/h with a margin'),
    },
    windmillRpm: estimate(2000 / (300 * KMH), 'Windmilling speed: about 2,000 rpm at 300 km/h'),
    lightRpm: estimate(2500, 'Speed at which the engine lights and runs up on its own; above the lowest stable speed up to the 4 km relight limit'),
    starterRate: estimate(100, 'Riedel starter motor, rpm per second: about 25 s from rest to light-up'),
    egt: {
      idle: estimate(350, 'Exhaust temperature at idle, °C'),
      full: estimate(600, 'Exhaust temperature at full rpm, °C, just inside the 650 °C limit (S47)'),
      limit: sourced(650, 'S47', 'Exhaust temperature limit 650 °C'),
      burnOut: estimate(750, 'Temperature at which the turbine blades fail within seconds, °C'),
      burnOutTime: estimate(3, 'Seconds above the burn-out temperature before the turbine fails'),
      surgeRise: estimate(80, 'Exhaust temperature rise in a compressor stall, °C per second'),
      lag: estimate(2, 'Time constant of the exhaust temperature, s'),
    },
    stoppedDragArea: estimate(0.1, 'Drag area of a stopped, windmilling Jumo 004 (m²): intake blocked by the slowly turning compressor'),
  },
  fuselage: {
    sideArea: estimate(11, 'Side area of the fuselage and the two engine nacelles, m²: about 0.5 × length × depth plus the nacelles; not found'),
    centre: estimate(0.1, 'Centre of that side area, as a fraction of length ahead of the centre of gravity (nose and nacelle intakes ahead)'),
  },
  nacelles: {
    lateral: estimate(2.0, 'Engine centre lines either side of the fuselage, m; not found'),
    forward: estimate(0.3, 'Engine thrust line ahead of the centre of gravity, m'),
    below: estimate(0.5, 'Engines hang below the wing: thrust line below the centre of gravity, m'),
    rotation: sourced([0, 0], 'S18', 'Jet engines: no propeller'),
  },
  gear: {
    layout: sourced('nosewheel', 'S30', 'Retractable tricycle undercarriage from the V6 onwards'),
    tailwheel: sourced('castor', 'S47', 'Rudder ineffective on the ground: steer with the brakes'),
    mainRake: estimate(12 * UNIT.DEG, 'Main wheels behind the centre of gravity, as an angle seen from the side; not found'),
    noseArm: estimate(0.3, 'Nosewheel ahead of the centre of gravity, as a fraction of length; not found'),
    threePoint: estimate(0, 'A tricycle aircraft stands about level'),
    cgHeight: estimate(1.5, 'Centre of gravity above the main-wheel contact, m; not found'),
    track: estimate(3.5, 'Main-wheel track, m; not found'),
    retractTime: estimate(8, 'Seconds to raise or lower the undercarriage; not found'),
  },
  hasRudderTrim: sourced(true, 'S47', 'Rudder tab adjustable in flight'),
  compressibility: { mcrit: estimate(0.8, 'Drag rise and tuck from Mach 0.8: usable to Mach 0.82, severe control problems near 0.86 (S30); controls lose effect at 950-1,000 km/h (S47)') },
  structure: {
    breakPositive: estimate(10.5, 'German design load about 7 g × 1.5; not found for the Me 262'),
    breakNegative: estimate(-4.5, 'Negative design load about -3 g × 1.5; not found'),
  },
  gearSpeedLimit: sourced(400 * KMH, 'S47', 'Do not lower the undercarriage above 400 km/h'),
};
