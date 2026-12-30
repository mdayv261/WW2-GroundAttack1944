// Helpers and shared estimates for the aircraft data files.
//
// Every number in an aircraft file is wrapped, so its origin is always visible and testable
// (tests/aircraftFiles.test.js):
//   sourced(value, 'S4')             a figure from docs/AIRCRAFT_DATA.md source S4
//   estimate(value, 'reason')        no source; the reason says how it was chosen
//   calibrated(value, 'fitted to')   fitted by scripts/calibrate.mjs to one sourced figure
// Values are SI. unwrap() turns a data file into plain numbers for the physics.

import { UNIT } from '../core/units.js';

export const sourced = (value, source, note = '') => ({ value, source, kind: 'sourced', note });
export const estimate = (value, reason) => ({ value, reason, kind: 'estimate' });
export const calibrated = (value, fittedTo) => ({ value, fittedTo, kind: 'calibrated' });

const isWrapped = (x) => x !== null && typeof x === 'object' && 'kind' in x && 'value' in x;

/** Replace every wrapped leaf with its plain value, recursively. */
export function unwrap(x) {
  if (isWrapped(x)) return unwrap(x.value);
  if (Array.isArray(x)) return x.map(unwrap);
  if (x !== null && typeof x === 'object') {
    return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, unwrap(v)]));
  }
  return x;
}

/** Visit every wrapped leaf and every bare number (for the data-file test). */
export function walk(x, visit, path = '') {
  if (isWrapped(x)) return visit(x, path);
  if (Array.isArray(x)) return x.forEach((v, i) => walk(v, visit, `${path}[${i}]`));
  if (x !== null && typeof x === 'object') {
    return Object.entries(x).forEach(([k, v]) => walk(v, visit, path ? `${path}.${k}` : k));
  }
  if (typeof x === 'number') visit(x, path);
  return undefined;
}

const ROSKAM = 'Typical radius of gyration for single-engine propeller aircraft (Roskam, Airplane Design Part V)';
const SHAPE = 'Typical value for WWII single-engine fighters; no type-specific source found';

