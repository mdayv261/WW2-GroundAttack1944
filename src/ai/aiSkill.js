// What skill changes in an AI pilot (spec §5; D63): nothing about the aircraft, only the pilot.
// All figures are game design, not historical data, and are estimates with reasons.

import { estimate, unwrap } from '../aircraft/common.js';

export const AI_SKILL_DATA = {
  Novice: {
    reaction: estimate(1.2, 'Seconds before a Novice reacts to what he sees: slow'),
    aimError: estimate(0.025, 'Aiming error 25 mil (rad): poor deflection shooting'),
    fireRange: estimate(700, 'Opens fire at 700 m: too far, wasting rounds'),
    checkSix: estimate(10, 'Looks behind every 10 s'),
    maxG: estimate(5.2, 'Pulls past blackout (4.7 g, D44) in a hard turn: he loses sight of the fight'),
    minSpeed: estimate(1.0, 'Turns down to the stall: bleeds his energy away'),
    leadPursuit: estimate(0.3, 'Pulls only 30% of the lead he needs: shoots behind the target'),
    useVertical: estimate(false, 'Fights flat, turning only'),
    avoidHeadOn: estimate(0, 'Goes head-on and trades fire'),
  },
  Regular: {
    reaction: estimate(0.7, 'Seconds to react: average'),
    aimError: estimate(0.012, 'Aiming error 12 mil'),
    fireRange: estimate(450, 'Opens fire at 450 m'),
    checkSix: estimate(5, 'Looks behind every 5 s'),
    maxG: estimate(4.8, 'Pulls hard, at the edge of blackout (4.7 g, D44)'),
    minSpeed: estimate(1.15, 'Keeps above 1.15 × stall speed'),
    leadPursuit: estimate(0.7, 'Pulls most of the lead he needs'),
    useVertical: estimate(false, 'Fights mostly in the horizontal'),
    avoidHeadOn: estimate(0.5, 'Half the time turns off a head-on pass'),
  },
  Ace: {
    reaction: estimate(0.35, 'Seconds to react: quick'),
    aimError: estimate(0.005, 'Aiming error 5 mil: a good deflection shot'),
    fireRange: estimate(400, 'Holds fire until 400 m, so most rounds hit'),
    checkSix: estimate(2, 'Looks behind every 2 s'),
    maxG: estimate(4.5, 'Stays below blackout (4.7 g, D44): keeps his eyes'),
    minSpeed: estimate(1.3, 'Keeps above 1.3 × stall speed: guards his energy'),
    leadPursuit: estimate(1.0, 'Pulls the full lead'),
    useVertical: estimate(true, 'Uses the vertical: zooms when slow, dives to regain speed'),
    avoidHeadOn: estimate(1, 'Avoids head-on passes: climbs off the line for position'),
  },
};

export const AI_SKILL = unwrap(AI_SKILL_DATA);
export const SKILLS = Object.keys(AI_SKILL);
