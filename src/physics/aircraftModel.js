// Builds the runtime model of an aircraft from its data file (src/aircraft/*.js) and the shared
// estimates (src/aircraft/common.js): geometry, inertia, lifting surfaces, engines and propellers.
// Engines: a single-engine fighter has one engine on the thrust line; a twin or the jet lists its
// nacelles (data `nacelles`: lateral and forward position, turning direction of each propeller).
// All the arithmetic that turns data into model numbers lives here and is explained in comments.

import { unwrap, SHARED } from '../aircraft/common.js';
import { vec } from '../core/math3.js';
import { liftSlope } from './aero.js';
import { UNIT } from '../core/units.js';
import { buildUndercarriage } from './undercarriage.js';

/** Deep merge: values in `over` replace those in `base`. */
function merge(base, over) {
  if (over === undefined) return base;
  if (base === null || typeof base !== 'object' || Array.isArray(base)) return over;
  const out = { ...base };
  for (const [k, v] of Object.entries(over)) out[k] = merge(base[k], v);
  return out;
}

/** Flap lever positions as fractions of full travel (D48). */
export function flapStops(f) {
  if (f.fixedPositions) return [0, f.takeoffAngle / f.maxAngle, 1];
  const stops = [];
  for (let a = 0; a < f.maxAngle - 1e-6; a += f.leverStep) stops.push(a / f.maxAngle);
  stops.push(1);
  return stops;
}

