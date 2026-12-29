// Simulation-wide constants. Aircraft, weapon and map figures never go here: they live in
// their own data files, each traceable to a source in docs/AIRCRAFT_DATA.md or docs/MAP_DATA.md.

/** Physics steps per simulated second (spec: fixed 120 Hz). */
export const PHYSICS_RATE_HZ = 120;

/** Length of one physics step, seconds. */
export const PHYSICS_STEP_S = 1 / PHYSICS_RATE_HZ;

/**
 * Most physics steps run for one drawn frame. If the browser stalls (a tab switch, a slow
 * frame), the simulation would otherwise try to catch up all at once and freeze further.
 * 12 steps = 0.1 s of simulated time; anything beyond that is dropped, so the game pauses
 * briefly instead of lurching forward.
 */
export const MAX_STEPS_PER_FRAME = 12;
