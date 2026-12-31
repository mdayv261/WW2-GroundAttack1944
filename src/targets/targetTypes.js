// Ground targets (Phase 5 part B): size, armour by face and strength. Wrapped like the aircraft
// data and traced to docs/AIRCRAFT_DATA.md, "Ground targets" (tests/targets/targets.test.js).
//
// size: [length, width, height] m. armour: mm by face (front, side, rear, top), as a round meets
// it. toughness: energy (J) of penetrating hits that destroys it (half of it: damaged). blast: the
// scaled distance Z = d / W^(1/3) (m/kg^(1/3), W the explosive filling in kg) inside which a burst
// destroys it (kill) and damages it (damage); between the two the damage falls off linearly.
// How close bursts must be was not found for any target (docs/AIRCRAFT_DATA.md gaps): the blast
// figures are estimates, ranked from soft to hard, and flagged in D58.

import { sourced, estimate } from '../aircraft/common.js';

const SOFT_BLAST = { kill: estimate(4, 'Unarmoured vehicle or aircraft: wrecked by a 500 lb bomb within about 20 m; not found'), damage: estimate(8, 'Fragments damage it out to about twice the kill distance; not found') };
const tankBlast = (kill, what) => ({ kill: estimate(kill, `${what}: a near miss must be close (a 500 lb bomb within about ${Math.round(kill * 4.9)} m); not found`), damage: estimate(kill * 2.2, 'Damaged (tracks, running gear, crew) out to about twice the kill distance; not found') });
const TANK_TOUGH = estimate(3e6, 'Penetrating hits that knock out a tank: a rocket head or a few heavy shells inside; not found');
// Cannon against tanks (product owner, D59; a deviation: 20 mm could not pierce a Tiger's 25 mm top,
// S66, S77): a burst of hits knocks a tank out, whatever face it strikes. Machine guns still cannot.
const CANNON_HITS = {
  cannon20: estimate(9, 'Product owner (D59): a burst of about 8-10 hits from a 20 mm cannon knocks out a tank'),
  cannon30: estimate(3, 'Product owner (D59): about 3 hits from a 30 mm MK 108'),
};
const ARMOURED = (why) => estimate(0, why);

