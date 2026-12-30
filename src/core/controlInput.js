// The ControlInput: everything a pilot can move in the cockpit. The keyboard (and later the
// joystick and the AI pilot) fill this same object, and the flight model reads only this, so the
// player and the AI fly by exactly the same rules (DECISIONS D3).

/** Power levels above the normal throttle range. What each means is set in the aircraft file. */
export const POWER = Object.freeze({
  NORMAL: 0, // throttle 0..1 up to the climb-and-combat rating
  EMERGENCY: 1, // emergency rating, e.g. Fw 190 Notleistung
  BOOST: 2, // MW 50, water injection or increased boost
});

export function createControlInput() {
  return {
    pitch: 0, // -1 stick forward .. +1 stick back (nose up)
    roll: 0, // -1 left .. +1 right
    yaw: 0, // -1 left rudder .. +1 right rudder
    throttle: 0.8, // 0 idle .. 1 full climb-and-combat power
    powerLevel: POWER.NORMAL,
    pitchTrim: 0, // -1 .. +1, adds to the elevator
    rudderTrim: 0, // -1 .. +1, adds to the rudder (aircraft with a cockpit rudder trim only)
    flaps: 0, // 0 up .. 1 fully down (landing)
    gearDown: false,
    brake: 0, // wheel brakes, 0 off .. 1 on (Phase 2 part B); the rudder shares it between the wheels
    brakeLeft: 0, // left wheel brake on its own, 0 .. 1 (D41)
    brakeRight: 0, // right wheel brake on its own, 0 .. 1
    diveFlaps: false, // P-47D-30 dive-recovery flaps
    coolingFlaps: 0, // radiator / cowl flaps: 0 closed (fast flight) .. 1 open (climb, taxi)
    fireMg: false, // machine-gun trigger, held (Phase 5)
    fireCannon: false, // cannon button, held
  };
}