/** Estimates shared by all four Phase 1 aircraft. Each aircraft file may override any of them. */
export const SHARED = {
  // Moments of inertia from mass and size: I = m (k × dimension / 2)².
  radiusOfGyration: {
    roll: estimate(0.25, `${ROSKAM}, × span`),
    pitch: estimate(0.38, `${ROSKAM}, × length`),
    yaw: estimate(0.39, `${ROSKAM}, × (span + length)/2`),
  },
  wing: {
    oswald: estimate(0.67, 'Span efficiency including the extra profile drag that comes with lift: about 0.8 for the wing alone, lower for a complete aircraft at climb speeds. Re-set from 0.72 to 0.67 when the trim solver began to follow the downwash at the tail and the static margin was lowered (D46): it keeps the independent climb checks within tolerance without fitting them'),
    liftCentroid: estimate(0.42, 'Spanwise centre of lift of each half wing, as a fraction of the half span (near-elliptic loading, 4/3π)'),
    acBehindCg: estimate(0.03, 'Wing aerodynamic centre this fraction of the mean chord behind the centre of gravity; sets the static margin with the tail'),
    incidence: estimate(1.5 * UNIT.DEG, SHAPE),
    alpha0: estimate(-1.5 * UNIT.DEG, 'Zero-lift angle of a cambered NACA 230-series section'),
    clMinRatio: estimate(0.8, 'Negative maximum lift as a fraction of positive (cambered section)'),
    dihedral: estimate(5 * UNIT.DEG, SHAPE),
    sectionSlope: estimate(2 * Math.PI * 0.95, 'Thin-aerofoil slope 2π reduced 5% for thickness and boundary layer'),
  },
  tail: {
    horizontalVolume: estimate(0.5, `Horizontal tail volume coefficient; ${SHAPE}`),
    verticalVolume: estimate(0.045, `Vertical tail volume coefficient; ${SHAPE}`),
    horizontalArm: estimate(0.5, 'Tailplane centre behind the centre of gravity, as a fraction of fuselage length'),
    verticalArm: estimate(0.52, 'Fin centre behind the centre of gravity, as a fraction of fuselage length'),
    finHeight: estimate(0.9, 'Fin centre of pressure above the thrust line, m'),
    horizontalAspect: estimate(4.5, SHAPE),
    verticalAspect: estimate(1.6, SHAPE),
    horizontalIncidence: estimate(-1 * UNIT.DEG, SHAPE),
    clMax: estimate(1.1, 'Symmetrical tail section maximum lift'),
  },
  controls: {
    elevator: estimate(9 * UNIT.DEG, 'Full elevator as an equivalent tailplane angle: about 20° deflection × 0.45 effectiveness; enough to stall the wing power-off, as in the real aircraft. Reduced from 13° with the static margin (D46), so full back stick takes the wing just past the stall as before rather than deep beyond it'),
    aileron: estimate(5 * UNIT.DEG, 'Full aileron as an equivalent wing angle: about 15° deflection × 0.35 effectiveness'),
    rudder: estimate(10 * UNIT.DEG, 'Full rudder as an equivalent fin angle: about 25° deflection × 0.4 effectiveness'),
    trim: estimate(0.43, 'Elevator trim range as a fraction of full elevator: ±3.9° of tailplane angle, as before the elevator was reduced (D46); covers the Me 262 stabiliser settings S47 gives for take-off (0° to +3°)'),
    rudderTrim: estimate(0.25, 'Rudder trim range as a fraction of full rudder'),
    flapRate: estimate(0.25, 'Flap travel per second (full travel in about 4 s)'),
  },
  fuselagePitch: estimate(0.75, 'Nose-up pitching moment coefficient per radian of angle of attack from the fuselage, engine cowling and nacelles (Munk moment and the propeller\'s normal force), on wing area and mean chord. Not modelled as lifting bodies, so set to bring the stick-fixed static margin to about 10% of the chord, typical of WWII fighters (the NACA flight tests of the P-47D-30, S17, found it close to neutral with power on at 26-29% MAC) (D46)'),
  // Flap overspeed damage (D47), the product owner's choices: up to `margin` over the limit only a
  // warning; beyond it damage builds, faster the further over; the flaps jam, then one tears away.
  flapDamage: {
    margin: estimate(0.05, 'Fraction over the flap limit speed before damage starts (product owner\'s choice, D47): a typical structural margin'),
    buildSeconds: estimate(2, 'Seconds from no damage to a flap torn away at 10% over the limit (product owner\'s choice, D47); faster further over'),
    jamAt: estimate(0.4, 'Damage level (0..1) at which the bent flaps jam and stop answering the lever'),
    tornDrag: estimate(0.01, 'Extra drag coefficient (on wing area) of the torn flap structure and the open flap bay'),
  },
  // Pitch rigging (D46): each aircraft's tailplane is set so it flies level hands-off with the elevator
  // trim at 0° in cruise. Propeller aircraft: the D27 rigging speed (350 km/h indicated) in level flight at
  // this height. The Me 262 overrides it with its cruise rpm.
  pitchRigging: {
    ias: estimate(350 / 3.6, 'Typical cruise, indicated (m/s): the same speed as the aileron rigging tab (D27)'),
    height: estimate(3000, 'Typical cruising height (m) for the rigging check'),
  },
  flaps: {
    leverStep: estimate(10 * UNIT.DEG, 'Each press of the flap key or button moves the flaps this far (product owner\'s choice, D48); the last step reaches the full angle'),
    fixedPositions: estimate(false, 'Flaps set in steps (leverStep); true for an aircraft whose flaps had only up, take-off and landing positions'),
    clMaxAdd: estimate(0.6, 'Extra maximum lift from split or plain landing flaps, fully down'),
    clAdd: estimate(0.4, 'Extra lift at a given angle from landing flaps, fully down'),
    cd: estimate(0.045, 'Drag coefficient of landing flaps fully down, on wing area'),
  },
  gearDrag: estimate(0.015, 'Drag coefficient of the lowered undercarriage, on wing area'),
  gear: {
    cgHeight: estimate(1.6, 'Centre of gravity above the main-wheel contact, m; Undercarriage geometry not found; typical of a WWII single-engine tailwheel fighter'),
    mainRake: estimate(17 * UNIT.DEG, 'Main wheels ahead of the centre of gravity, as an angle seen from the side; Undercarriage geometry not found; typical of a WWII single-engine tailwheel fighter'),
    tailArm: estimate(0.43, 'Tailwheel behind the centre of gravity, as a fraction of fuselage length; Undercarriage geometry not found; typical of a WWII single-engine tailwheel fighter'),
    threePoint: estimate(12 * UNIT.DEG, 'Nose-up attitude standing on all three wheels; Undercarriage geometry not found; typical of a WWII single-engine tailwheel fighter'),
    track: estimate(3.5, 'Main-wheel track, m; set per aircraft where a source gives it'),
    staticStroke: estimate(0.12, 'Leg and tyre compression under the aircraft\'s static weight, m'),
    damping: estimate(0.5, 'Leg damping as a fraction of critical'),
    retractTime: estimate(8, 'Seconds to raise or lower the undercarriage; not found'),
    maxSink: estimate(3, 'Touchdown sink rate (m/s) the undercarriage takes without collapsing; S29 says the Fw 190 took 4.5 m/s, double the usual requirement'),
    layout: estimate('tailwheel', 'Tailwheel or nosewheel (tricycle) undercarriage; set per aircraft'),
    tailwheel: estimate('steerable', 'Tailwheel steered with the rudder (locked or steerable types); castoring where a source says so'),
    steerAngle: estimate(15 * UNIT.DEG, 'Tailwheel steering angle at full rudder'),
    castorGrip: estimate(0, 'Sideways grip of a castoring tail or nose wheel, as a share of full grip: a free castor gives none; set per aircraft where a centring spring or friction is assumed (D42)'),
    brakeFriction: estimate(0.3, 'Braking friction of a fully applied wartime pneumatic or hydraulic wheel brake; full brakes at taxi speed do not tip the aircraft on its nose, harsh braking at speed can'),
    sideFriction: estimate(0.7, 'Sideways tyre grip'),
    slipSpeed: estimate(0.3, 'Slip speed (m/s) over which rolling and braking friction builds up; keeps the contact model smooth at rest'),
    slipAngle: estimate(6 * UNIT.DEG, 'Tyre slip angle at which side grip is nearly full (aircraft tyres reach peak grip at roughly 6-10 degrees)'),
  },
  runway: {
    paved: { rolling: estimate(0.025, 'Rolling resistance of tyres on concrete') },
    grass: { rolling: estimate(0.06, 'Rolling resistance of tyres on firm grass') },
  },
  coolingDrag: estimate(0.004, 'Extra drag coefficient with radiator or cowl flaps fully open for the climb (on wing area); German climb data state the climb flap setting (S43)'),
  slipstream: {
    tailShare: estimate(0.6, 'Share of the slipstream speed-up felt at the tail'),
    swirlShare: estimate(0.12, 'Sideways swirl at the fin as a share of the slipstream speed-up'),
  },
  propeller: {
    profileEfficiency: estimate(0.85, 'Blade drag and swirl losses of a constant-speed propeller at cruise'),
    riggedTorqueFraction: estimate(0.5, 'A fixed aileron tab (rigging) cancels the propeller torque at this fraction of sea-level climb-and-combat power, at the rigging speed, so the aircraft flies straight at cruise'),
    riggingSpeed: estimate(350 / 3.6, 'Indicated airspeed (m/s) at which the fixed aileron tab exactly cancels the rigged torque; a typical cruise'),
    staticEfficiency: estimate(0.75, 'Propeller efficiency at rest (static figure of merit), lower than in cruise because the blades work near their own stall; typical value. Not fitted: take-off distances depend mostly on unrecorded pilot technique (D36)'),
    fullEfficiencySpeed: estimate(60, 'Speed (m/s) by which the propeller reaches its cruise efficiency'),
    inertia: estimate(15, 'Polar moment of inertia of a fighter propeller and spinner, kg m²; affects only gyroscopic precession'),
    windmillDrag: estimate(0.1, 'Drag of a stopped engine\'s windmilling propeller (constant-speed, driven to fine pitch), as a coefficient on the disc area; typical figure, not found for these types'),
    featheredDrag: estimate(0.008, 'Drag of a feathered propeller (blades edge-on, stopped), as a coefficient on the disc area'),
  },
  engineCommon: {
    ramRecovery: estimate(0.75, 'Share of dynamic pressure recovered as intake pressure (ram)'),
    idleFraction: estimate(0.05, 'Idle power as a fraction of climb-and-combat power'),
    idleManifold: estimate(0.6 * UNIT.ATA, 'Manifold pressure at idle (absolute), for the boost gauge'),
    lapse: estimate(1.15, 'Above full-throttle height, power falls as intake density to this power: a gear-driven supercharger takes more work as the air thins. 1.15 brings the independent ceiling checks of all three gear-driven engines within tolerance'),
  },
  compressibility: {
    dragRise: estimate(20, 'Lock\'s drag-rise rule: extra CD = 20 (M - Mcrit)⁴'),
    dragRiseSteep: estimate(3, 'Further extra CD = 3 (M - Mcrit)², the steep rise past drag divergence'),
    tuck: estimate(0.6, 'Nose-down pitching-moment coefficient per unit Mach above Mcrit'),
    elevatorLoss: estimate(3, 'Elevator effectiveness falls by this per unit Mach above Mcrit (minimum 30%)'),
  },
  structure: {
    ultimateFactor: estimate(1.5, 'Design (limit) load = break-up load ÷ 1.5, the usual ultimate safety factor'),
  },
  fuelDensity: estimate(0.72, 'Aviation petrol, kg per litre'),
  fuselageShape: {
    aspect: estimate(0.5, 'Aspect ratio of the fuselage seen from the side (a long, low lifting body): its side force grows slowly with sideslip'),
    clMax: estimate(1.0, 'Highest side-force coefficient of a fuselage; it keeps working to large sideslip angles'),
  },
  hasRudderTrim: estimate(true, 'A pilot-adjustable rudder trim tab, usual on Allied and later German fighters; set per aircraft where a source says otherwise'),
};
