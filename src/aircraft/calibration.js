// Values fitted by `npm run calibrate` (scripts/calibrate.mjs). Do not edit by hand: run the
// script, which rewrites this file. Each value is fitted to one sourced figure, named in the
// aircraft file where it is used; every other validation row stays an independent check.

export const CALIBRATION = {
  p47d30: { cd0: 0.01967 },
  typhoon1b: { cd0: 0.0162, fsPower: 1419805 },
  bf109g6: { cd0: 0.02607, gondolaDragArea: 0.0221 },
  fw190a8: { cd0: 0.02355 },
  p38j25: { cd0: 0.03103 },
  mosquitofb6: { cd0: 0.02085, dropTankDragArea: 0.0326 },
  me262a1a: { speedLoss: 0.531 },
};
