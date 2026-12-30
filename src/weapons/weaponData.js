// Guns, rockets and bombs of June-August 1944 (Phase 5). Every value is wrapped like the aircraft
// data (src/aircraft/common.js) and traced to docs/AIRCRAFT_DATA.md, "Weapons"
// (tests/weapons/weaponData.test.js). SI units: kg, m, m/s, s.
//
// A gun fires one representative round (the belts mixed several kinds); `form` is the drag form
// factor (src/weapons/ballistics.js), fitted to the Rechlin firing tables (S21) for the German
// rounds and estimated for the others. `penetration` (mm of armour, [range m, mm]) and `filling`
// (kg of explosive) are for the ground targets (Part B).

import { sourced, estimate } from '../aircraft/common.js';
import { UNIT } from '../core/units.js';

const IN = UNIT.IN;
const LB = UNIT.LB;
const FT = UNIT.FT;
const FORM_BULLET = estimate(1.75, 'Drag form factor of the pointed AP rounds fitted to S21 (MG 131 AP 1.74, MG 151/20 AP 1.75); no firing table found for this round');
const FORM_BOMB = estimate(1.25, 'Streamlined bomb: Cd about 0.25 on the body section below Mach 0.8; not found');
const FORM_ROCKET = estimate(2.5, 'Blunt rocket head: Cd about 0.5 on the head section; not found');
const area = (d) => Math.PI * (d / 2) ** 2;

export const GUNS = {
  browning303: {
    name: '.303 Browning Mk II', calibre: sourced(0.0077, 'S67', '.303 in'),
    rate: sourced(1150 / 60, 'S68', '1,150 rounds per minute'),
    mass: sourced(0.01128, 'S67', 'Mk VII ball, 174 gr'), velocity: sourced(744, 'S67', '2,440 ft/s'),
    form: FORM_BULLET, filling: sourced(0, 'S67', 'Ball'),
    penetration: estimate([[100, 8], [300, 5]], 'Rifle-calibre ball against plate: not found; set well below the .50 AP requirement (S39)'),
  },
  browning50: {
    name: '.50 Browning M2', calibre: sourced(0.0127, 'S39', '.50 in'),
    rate: sourced(800 / 60, 'S20', '700 to 850 rounds per minute; about 800 in use (S39)'),
    mass: sourced(706.7 * 0.0000648, 'S39', 'M33 ball 706.7 grain (post-war; WWII weight not found)'),
    velocity: sourced(2900 * FT, 'S20', 'AP M2 2,900 ft/s, 78 ft from the muzzle'),
    form: FORM_BULLET, filling: sourced(0, 'S39', 'AP and ball'),
    penetration: sourced([[91, 22.2], [500, 19]], 'S39', 'AP requirement: 0.875 in at 100 yd, 0.75 in at 547 yd'),
  },
  hispano20: {
    name: '20 mm Hispano Mk II', calibre: sourced(0.020, 'S34', '20 mm'),
    rate: sourced(650 / 60, 'S34', '600-700 rpm'),
    mass: sourced(0.130, 'S34', 'HE and HEI 130 g'), velocity: sourced(860, 'S34', '840 to 880 m/s; middle taken'),
    form: FORM_BULLET, filling: sourced(0.008, 'S34', 'HE/HEI filler 6 to 11 g; middle taken'),
    penetration: estimate([[100, 20], [500, 14]], 'Not found; taken a little below the .50 AP (S39) for the heavier but softer HE-heavy belt'),
  },
  mg131: {
    name: '13 mm MG 131', calibre: sourced(0.013, 'S35', '13 mm'),
    rate: sourced(900 / 60, 'S35', '900 rounds per minute'),
    mass: sourced(0.034, 'S21', 'HE tracer 34 g'), velocity: sourced(750, 'S21', '750 m/s'),
    form: estimate(1.45, 'Fitted to the S21 HE tracer table: t 2.56 s at 1,000 m'),
    filling: estimate(0.0014, 'HE tracer filling not found; a few grams'),
    penetration: sourced([[100, 17]], 'S35', 'AP: 17 mm at 90° impact, 100 m'),
  },
  mg151: {
    name: '20 mm MG 151/20', calibre: sourced(0.020, 'S66', '20 mm'),
    rate: sourced(700 / 60, 'S66', '600-750 rpm'),
    mass: sourced(0.092, 'S21', 'M-Geschoss 92 g'), velocity: sourced(775, 'S21', '775 m/s'),
    form: estimate(2.06, 'Fitted to the S21 M-Geschoss table: t 2.834 s at 1,000 m'),
    filling: estimate(0.018, 'Thin-walled mine shell; filling not found, about a fifth of the 92 g'),
    penetration: sourced([[300, 12]], 'S66', '10-12 mm at 300 m (at 60°)'),
  },
  mk108: {
    name: '30 mm MK 108', calibre: sourced(0.030, 'S36', '30 mm'),
    rate: sourced(650 / 60, 'S36', '650 rounds/min'),
    mass: sourced(0.330, 'S21', 'M-Geschoss 330 g'), velocity: sourced(500, 'S21', '500 m/s'),
    form: estimate(2.39, 'Fitted to the S21 M-Geschoss table: t 3.424 s at 1,000 m'),
    filling: sourced(0.085, 'S36', '85 g RDX'),
    penetration: estimate([[100, 10]], 'Mine shell, not armour-piercing; not found'),
  },
};

