// Values fitted by `npm run calibrate` (scripts/calibrate.mjs). Do not edit by hand: run the
// script, which rewrites this file. Each value is fitted to one sourced figure, named in the
// aircraft file where it is used; every other validation row stays an independent check.

export const CALIBRATION = {
  p47d30: { cd0: 0.01937, tailIncidence: 0.0163 },
  typhoon1b: { cd0: 0.01591, fsPower: 1416007, tailIncidence: 0.01487 },
  bf109g6: { cd0: 0.02579, gondolaDragArea: 0.022, tailIncidence: 0.01536 },
  fw190a8: { cd0: 0.02326, tailIncidence: 0.01277 },
  p38j25: { cd0: 0.03077, tailIncidence: 0.00437 },
  mosquitofb6: { cd0: 0.02058, dropTankDragArea: 0.0322, tailIncidence: 0.01255 },
  me262a1a: { speedLoss: 0.5066, tailIncidence: 0.02613 },
};