export function buildModel(data) {
  const d = unwrap(merge(SHARED, data));
  const { span, length, wingArea } = d.dimensions;
  const chord = wingArea / span; // mean chord
  const aspect = (span * span) / wingArea;
  const slope = liftSlope(aspect, d.wing.sectionSlope);

  // Tail sizes from tail volume coefficients: area = V × wing area × reference length ÷ arm.
  const hArm = d.tail.horizontalArm * length;
  const vArm = d.tail.verticalArm * length;
  const hArea = (d.tail.horizontalVolume * wingArea * chord) / hArm;
  const vArea = (d.tail.verticalVolume * wingArea * span) / vArm;

  const halfSpanArm = d.wing.liftCentroid * (span / 2);
  const wingX = -d.wing.acBehindCg * chord;
  const wingCommon = {
    area: wingArea / 2,
    aspect,
    oswald: d.wing.oswald,
    slope,
    alpha0: d.wing.alpha0,
    clMax: d.wing.clMax,
    clMin: -d.wing.clMinRatio * d.wing.clMax,
    incidence: d.wing.incidence,
    chordAxis: vec(1, 0, 0),
    // Twins: part of each half-wing lies in its engine's slipstream (0 for the fighters, whose
    // slipstream washes the wing root and fuselage, already in the fitted drag and lift).
    slipstreamShare: d.slipstream.wingShare ?? 0,
    swirlShare: 0,
  };
  const g = d.wing.dihedral;
  // Dihedral tilts each half-wing's normal inwards, so sideslip raises the lift of the wing
  // facing the airflow and rolls the aircraft away from the slip.
  const surfaces = {
    wingLeft: { ...wingCommon, name: 'wingLeft', pos: vec(wingX, 0, -halfSpanArm), normalAxis: vec(0, Math.cos(g), Math.sin(g)) },
    wingRight: { ...wingCommon, name: 'wingRight', pos: vec(wingX, 0, halfSpanArm), normalAxis: vec(0, Math.cos(g), -Math.sin(g)) },
    tail: {
      name: 'tail',
      pos: vec(-hArm, 0, 0),
      area: hArea,
      aspect: d.tail.horizontalAspect,
      oswald: d.wing.oswald,
      slope: liftSlope(d.tail.horizontalAspect, d.wing.sectionSlope),
      alpha0: 0,
      clMax: d.tail.clMax,
      clMin: -d.tail.clMax,
      incidence: d.tail.horizontalIncidence,
      chordAxis: vec(1, 0, 0),
      normalAxis: vec(0, 1, 0),
      slipstreamShare: d.slipstream.tailShare,
      swirlShare: 0,
    },
    fin: {
      name: 'fin',
      pos: vec(-vArm, d.tail.finHeight, 0),
      area: vArea,
      aspect: d.tail.verticalAspect,
      oswald: d.wing.oswald,
      slope: liftSlope(d.tail.verticalAspect, d.wing.sectionSlope),
      alpha0: 0,
      clMax: d.tail.clMax,
      clMin: -d.tail.clMax,
      incidence: 0,
      chordAxis: vec(1, 0, 0),
      normalAxis: vec(0, 0, 1),
      slipstreamShare: d.slipstream.finShare ?? d.slipstream.tailShare,
      swirlShare: d.slipstream.swirlShare, // the swirl passed in carries the propellers' turning direction
    },
  };

  // Fuselage (and nacelles) side force: the body pushes sideways when it sideslips. Data `fuselage`:
  // side area and its centre ahead of the centre of gravity. Given for the twins and the jet, whose
  // single-engine flying depends on it; the Phase 1 fighters do not have it yet (D38).
  if (d.fuselage) {
    surfaces.fuselage = {
      name: 'fuselage',
      pos: vec(d.fuselage.centre * length, 0, 0),
      area: d.fuselage.sideArea,
      aspect: d.fuselageShape.aspect,
      oswald: d.wing.oswald,
      slope: liftSlope(d.fuselageShape.aspect, d.wing.sectionSlope),
      alpha0: 0,
      clMax: d.fuselageShape.clMax,
      clMin: -d.fuselageShape.clMax,
      incidence: 0,
      chordAxis: vec(1, 0, 0),
      normalAxis: vec(0, 0, 1),
      slipstreamShare: 0,
      swirlShare: 0,
    };
  }

  const rg = d.radiusOfGyration;
  const inertiaFor = (mass) => vec(
    mass * ((rg.roll * span) / 2) ** 2,
    mass * ((rg.yaw * (span + length)) / 2 / 2) ** 2,
    mass * ((rg.pitch * length) / 2) ** 2,
  );

  const jet = d.engine.type === 'jet';
  // Engine places: body-axis position of each propeller hub or jet, and the propeller's turning
  // direction (+1 clockwise seen from behind).
  const engines = d.nacelles
    ? d.nacelles.rotation.map((rot, i) => ({
      pos: vec(d.nacelles.forward, d.nacelles.below ? -d.nacelles.below : 0, (i === 0 ? -1 : 1) * d.nacelles.lateral),
      rotation: rot,
    }))
    : [{ pos: vec(0, 0, 0), rotation: d.engine.rotation }];

  // Rigging: a fixed aileron tab whose roll moment cancels the propellers' total torque at the
  // rigging power and speed. Like any control surface its effect grows with dynamic pressure, so at
  // idle or at low speed the torque (or the tab) shows. Roll moment per unit aileron angle on both
  // half-wings: q × wing area × lift slope × spanwise arm. Counter-rotating propellers (P-38) need
  // none; a jet has no propeller torque.
  let rigAileron = 0;
  if (!jet) {
    const combat = d.engine.ratings.combat;
    const rigPower = d.propeller.riggedTorqueFraction * combat.power[0][1];
    const rigTorque = rigPower / (combat.rpm * UNIT.RPM * d.engine.reduction);
    const netTurning = engines.reduce((s, e) => s + e.rotation, 0);
    const qRig = 0.5 * 1.225 * d.propeller.riggingSpeed ** 2; // sea-level density, so indicated speed
    rigAileron = netTurning * (rigTorque / (qRig * wingArea * slope * halfSpanArm));
  }
  const ratings = jet ? {} : d.engine.ratings;
  const propDiameter = jet ? 0 : d.propeller.diameter;

  return {
    rigAileron,
    id: data.id,
    name: data.name,
    side: data.side,
    nation: data.nation,
    mass: d.mass,
    span,
    length,
    wingArea,
    chord,
    aspect,
    slope,
    surfaces,
    inertiaFor,
    cd0: d.wing.cd0,
    flapDamage: d.flapDamage, // overspeed damage settings (D47)
    fuselagePitch: d.fuselagePitch, // nose-up pitching moment per radian of angle of attack (D46)
    pitchRigging: d.pitchRigging, // cruise condition for zero elevator trim (D46)
    // Flaps (D46, D48): `takeoff` is the take-off setting and `stops` the lever positions, both as
    // fractions of full travel: 10° steps up to the full angle, or up / take-off / landing on an
    // aircraft with fixed positions (Fw 190).
    flaps: { ...d.flaps, takeoff: d.flaps.takeoffAngle / d.flaps.maxAngle, stops: flapStops(d.flaps) },
    slats: d.slats ?? null, // automatic leading-edge slats: { clMaxAdd, openCl }
    gearSpeedLimit: d.gearSpeedLimit ?? null,
    gearDrag: d.gearDrag,
    undercarriage: buildUndercarriage(d, d.mass.reference, span, length, propDiameter, engines),
    runway: d.runway,
    coolingDrag: d.coolingDrag,
    controls: d.controls,
    jet,
    engines,
    stoppedEngineDrag: jet ? d.engine.stoppedDragArea : 0,
    engine: jet ? { ...d.engine } : {
      name: d.engine.name,
      ratings,
      ramRecovery: d.engineCommon.ramRecovery,
      lapse: d.engine.lapse ?? d.engineCommon.lapse,
      idleFraction: d.engineCommon.idleFraction,
      idleManifold: d.engineCommon.idleManifold,
      sfc: d.engine.sfc,
      reduction: d.engine.reduction,
      rotation: d.engine.rotation,
    },
    propeller: jet ? null : {
      discArea: (Math.PI * d.propeller.diameter ** 2) / 4,
      windmillDrag: d.propeller.windmillDrag,
      featheredDrag: d.propeller.featheredDrag,
      diameter: d.propeller.diameter,
      blades: d.propeller.blades,
      profileEfficiency: d.propeller.profileEfficiency,
      staticEfficiency: d.propeller.staticEfficiency,
      fullEfficiencySpeed: d.propeller.fullEfficiencySpeed,
      inertia: d.propeller.inertia,
    },
    compressibility: {
      ...d.compressibility,
      hasDiveFlaps: d.compressibility.diveFlapRelief !== undefined,
    },
    structure: {
      breakPositive: d.structure.breakPositive,
      breakNegative: d.structure.breakNegative,
      designPositive: d.structure.designPositive ?? d.structure.breakPositive / d.structure.ultimateFactor,
      designNegative: d.structure.designNegative ?? d.structure.breakNegative / d.structure.ultimateFactor,
    },
    stores: d.stores ?? {},
    fuelDensity: d.fuelDensity,
    hasBoost: Boolean(ratings.boost),
    hasRudderTrim: Boolean(d.hasRudderTrim),
    hasEmergency: Boolean(ratings.emergency),
    maxEngineRpm: (jet ? d.engine.maxRpm : Math.max(...Object.values(ratings).map((r) => r.rpm))) * UNIT.RPM,
  };
}