export const ROCKETS = {
  rp3: {
    name: 'RP-3, 60 lb SAP head', mass: sourced(17.5 + 27.2, 'S37', 'Motor 17.2-17.9 kg plus 60 lb (27.2 kg) head'),
    diameter: estimate(0.152, '6 in head of the 60 lb SAP; not stated in S37'),
    burn: sourced(1.6, 'S37', 'Burn time 1.6 s at 15 °C'),
    speedGain: sourced(230, 'S37', '750 ft/s with the 60 lb head'),
    form: FORM_ROCKET, filling: sourced(6.35, 'S37', '14.0 lb TNT or Amatol'),
    penetration: sourced([[640, 88]], 'S37', '88 mm at 700 yd (head not stated)'),
    railLength: estimate(1.5, 'Launching rail length not found'),
  },
  m8: {
    name: 'M8 4.5 in', mass: sourced(40 * LB, 'S69', 'Weight fuzed 40 lb'), diameter: sourced(4.5 * IN, 'S69', '4.5 in'),
    // Maximum velocity 850 ft/s reached 70 ft beyond the 10 ft tube: constant thrust over 80 ft.
    burn: estimate(2 * 80 * FT / (850 * FT), 'S69: 850 ft/s reached 70 ft from the 10 ft launcher; constant thrust over the 80 ft assumed'),
    speedGain: sourced(850 * FT, 'S69', '850 ft per second maximum'),
    form: FORM_ROCKET, filling: sourced(4.3 * LB, 'S69', '4.3 pounds of cast TNT'),
    penetration: sourced([[200, 25]], 'S38', 'About 1 in of Class A armour'),
    fuzeDelay: sourced(0.015, 'S69', 'P.D. Rocket Fuze M4, SQ-0.015 sec. delay'),
    launcherMass: sourced(80 * LB, 'S69', 'M10 launcher, three tubes, 80 lb'),
  },
};

