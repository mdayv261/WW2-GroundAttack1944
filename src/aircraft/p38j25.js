// Lockheed P-38J-25 Lightning (two turbocharged Allison V-1710-89/91, counter-rotating propellers,
// dive-recovery flaps, boosted ailerons), D17. Figures: docs/AIRCRAFT_DATA.md, "Lockheed P-38J Lightning".

import { UNIT } from '../core/units.js';
import { sourced, estimate, calibrated } from './common.js';
import { CALIBRATION } from './calibration.js';

const HP = UNIT.HP;
const FT = UNIT.FT;
const CAL = CALIBRATION.p38j25;
const TWIN = 'Typical radius of gyration for twin-engine propeller aircraft, engines out on the wing (Roskam, Airplane Design Part V)';

export const p38j25 = {
  id: 'p38j25',
  name: 'Lockheed P-38J-25 Lightning',
  side: 'Allied',
  nation: 'US',
  mass: {
    reference: sourced(16597 * UNIT.LB, 'S49', 'Average combat weight: full oil, 300 gal fuel, armament and ammunition'),
    empty: sourced(12800 * UNIT.LB, 'S25', 'P-38L specification'),
    fuel: sourced(300 * UNIT.USGAL / UNIT.LITRE * 0.72, 'S49', '300 US gallons at 0.72 kg/l'),
  },
  dimensions: {
    span: sourced(15.8, 'S16'),
    length: sourced(11.53, 'S25'),
    wingArea: sourced(327.5 * UNIT.SQFT, 'S15'),
  },
  radiusOfGyration: {
    roll: estimate(0.32, `${TWIN}, × span`),
    pitch: estimate(0.32, `${TWIN}, × length`),
    yaw: estimate(0.42, `${TWIN}, × (span + length)/2`),
  },
  tail: {
    horizontalIncidence: calibrated(CAL.tailIncidence, 'Rigging (D46): the tailplane setting at which level flight at 350 km/h indicated, 3,000 m, needs no elevator trim'),
    verticalVolume: estimate(0.07, 'Vertical tail volume coefficient typical of twin-engine aircraft (Raymer, Aircraft Design: A Conceptual Approach, table of tail volume coefficients: 0.07, against 0.04 for single-engine aircraft); larger fins so the aircraft can be held straight on one engine'),
  },
  wing: {
    clMax: estimate(1.55, 'Clean maximum lift of a NACA 230-series wing; the manual\'s indicated stall speeds imply 2.0, beyond any 1940s wing (airspeed-indicator error near the stall; see the validation report)'),
    cd0: calibrated(CAL.cd0, 'S49: 421.5 mph at 25,800 ft, 60 in Hg, 16,597 lb'),
  },
  flaps: {
    maxAngle: estimate(50 * UNIT.DEG, 'Fowler flaps; fully-down angle not given in S15 (positions only)'),
    takeoffAngle: estimate(25 * UNIT.DEG, 'S15: the "maneuver" position, about half flaps, used for take-off with drop tanks; half of the estimated full angle'),
    speedLimits: sourced([[25 * UNIT.DEG, 250 * UNIT.MPH], [50 * UNIT.DEG, 150 * UNIT.MPH]], 'S15', '"Don\'t lower full flaps at airspeeds over 150 mph IAS, or maneuver flaps over 250 mph IAS"; the angles are estimates (maneuver flaps about half)'),
    clMaxAdd: estimate(1.0, 'Fowler flaps fully down: about twice the lift gain of a split flap'),
    clAdd: estimate(0.6, 'Fowler flaps add area as well as camber'),
  },
  engine: {
    name: 'Allison V-1710-89/91',
    reduction: estimate(0.5, 'Allison F-series spur reduction gear, 2:1; ratio not found in the sources read'),
    sfc: estimate(0.33 / 3.6e6, 'Fuel use 0.33 kg/kWh for a turbocharged engine at high power; not found'),
    lapse: estimate(1.0, 'Exhaust-driven turbocharger: above its critical height power falls in proportion to air density'),
    ratings: {
      combat: {
        rpm: sourced(3000, 'S25'),
        boost: sourced(54 * UNIT.INHG, 'S25', 'Military power 54 in Hg'),
        power: sourced([[0, 1425 * HP], [7620, 1425 * HP]], 'S25', 'Military 1,425 hp held by the turbocharger to 25,000 ft (P-38L rating; the J\'s -89/91 ratings not found)'),
      },
      emergency: {
        rpm: sourced(3000, 'S49'),
        boost: sourced(60 * UNIT.INHG, 'S49', 'War emergency 60 in Hg'),
        power: [
          sourced([3048, 1520 * HP], 'S50', 'Measured 1,520 bhp at 10,000 ft and 60 in Hg; taken as held down to sea level'),
          sourced([23400 * FT, 1500 * HP], 'S49', 'Critical height 23,400 ft in the climb at 60 in Hg (S49); 1,500 bhp at critical height (S50)'),
        ],
        limit: { runSeconds: estimate(300, 'US war emergency power, 5 minutes; the J\'s limit not found') },
      },
    },
  },
  nacelles: {
    lateral: estimate(2.4, 'Propeller hubs either side of the centre line, m; boom spacing not found'),
    forward: estimate(2.0, 'Propeller hubs ahead of the centre of gravity, m; not found'),
    rotation: sourced([-1, 1], 'S15', 'Left propeller anticlockwise, right clockwise from the cockpit (outward at the top); S16 agrees'),
  },
  propeller: {
    diameter: estimate(11.5 * FT, 'Curtiss Electric three-blade propeller; diameter not found in the sources read'),
    blades: estimate(3, 'Three-blade propellers on every P-38 test on the archive site (P-38G, S50 series); J not stated'),
  },
  fuselage: {
    sideArea: estimate(14, 'Side area of the central nacelle and the two booms, m²: from the length and depth by eye; not found'),
    centre: estimate(-0.05, 'Centre of that side area, as a fraction of length ahead of the centre of gravity: the booms put it slightly behind'),
  },
  slipstream: {
    wingShare: estimate(0.3, 'Share of each half-wing in its propeller\'s slipstream: about the disc diameter over the half span, less the nacelle'),
    tailShare: estimate(0.15, 'The tailplane spans between the booms, mostly outside the two slipstreams'),
    finShare: estimate(0.9, 'Each fin stands directly behind its propeller: with one engine stopped, the live engine\'s slipstream washes its fin (the model\'s single fin takes the mean of the two slipstreams)'),
  },
  gear: {
    layout: sourced('nosewheel', 'S25', 'Tricycle undercarriage'),
    tailwheel: estimate('castor', 'Nosewheel castoring; steered with differential brakes; not found'),
    mainRake: estimate(12 * UNIT.DEG, 'Main wheels behind the centre of gravity, as an angle seen from the side; not found'),
    noseArm: estimate(0.3, 'Nosewheel ahead of the centre of gravity, as a fraction of length; not found'),
    threePoint: estimate(0, 'A tricycle aircraft stands level'),
    cgHeight: estimate(2.0, 'Centre of gravity above the main-wheel contact, m: enough for the 11 ft 6 in propellers to clear the ground with the thrust line at the centre of gravity; not found'),
    track: estimate(4.8, 'Main wheels in the booms, about twice the propeller-hub offset; not found'),
  },
  compressibility: {
    mcrit: estimate(0.68, 'The P-38 met compressibility in dives earlier than the single-engine fighters; NACA tunnel tests ran to Mach 0.74 (S25); exact figure not found'),
    diveFlapRelief: estimate(0.8, 'Share of the compressibility nose-down tuck removed by the J-25\'s dive-recovery flaps (S25, S16)'),
    diveFlapDrag: estimate(0.012, 'Drag coefficient of the extended dive-recovery flaps, on wing area'),
  },
  structure: {
    breakPositive: estimate(11, 'US fighter design load factor about 7.33 g × 1.5; not found for the P-38'),
    breakNegative: estimate(-4.5, 'US fighter negative design load about -3 g × 1.5; not found for the P-38'),
  },
};
