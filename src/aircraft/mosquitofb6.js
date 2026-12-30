// de Havilland Mosquito FB Mk VI (two Rolls-Royce Merlin 25, two-speed single-stage superchargers).
// Figures: docs/AIRCRAFT_DATA.md, "de Havilland Mosquito FB Mk VI (Merlin 25)".
// Engine power against height comes from the Rolls-Royce chart for the Merlin 24/25 (S53), drawn
// with 400 mph ram. The model adds ram itself, so the chart's heights are moved to the pressure
// height the supercharger feels at 400 mph with the chart's 80% ram recovery (scratch calculation
// recorded in D38): chart 0 ft → -1,229 m, 6,200 ft → 663 m, 8,000 ft → 1,213 m, 9,300 ft → 1,610 m,
// 13,500 ft → 2,892 m.

import { UNIT } from '../core/units.js';
import { sourced, estimate, calibrated } from './common.js';
import { CALIBRATION } from './calibration.js';

const HP = UNIT.HP;
const FT = UNIT.FT;
const CAL = CALIBRATION.mosquitofb6;
const TWIN = 'Typical radius of gyration for twin-engine propeller aircraft, engines out on the wing (Roskam, Airplane Design Part V)';
const BOOST = (lb) => 101325 + lb * UNIT.PSI; // RAF boost is gauge, above one standard atmosphere
const CHART = 'Merlin 24/25 altitude performance at 3,000 rpm (S53); heights moved from the chart\'s 400 mph ram to static';

