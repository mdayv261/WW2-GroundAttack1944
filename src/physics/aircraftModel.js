// Builds the runtime model of an aircraft from its data file (src/aircraft/*.js) and the shared
// estimates (src/aircraft/common.js): geometry, inertia, lifting surfaces, engine and propeller.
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
    slipstreamShare: 0,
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
      slipstreamShare: d.slipstream.tailShare,
      swirlShare: d.slipstream.swirlShare * d.engine.rotation,
    },
  };

  const rg = d.radiusOfGyration;
  const inertiaFor = (mass) => vec(
    mass * ((rg.roll * span) / 2) ** 2,
    mass * ((rg.yaw * (span + length)) / 2 / 2) ** 2,
    mass * ((rg.pitch * length) / 2) ** 2,
  );

  const ratings = Object.fromEntries(Object.entries(d.engine.ratings).map(([k, r]) => [k, {
    ...r,
    limit: r.limit,
  }]));

  // Rigging: a fixed aileron tab whose roll moment cancels the propeller torque at the rigging
  // power and speed. Like any control surface its effect grows with dynamic pressure, so at idle
  // or at low speed the torque (or the tab) shows. Roll moment per unit aileron angle on both
  // half-wings: q × wing area × lift slope × spanwise arm.
  const combat = d.engine.ratings.combat;
  const rigPower = d.propeller.riggedTorqueFraction * combat.power[0][1];
  const rigTorque = rigPower / (combat.rpm * UNIT.RPM * d.engine.reduction);
  const qRig = 0.5 * 1.225 * d.propeller.riggingSpeed ** 2; // sea-level density, so indicated speed
  const rigAileron = d.engine.rotation * (rigTorque / (qRig * wingArea * slope * halfSpanArm));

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
    flaps: d.flaps,
    gearDrag: d.gearDrag,
    undercarriage: buildUndercarriage(d, d.mass.reference, span, length, d.propeller.diameter),
    runway: d.runway,
    coolingDrag: d.coolingDrag,
    controls: d.controls,
    engine: {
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
    propeller: {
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
    hasBoost: Boolean(d.engine.ratings.boost),
    hasRudderTrim: Boolean(d.hasRudderTrim),
    hasEmergency: Boolean(d.engine.ratings.emergency),
    maxEngineRpm: Math.max(...Object.values(d.engine.ratings).map((r) => r.rpm)) * UNIT.RPM,
  };
}