export const TARGET_TYPES = {
  tiger: {
    name: 'Tiger', size: [sourced(6.316, 'S77'), sourced(3.56, 'S77'), sourced(3.0, 'S77')],
    armour: { front: sourced(100, 'S77', 'Hull and turret front 100 mm'), side: sourced(80, 'S77', 'Superstructure and turret side 80 mm (lower hull 60 mm)'), rear: estimate(80, 'Hull rear not stated in S77; the turret rear 80 mm taken'), top: sourced(25, 'S77', 'Top and bottom armour 25 mm') },
    toughness: TANK_TOUGH, cannonHits: CANNON_HITS, blast: tankBlast(1.0, 'Heavy tank'),
  },
  panther: {
    name: 'Panther', size: [sourced(6.87, 'S78'), sourced(3.27, 'S78'), sourced(2.99, 'S78')],
    armour: { front: sourced(80 / Math.cos(55 * Math.PI / 180), 'S78', '80 mm at 55° from the vertical, as met level: 139 mm'), side: sourced(40, 'S78', 'Hull side 40-50 mm'), rear: estimate(40, 'Hull rear 40 mm from a chart, read only in summary (S78)'), top: sourced(16, 'S78', 'Rear hull top only 16 mm') },
    toughness: TANK_TOUGH, cannonHits: CANNON_HITS, blast: tankBlast(1.1, 'Medium-heavy tank'),
  },
  pz4: {
    name: 'Panzer IV', size: [sourced(5.92, 'S79'), sourced(2.88, 'S79'), sourced(2.68, 'S79')],
    armour: { front: sourced(80, 'S79', 'Single 80 mm glacis plate'), side: sourced(30, 'S79', 'Hull side 30 mm'), rear: sourced(20, 'S79', 'Hull rear 20 mm'), top: sourced(10, 'S79', 'Hull roof 10 mm') },
    toughness: TANK_TOUGH, cannonHits: CANNON_HITS, blast: tankBlast(1.3, 'Medium tank'),
  },
  halftrack: {
    name: 'half-track', size: [sourced(5.80, 'S80'), sourced(2.10, 'S80'), sourced(1.75, 'S80')],
    armour: { front: sourced(14.5, 'S80', 'Front plates 14.5 mm'), side: sourced(8, 'S80', 'Side plates 8 mm'), rear: estimate(8, 'Not stated; as the sides'), top: sourced(0, 'S80', 'Open on top') },
    toughness: estimate(2e5, 'About a dozen penetrating .50 hits wreck it; not found'),
    blast: { kill: estimate(2.5, 'Lightly armoured, open-topped: a 500 lb bomb within about 12 m; not found'), damage: estimate(6, 'Fragments through the open top; not found') },
  },
  truck: {
    name: 'truck', size: [estimate(6.0, 'Opel Blitz 3-ton; size not stated in its article'), estimate(2.25, 'As the length'), estimate(2.2, 'As the length')],
    armour: { front: ARMOURED('Unarmoured vehicle'), side: ARMOURED('Unarmoured vehicle'), rear: ARMOURED('Unarmoured vehicle'), top: ARMOURED('Unarmoured vehicle') },
    toughness: estimate(1.2e5, 'About eight .50 hits set a laden truck alight (S24: cannon "destroyed a large number of (unarmoured) support vehicles"); count not found'),
    blast: SOFT_BLAST,
  },
  locomotive: {
    name: 'locomotive', size: [sourced(11.75, 'S81', '140 C length over buffers 11.750 m'), estimate(3.0, 'Width not stated; French loading gauge'), estimate(4.2, 'Height not stated; French loading gauge')],
    // The boiler stops rifle-calibre ball; .50 and cannon hole it (train busting).
    armour: { front: estimate(10, 'Boiler shell and smokebox: not found'), side: estimate(10, 'Boiler shell: not found'), rear: estimate(6, 'Cab and tender front: not found'), top: estimate(10, 'Boiler top: not found') },
    toughness: estimate(4e5, 'About thirty penetrating .50 hits empty the boiler; count not found'),
    blast: { kill: estimate(2, 'Heavy steel locomotive (73-77 t, S81): a 500 lb bomb within about 10 m; not found'), damage: estimate(5, 'Damage distance not found') },
  },
  tender: {
    name: 'tender', size: [estimate(7.25, 'S81: 19 m with the tender, less the 11.75 m locomotive'), estimate(3.0, 'As the locomotive'), estimate(3.2, 'Tender height not stated')],
    armour: { front: ARMOURED('Water and coal tank, unarmoured'), side: ARMOURED('Unarmoured vehicle'), rear: ARMOURED('Unarmoured vehicle'), top: ARMOURED('Unarmoured vehicle') },
    toughness: estimate(6e5, 'Tank of water and coal: many hits; not found'), blast: { kill: estimate(2.5, 'Kill distance not found'), damage: estimate(6, 'Damage distance not found') },
  },
  wagon: {
    name: 'wagon', size: [estimate(8.0, 'Two-axle covered wagon (G4); size not stated in its article'), estimate(2.8, 'Wagon width not stated'), estimate(3.6, 'Wagon height not stated')],
    armour: { front: ARMOURED('Wooden wagon body'), side: ARMOURED('Wooden wagon body'), rear: ARMOURED('Wooden wagon body'), top: ARMOURED('Wooden wagon body') },
    toughness: estimate(3e5, 'Wooden body and frame: many hits to wreck; not found'), blast: SOFT_BLAST,
  },
  bridge: {
    name: 'bridge', size: [estimate(40, 'Drawn span: the river and its banks'), estimate(8, 'A two-lane road or double-track bridge'), estimate(2, 'Deck depth of the drawn bridge')],
    armour: { front: estimate(300, 'Masonry or steel girders: guns cannot drop it'), side: estimate(300, 'As the front, not found'), rear: estimate(300, 'As the front, not found'), top: estimate(300, 'As the front, not found') },
    toughness: estimate(1e12, 'Not by gunfire'),
    blast: {
      kill: estimate(0.6, 'Needs a direct hit by a large bomb (500 lb within about 3 m); bridge attacks took many sorties, not quantified in the sources read'),
      damage: estimate(1.3, 'Near misses weaken it; not found'),
      minFilling: estimate(50, 'Rockets and shells cannot drop a bridge: a 250 lb bomb or larger is needed; not found'),
    },
  },
  shed: {
    name: 'goods shed', size: [estimate(30, 'Illustrative railway goods shed'), estimate(12, 'As the length'), estimate(7, 'As the length')],
    armour: { front: estimate(20, 'Brick walls stop small arms; not found'), side: estimate(20, 'As the front, not found'), rear: estimate(20, 'As the front, not found'), top: estimate(2, 'Roof sheeting, not found') },
    toughness: estimate(2e6, 'Cannon set it alight only slowly; not found'),
    blast: { kill: estimate(1.8, 'Brick building: a 500 lb bomb within about 9 m; not found'), damage: estimate(4, 'Damage distance not found') },
  },
  flak: {
    name: 'flak gun', size: [estimate(4.5, 'Light flak gun on its mount, about 4-5 m with the barrel'), estimate(2.2, 'Mount width; not found'), estimate(2.0, 'Height on its mount; not found')],
    armour: { front: estimate(8, 'Gun shield (2 cm Flak 38); thickness not found'), side: ARMOURED('Open mount, crew exposed'), rear: ARMOURED('Open mount, crew exposed'), top: ARMOURED('Open mount, crew exposed') },
    toughness: estimate(8e4, 'A few hits put the gun and crew out of action; not found'), blast: SOFT_BLAST,
  },
  aircraft: {
    name: 'parked aircraft', size: [estimate(9.5, 'A fighter, about 9-10 m long; set from the parked type when drawn'), estimate(11, 'Span of a fighter, set from the parked type'), estimate(3, 'Height on its wheels')],
    armour: { front: ARMOURED('Light alloy airframe'), side: ARMOURED('Light alloy airframe'), rear: ARMOURED('Light alloy airframe'), top: ARMOURED('Light alloy airframe') },
    toughness: estimate(1e5, 'A handful of .50 or 20 mm hits sets a parked fighter alight; not found'), blast: SOFT_BLAST,
  },
};

/** Own aircraft caught by a burst (D58): scaled distances for destroyed and damaged. Estimates. */
export const OWN_BLAST = {
  kill: estimate(4, 'Within about 20 m of a 500 lb burst the aircraft is wrecked; not found'),
  damage: estimate(20, 'Fragments reach an aircraft about 100 m from a 500 lb burst; safe release heights not found'),
};

/** Energy (J) per kg of explosive filling, for a shell that bursts inside a target. Estimate: about TNT's 4.2 MJ/kg. */
export const FILLING_ENERGY = estimate(4.2e6, 'TNT about 4.2 MJ/kg (standard figure)');