export const mosquitofb6 = {
  id: 'mosquitofb6',
  name: 'de Havilland Mosquito FB Mk VI',
  side: 'Allied',
  nation: 'GB',
  mass: {
    reference: sourced(20000 * UNIT.LB, 'S13', 'Mean weight of the level-speed trials'),
    empty: sourced(14300 * UNIT.LB, 'S26', 'B Mk XVI specification (close variant)'),
    fuel: sourced(453 * UNIT.IMPGAL / UNIT.LITRE * 0.72, 'S26', '453 imp gal in the main tanks at 0.72 kg/l'),
  },
  dimensions: {
    span: sourced(16.51, 'S26'),
    length: sourced(41 * FT + 2 * UNIT.IN, 'S26', 'FB VI length over guns 41 ft 2 in'),
    wingArea: sourced(454 * UNIT.SQFT, 'S26'),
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
    clMax: estimate(1.3, 'Thick wooden wing with large nacelles, clean; checked against the Pilot\'s Notes 120 mph stall (S26)'),
    cd0: calibrated(CAL.cd0, 'S13: 368 mph at 12,000 ft, F.S. gear, +18 lb, drop tanks off'),
  },
  flaps: {
    maxAngle: sourced(45 * UNIT.DEG, 'S57', '"The maximum flap angle is 45° although the gauge is marked up to 70°"'),
    takeoffAngle: sourced(15 * UNIT.DEG, 'S57', 'Take-off with "flaps up or 15° down"'),
    speedLimits: sourced([[25 * UNIT.DEG, 175 * UNIT.KT], [45 * UNIT.DEG, 130 * UNIT.KT]], 'S57', 'Limitations: flaps not more than 25° down 175 knots; flaps fully down 130 knots'),
  },
  engine: {
    name: 'Rolls-Royce Merlin 25',
    reduction: sourced(0.42, 'S53', 'Propeller reduction gear 0.42:1'),
    sfc: estimate(0.32 / 3.6e6, 'Fuel use 0.32 kg/kWh at high power; not found'),
    ratings: {
      combat: {
        rpm: sourced(2850, 'S12', 'Maximum climbing, 1 hour'),
        boost: sourced(BOOST(9), 'S12', '+9 lb/sq in'),
        power: estimate([[-1229, 1109 * HP], [2801, 1200 * HP], [3717, 1050 * HP], [5183, 1066 * HP]],
          'Power at +9 lb and 2,850 rpm is not on the chart (S53): taken as 0.72 × the +18 lb power where the boost is held (absolute boost pressure ratio 24.0/33.0), and 0.95 × the full-throttle lines (rpm ratio); M.S. gear to 13,200 ft, F.S. above 16,200 ft (chart heights)'),
      },
      emergency: {
        rpm: sourced(3000, 'S12', 'Combat, 5 minutes'),
        boost: sourced(BOOST(18), 'S12', '+18 lb/sq in (100 octane)'),
        power: sourced([[-1229, 1540 * HP], [663, 1600 * HP], [1610, 1450 * HP], [2892, 1480 * HP]], 'S53', `${CHART}: M.S. gear +18 lb to 6,200 ft, its full-throttle line to the gear change at 9,300 ft, F.S. gear +18 lb to 13,500 ft`),
        limit: { runSeconds: sourced(300, 'S12', 'Combat, 5 minutes limit') },
      },
      boost: {
        rpm: sourced(3000, 'S12'),
        boost: sourced(BOOST(25), 'S12', '+25 lb/sq in (150 grade fuel)'),
        power: sourced([[-1229, 1950 * HP], [-161, 1760 * HP], [1213, 1800 * HP]], 'S53', `${CHART}: M.S. gear +25 lb only at sea level, its full-throttle line to the gear change near 3,500 ft, F.S. gear +25 lb to 8,000 ft`),
        limit: { runSeconds: sourced(300, 'S12', 'Combat, 5 minutes limit') },
      },
    },
  },
  nacelles: {
    lateral: estimate(2.6, 'Propeller hubs either side of the centre line, m; not found'),
    forward: estimate(1.6, 'Propeller hubs ahead of the centre of gravity, m; not found'),
    rotation: estimate([1, 1], 'Both propellers turn the same way, clockwise from behind like other Merlins; Mosquito handed propellers not found'),
  },
  propeller: {
    diameter: estimate(12.5 * FT, 'de Havilland Hydromatic three-blade propeller; diameter not found in the sources read'),
    blades: sourced(3, 'S26'),
  },
  fuselage: {
    sideArea: estimate(12, 'Side area of the fuselage and nacelles, m²: about 0.55 × length × depth; not found'),
    centre: estimate(0.08, 'Centre of that side area, as a fraction of length ahead of the centre of gravity (long nose)'),
  },
  slipstream: {
    wingShare: estimate(0.3, 'Share of each half-wing in its propeller\'s slipstream: about the disc diameter over the half span, less the nacelle'),
    tailShare: estimate(0.15, 'The tailplane sits behind the fuselage, mostly outside the two slipstreams'),
    swirlShare: estimate(0, 'The fin stands on the centre line, outside both propellers\' slipstreams (hubs 2.6 m out), so their swirl does not reach it; the shared figure is for a propeller on the nose (D40)'),
  },
  gear: {
    tailwheel: sourced('castor', 'S26', 'Castoring tailwheel: the prototype\'s jammed and failed to castor; a Dowty castoring unit was fitted from mid-1941. Steered on the ground with the differential brakes'),
    castorGrip: estimate(0.3, 'Castoring tailwheel with a centring spring or swivel friction, resisting sideways movement with 30% of a tyre\'s grip: enough for the rudder to hold the take-off swing, as in the prototype\'s "straightforward and easy" first take-off (S26). With none, the propellers\' torque swung it 68° (D42)'),
    cgHeight: estimate(1.9, 'Centre of gravity above the main-wheel contact, m; not found'),
    track: estimate(5.0, 'Main wheels under the engine nacelles; not found'),
  },
  compressibility: { mcrit: estimate(0.72, 'Critical Mach number not found; thick wooden wing, typical figure') },
  structure: {
    breakPositive: estimate(9, 'Fighter-bomber design load about 6 g × 1.5; not found'),
    breakNegative: estimate(-4.5, 'Negative design load about -3 g × 1.5; not found'),
  },
  stores: {
    dropTanks: {
      mass: estimate(2 * 50 * UNIT.IMPGAL / UNIT.LITRE * 0.72 + 2 * 30, 'Two 50 imp gal drop tanks, full, plus about 30 kg each empty'),
      dragArea: calibrated(CAL.dropTankDragArea, 'S13: 363 mph with drop tanks against 368 mph without, F.S. gear'),
    },
  },
};
