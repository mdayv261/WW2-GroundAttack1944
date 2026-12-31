// Light flak of mid-1944 (Phase 5 part C; D62), traced to docs/AIRCRAFT_DATA.md. German guns defend
// the German targets against the Allied player; Allied guns the landing grounds against the German
// player. rate: rounds per second kept up (the practical rate); range: effective slant range (m);
// selfDestruct: seconds before a missing shell bursts.

import { sourced, estimate } from '../aircraft/common.js';

const SHELL_FORM = estimate(1.75, 'Drag form factor of a pointed shell, as the fitted German rounds (S21); no flak firing table read');

export const FLAK_GUNS = {
  flak38: {
    name: '2 cm Flak 38', side: 'German', calibre: sourced(0.020, 'S82'), rate: sourced(180 / 60, 'S82', '180 rpm practical (450 cyclic)'),
    velocity: sourced(900, 'S82', '900 m/s'), mass: sourced(0.120, 'S82', '120 g HE projectile'), filling: sourced(0.015, 'S82', 'HE filling 11-20 g; middle taken'),
    range: sourced(2200, 'S82', 'Effective 2,200 m (anti-aircraft)'), selfDestruct: sourced(6, 'S82', 'HEF-T self-destructs after 5.5-6.5 s'), barrels: 1, form: SHELL_FORM,
  },
  flakvierling: {
    name: '2 cm Flakvierling 38', side: 'German', calibre: sourced(0.020, 'S82'), rate: sourced(800 / 60, 'S82', '800 rpm practical (1,800 cyclic), four guns'),
    velocity: sourced(900, 'S82'), mass: sourced(0.120, 'S82'), filling: sourced(0.015, 'S82', 'As the Flak 38'),
    range: sourced(2200, 'S82', 'Effective vertical range 2,200 m'), selfDestruct: sourced(6, 'S82'), barrels: 4, form: SHELL_FORM,
  },
  flak36: {
    name: '3.7 cm Flak 36', side: 'German', calibre: sourced(0.037, 'S83'), rate: sourced(120 / 60, 'S83', 'Practical rate raised to 120 rpm'),
    velocity: sourced(820, 'S83', '770-840 m/s'), mass: sourced(0.64, 'S83', '623-659 g'), filling: estimate(0.04, 'HE filling not stated (S83); about 6% of the shell'),
    range: sourced(4200, 'S83', 'Effective 4,200 m (anti-aircraft)'), selfDestruct: estimate(8, 'Not stated (S83); a little longer than the 2 cm'), barrels: 1, form: SHELL_FORM,
  },
  bofors: {
    name: '40 mm Bofors', side: 'Allied', calibre: sourced(0.040, 'S84'), rate: sourced(100 / 60, 'S84', 'Practical 80-100 rpm (120 cyclic)'),
    velocity: sourced(880, 'S84', '850-880 m/s'), mass: sourced(0.9, 'S84', '0.9 kg HE'), filling: estimate(0.07, 'HE filling not stated (S84); about 8% of the shell'),
    range: sourced(3800, 'S84', 'Practical maximum about 3,800 m'), selfDestruct: estimate(8, 'Not stated in the part of S84 read'), barrels: 1, form: SHELL_FORM,
  },
  m45: {
    name: '.50 M45 quad mount', side: 'Allied', calibre: sourced(0.0127, 'S85'), rate: estimate(2300 / 60 / 2, 'S85: 4 × 575 rpm cyclic; crews fired the pairs in turn, so half taken'),
    velocity: sourced(890, 'S85', '890 m/s'), mass: sourced(0.0458, 'S39', 'As the .50 aircraft round'), filling: sourced(0, 'S39', 'Ball and AP'),
    range: sourced(1500, 'S85', 'Effective 1.5 km (anti-aircraft)'), selfDestruct: estimate(4, 'Bullets do not self-destruct; dropped from the reckoning after 4 s'), barrels: 4, form: SHELL_FORM,
  },
};

/**
 * Aiming by accuracy setting (Phase 6 ties it to the AI level): error (rad, standard deviation) of
 * the crew's lead, which drifts over `drift` s as they walk their fire, and reaction (s).
 */
export const FLAK_SKILL = {
  Novice: { error: estimate(0.05, 'Lead error 50 mil: a poorly trained crew; not found'), reaction: estimate(4, 'Seconds to start firing once in range; not found') },
  Regular: { error: estimate(0.03, 'Lead error 30 mil; not found'), reaction: estimate(2.5, 'Seconds to start firing once in range; not found') },
  Ace: { error: estimate(0.018, 'Lead error 18 mil: a veteran crew; not found'), reaction: estimate(1.5, 'Seconds to start firing once in range; not found') },
};
/** How the lead error wanders (s to change) and each shot's own scatter (rad): estimates. */
export const FLAK_AIM = {
  drift: estimate(1.5, 'Seconds for a crew to walk its fire across the target; not found'),
  dispersion: estimate(0.003, 'Scatter of the gun itself, 3 mil; not found'),
};