export const BOMBS = {
  anm57: { name: 'AN-M57A1 250 lb', mass: sourced(263.35 * LB, 'S70', '263.35 lb loaded TNT'), filling: sourced(127 * LB, 'S70', '127 lb TNT'), diameter: sourced(10.8 * IN, 'S70', '10.8 in'), length: sourced(47.8 * IN, 'S70', '47.8 in') },
  anm64: { name: 'AN-M64A1 500 lb', mass: sourced(545.7 * LB, 'S70', '545.7 lb loaded TNT'), filling: sourced(264 * LB, 'S70', '264 lb TNT'), diameter: sourced(14.18 * IN, 'S70', '14.18 in'), length: sourced(59.16 * IN, 'S70', '59.16 in') },
  anm65: { name: 'AN-M65A1 1,000 lb', mass: sourced(1064 * LB, 'S70', '1,064 lb loaded TNT'), filling: sourced(555 * LB, 'S70', '555 lb TNT'), diameter: sourced(18.8 * IN, 'S70', '18.8 in'), length: sourced(69.5 * IN, 'S70', '69.5 in') },
  mc500: { name: '500 lb M.C.', mass: sourced(499 * LB, 'S71', '499 lb Amatol filled'), filling: sourced(210 * LB, 'S71', '210 lb Amatol'), diameter: sourced(12.9 * IN, 'S71', '12.9 in'), length: sourced(57.8 * IN, 'S71', '57.8 in with short tail') },
  mc1000: { name: '1,000 lb M.C.', mass: sourced(1021 * LB, 'S71', '1,021 lb Amatol filled'), filling: sourced(475 * LB, 'S71', '475 lb Amatol'), diameter: sourced(17.75 * IN, 'S71', '17.75 in'), length: sourced(72.6 * IN, 'S71', '72.6 in') },
  sc250: { name: 'SC 250', mass: sourced(249, 'S22', '548 lb'), filling: sourced(130, 'S22', '287 lb'), diameter: sourced(14.5 * IN, 'S22', '14.5 in'), length: sourced(64.5 * IN, 'S22', '64.5 in') },
  sc500: { name: 'SC 500', mass: sourced(500, 'S22', '500 kg'), filling: sourced(220, 'S22', '220 kg'), diameter: sourced(18 * IN, 'S22', '18 in'), length: sourced(80 * IN, 'S22', '80 in') },
};

/** Fuze settings offered (s after impact), by nation. */
export const FUZES = {
  US: { instant: sourced(0, 'S76', 'Set for instantaneous action'), short: sourced(0.1, 'S76', 'AN-M103A1 0.1-second delay'), long: estimate(8, 'Tail-fuze delays of seconds for low-level attacks not found; taken as the German 8 s') },
  British: { instant: estimate(0, 'Instantaneous nose pistol; delays not found in S71'), short: estimate(0.025, 'Not found in S71; taken as the US 0.025 s'), long: estimate(11, 'The 11 s tail delay for low-level attacks, often cited; not found in S71') },
  German: { instant: sourced(0.05, 'S22', 'El.AZ 15 0.05 s'), short: sourced(1, 'S22', 'El.AZ 15 1.0 s'), long: sourced(8, 'S22', 'El.AZ 15 "8-sec. delay"') },
};

/** Reflector gunsights: ring radius (rad). */
export const SIGHTS = {
  'Revi 16B': { ring: estimate(0.05, 'Reticle size not found (S73 gives none); a 100 mil ring taken') },
  'GM.2': { ring: estimate(0.05, 'Reticle size not found; a 100 mil ring taken') },
  'N-3B': { ring: estimate(0.05, 'Reticle size not found; a 100 mil ring taken') },
};

/** The ballistic body of a gun round, rocket or bomb for src/weapons/ballistics.js (plain numbers). */
export function roundOf(w, kind) {
  const v = (x) => (x && typeof x === 'object' && 'value' in x ? x.value : x);
  if (kind === 'gun') return { mass: v(w.mass), area: area(v(w.calibre)), form: v(w.form) };
  if (kind === 'rocket') {
    return { mass: v(w.mass), area: area(v(w.diameter)), form: v(w.form), thrust: { accel: v(w.speedGain) / v(w.burn), burn: v(w.burn) } };
  }
  return { mass: v(w.mass), area: area(v(w.diameter)), form: FORM_BOMB.value };
}
