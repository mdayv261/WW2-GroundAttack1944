# Progress

Read this at the start of every session.

## Current status: Phase 6 part B (roles, tactics, sun, pairs, watch mode) built, 31 Dec 2026. Waiting for Mike's check and go-ahead to push; then the Phase 6 exit check.

## Phase 6 part B: roles and tactics (31 Dec 2026, D65)
- Done:
  - interceptors climb above and behind (sun side for Regulars and Aces), bounce, zoom away and repeat; they are vectored by ground control;
  - the Me 262 makes slashing passes and extends, never slowing to turn;
  - fighter-bombers dive-bomb, fire rockets or strafe the target range with aimed releases, come round again, then head home;
  - bounced fighter-bombers jettison, defend and go home;
  - leader and wingman pairs;
  - the sun fixed for 15 July 1944, 15:00, with glare hiding aircraft;
  - damaged pilots break off;
  - flak fires at AI aircraft too, its accuracy following the AI level;
  - watch mode;
  - `npm run sortie`.
- Tests: 1,366 pass. Duels: Aces won 93 of 96 against Novices.
- Known issues:
  - interceptors usually catch fighter-bombers after their attack, not before;
  - Ace rocket accuracy is better than history suggests (tuning candidate);
  - Me 262 against a chasing P-38 ends undecided;
  - main.js is at 391 lines (near the 400-line guide).

### What Mike should test (part B)
1. **Fw 190 against fighter-bombers.** Fw 190, Chartres, target range on, opponents 2 × Typhoon Regular, usual role, air start 3,000 m. Two Typhoons come in from the west with rockets and attack the targets. Dive on them: they should fire off their rockets and turn for home when they see you coming.
2. **Typhoon against interceptors.** Typhoon with rockets, target range on, opponents 2 × Fw 190 Ace. The pair climb above you, from the sun side, and dive on you, then zoom away.
3. **Watch mode, bombing.** Watch: Ace, with the P-47 or Typhoon loaded and the target range on. The AI flies your aircraft and attacks. Press V for the target view and C for the chase view.
4. **Watch mode, the jet.** Watch: Ace, Me 262, with 2 × Typhoon fighter-bombers. Look for slashing passes at high speed.
5. **Flak.** Flak follows the AI level ("as the AI") and fires at the AI Typhoons over a German target range.

## Pilot g limits raised; g meter through blackout (31 Dec 2026, D64)
- Grey-out from +5 g, blackout at +6 g, G-LOC at +6.7 g; the g meter stays visible in blackout and redout.

## Phase 6 part A: AI pilots that fly and fight (31 Dec 2026, D63)
- Several aircraft at once; AI through the same controls and physics; rounds hit any aircraft but their shooter.
- Steering, ground avoidance, gunnery, dogfight (attack, break, energy), emergency power; Novice, Regular, Ace.
- Test panel: opponents 1/2/4, type, skill. Tab marks enemy aircraft; target view follows them.
- `npm run duel`: AI against AI with no graphics; Aces win nearly every decided fight.
- Tests: 22 new (steering for all seven types, g limit, gunnery lead, fire rules, same controls, no self-hits, Ace beats Novice in most runs).

### What Mike should test (part A)
1. Typhoon or P-47, Opponents 1, Fw 190, Regular; air start. Tab marks the enemy; turn to meet him and fight. Watch him get behind you, fire, and break when you get behind him.
2. Try Novice and Ace: the Novice should be easy (he greys out and shoots from too far); the Ace hard.
3. Two or four opponents.
4. As the German side, opponents P-47 or Typhoon.
5. Frame rate with four opponents.

## Phase 5 part C: flak and aircraft damage (31 Dec 2026, D62)
- Flak at the bridge, yard, airfield and with the column (German), and at the landing grounds (Allied, against the German player); on/off and accuracy on the panel.
- Damage zones and effects: engine, coolant, oil, fuel, fire, controls, structure, pilot; trails and notices; damage line on F3.
- Tests: 23 new (flak data, lead and hits, reaction, sides, self-destruct; zones; every damage effect; undamaged flight unchanged).

### What Mike should test (part C)
1. Target range with flak on (Regular): attack the bridge or the yard; watch the tracer and puffs; take some hits and read the notices and F3 damage line.
2. A coolant hit (Typhoon, Mosquito, P-38, Bf 109): glycol trail, overheating, the engine seizes about a minute later. A P-47 or Fw 190 shrugs off more.
3. A fire: dive fast to blow it out, or the wing fails in about 45 s.
4. Try Novice and Ace accuracy; flak off.
5. German side: fly near an Allied landing ground and meet Bofors and quad .50s.

## Sound: weapons and engines (31 Dec 2026, D61)
- Guns by calibre, rockets, bomb release and whistle, bursts with distance delay, target hits; engine notes by type, jet whine, wind.
- ; turns sound on and off; volume slider on the panel. Sound starts with Start.
- To check: each aircraft's engine; guns and cannon; rockets; a bomb in the weapon view (whistle, then the boom); a distant burst arriving late.

## Phase 5 part B: ground targets (31 Dec 2026, D58)
- Target range around the chosen airfield (tick box): train, rail yard, bridge, tank column, parked vehicles, parked aircraft, all on the real map and marked on M.
- Armour by face, penetration by range and angle; bursts by scaled distance; damaged targets smoke, destroyed ones burn; notices.
- Own bomb blast: destroyed when very close, airframe weakened further out.
- Target view (V), Tab for the next target.
- Tests: 34 new, including one kill per target type with a suitable weapon (the exit check in miniature) and the target range on the real map at Évreux.

### What Mike should test (part B, the Phase 5 exit check)
1. Tick "Target range", choose an airfield (Évreux is a good one), aircraft and loadout, and start. M shows the targets.
2. Destroy each type with a suitable weapon: trucks, half-tracks, the locomotive, wagons and parked aircraft with guns; tanks with rockets, bombs or a burst of cannon fire (D59: about 9 hits of 20 mm or 3 of 30 mm; machine guns should not stop a Tiger); the bridge with a large bomb.
3. Tab marks a target (name, distance, arrow; D60), Tab again for the next, Shift+Tab hides it; V has a target view.
4. Release a bomb with an instantaneous fuze from very low: the blast should damage or destroy your aircraft.
5. Frame rate over the target range.

## Rocket appearance (31 Dec 2026, D57)
- Rockets drawn longer; flame while the motor burns; white smoke trail.
- Mike confirmed part A works (all rockets, bombs and guns; 75 fps).

## Place names within 10 miles (31 Dec 2026, D56)
- Town and airfield names float above them within 10 miles; O turns them on and off.
- To check: fly over Normandy or near Paris; are the names readable and not too cluttered?

## Phase 5 part A: weapons (30 Dec 2026, D55)
- Guns at their real rates, ammunition and positions; rounds with drag fitted to the German firing tables; tracers; harmonised wing guns.
- Reflector gunsight in the cockpit view.
- Rockets (RP-3, M8) in pairs or salvo; bombs (US, British, German) with fuze choice; stores' mass and drag; jettison.
- Loadout and bomb fuze on the test panel; ammunition and stores on the status line.
- Weapon view (V): follows a bomb or rocket down.
- Tests: 28 new (data traceable, firing tables, rocket speed, bomb fall, rate of fire, triggers, harmonisation, stores, Typhoon rocket speed loss).

### What Mike should test (part A)
1. Choose the P-47, loadout "6 × M8 rockets + 2 × 500 lb", air start at 1,000 m. In the cockpit view the sight shows; fire the guns (trigger) at the ground in a shallow dive: tracers converge on the sight at about 300 m and dust kicks up where they strike.
2. T fires a pair of rockets, Shift+T the rest; Q (or button 8) drops the bombs; V to the weapon view to follow them down and see them go off.
3. Typhoon with 2 × 1,000 lb: note how the stores slow it and how it feels lighter after release; try the long-delay fuze from low level.
4. Fw 190: trigger fires the MG 131s, thumb button the MG 151s; the status line counts the rounds.
5. Frame rate while firing.

## Luftwaffe runways camouflaged; taxiways and aprons (30 Dec 2026, D54)
- No runway markings (post-war practice); the white threshold bars are gone. Concrete runways toned down with patches and painted hedge lines (moderate).
- Concrete taxiway beside each Luftwaffe runway, tracks into the pens, aprons near the ends and before the hangars; paved for the wheels.
- To check: runway start at Évreux or Juvincourt, taxi along the taxiway to a pen; on finals, is the runway still easy enough to find?

## Airfields: trees cleared, runway surfaces checked (30 Dec 2026, D53)
- No tree within 500 m of any runway; forest ground there now farmland.
- Luftwaffe runways concrete (9 confirmed or implied, 7 estimated). Landing grounds drawn as square mesh (green grid), hessian (A-12, dark brown) or steel planking (A-13, grey).
- Runway lengths and headings from the airfield articles at 11 fields.
- To check: runway starts at Juvincourt, Chartres, A-12 Lignerolles and A-13 Tour-en-Bessin; trees cleared and the runway look.

## Trees off the railways, hedgerows removed (30 Dec 2026, D52)
- No tree within 10 m of a railway, so lines through woods run in a clear strip.
- Bocage hedgerows gone: shaded small fields with scattered trees along their edges.
- To check: a railway through a wood (e.g. west of Évreux) and the bocage west of Caen (Villers-Bocage).

## Railway track: rails on sleepers (30 Dec 2026, D51)
- Railways now drawn as two black rails on light-brown timber sleepers with grey ballast, at twice real size so they show from the air (6.4 m strip). Sidings the same. Single track only (no double-track data).
- To check: fly low (100-300 m) along a main line, e.g. out of Paris or along the Seine, and say whether the rails and sleepers are clear enough, and the frame rate.

## Roads, railways, stations (30 Dec 2026, D50)
- **Fixed:** roads, railways and rivers were never drawn (the strips faced downwards); now visible.
- **Roads** mid grey; **avenues** of three rows of trees along main and secondary roads near the aircraft; **railway stations** as brown buildings with platforms (866).
- **Test:** fly low near Chartres: grey roads with tree-lined avenues, the railway and the brown station by the cathedral.
- **Tests:** 1,156 pass.

## Phase 4 part B: done (D49)
- **Towns:** houses with pitched roofs near the aircraft; a church with a spire at each of 13,210 church sites.
- **Landmarks:** Chartres, Rouen, Reims, Amiens, Beauvais, Évreux and Orléans cathedrals and the Eiffel Tower, at their real heights.
- **Countryside:** 1944 forests (70% of today's), trees near the aircraft, small field strips in summer colours, the bocage with hedgerows west of Caen and in the Pays d'Auge, minor roads near the aircraft.
- **Airfields:** hangars, control buildings, dispersal pens and windsocks (Luftwaffe); tents and windsocks (landing grounds).
- **Sky:** hazy summer horizon.
- **Frame rate:** 75 frames per second in Chrome over Paris, Chartres and the bocage.
- **Known:** trees, hedges and buildings are not solid yet. The 2D map still shows today's forests.
- **Tests:** 1,151 pass; validation unchanged.

## What Mike should test (Phase 4 exit check)
1. **Landmarks:** air start at Chartres, 600 m: the two unequal spires of the cathedral stand out over the town. Fly north-west to Rouen's 151 m spire, or east to Paris and the Eiffel Tower.
2. **Bocage:** runway start at B-2 Bazenville or another Normandy landing ground; fly low south of Bayeux and see the hedged fields; the open Caen plain lies to the east.
3. **Airfields:** runway start at Évreux or Châteaudun: hangars on one side, pens on the other, a windsock near the threshold.
4. **Exit check:** from a runway start, fly to a named town about 50 km away using landmarks and the M map, then return and land.
5. **Frame rate:** tell me if it drops below 60 anywhere (the status line shows it).

## Flaps in 10° steps (30 Dec 2026, D48)
- **F or button 6:** flaps down 10°. **Shift+F or button 4:** up 10°. The Mosquito's last step reaches 45°.
- **Fw 190:** keeps its three positions (up, 10° take-off, 60° landing).
- **Test:** in each aircraft, press F repeatedly and watch the F3 flap reading step 10°, 20°, …; Shift+F steps back up. Fw 190: 10°, then 60°.
- **Tests:** 1,105 pass; validation unchanged.

## Flap speed limits and damage (30 Dec 2026, D47)
- **Limits:** each aircraft has a take-off and a fully-down flap limit speed (P-38 and Mosquito from their manuals; others estimates).
- **Over the limit:** a warning; beyond 5% over, damage builds: the flaps jam, then one tears away and the aircraft rolls towards the torn side. A restart repairs them.
- **P-47:** blow-up flaps ease back with speed (NACA S17), so they protect themselves.
- **Test:**
  1. Bf 109 at 3,000 m, 450 km/h: press F twice (full flap). A warning, then "flaps bent and jammed", then "flap has torn away": the aircraft rolls; hold it with aileron.
  2. Restart, slow below 260 km/h and lower full flap: no warning.
  3. P-47 at 450 km/h: select full flap; the F3 panel shows the flaps staying nearly up, with no damage.
- **Tests:** 1,100 pass; validation unchanged.

## Trim, flaps, rigging and stability (30 Dec 2026, D46)
- **Joystick:** button 5 is now trim nose down (trim tab up), button 3 nose up. A saved layout is swapped automatically.
- **F3 panel:** trim in degrees of tailplane angle (+ nose up, range ±3.9°); flaps in degrees.
- **Flap lever:** three stops per aircraft: up, its real take-off angle, fully down (Me 262 20°/50°, Mosquito 15°/45°, P-47 20°/40°; others estimated).
- **Rigging:** every aircraft flies level hands-off with trim 0° at cruise (350 km/h indicated at 3,000 m; Me 262 at 8,400 rpm, about 750 km/h).
- **Stability:** lowered to a typical 10% of chord, so trim changes far less with speed: every aircraft trims hands-off from 300 to 650 km/h. The aircraft are livelier in pitch (about 1.6× the g per stick movement at high speed).
- **Validation:** every counted row still within 10%. Tests: 1,078 pass.
- **Test:**
  1. Air start in the Me 262 at 3,000 m, 750 km/h, throttle to 8,400 rpm (about 96%): it should hold height with trim near 0°.
  2. Slow to about 450 km/h: about +1° nose-up trim (button 3) holds it hands-off.
  3. Press F (or buttons 4/6): flaps step 0° → 20° → 50°.
  4. In any aircraft, check that high-speed pitch feels controllable; if it is too lively, lower the pitch sensitivity in the J screen and tell me.

## Autopilot added (30 Dec 2026, D45; not historical)
- **H** (or an assignable joystick button in the J screen) switches it on or off. It holds the heading and height you had when you pressed it: rolls level first, then turns back (up to 20° of bank) and climbs or descends (up to 5 m/s, about 1,000 ft/min) to the held height.
- Moving the stick or rudder past about a third of its travel hands control back ("Autopilot off: you have control"). It will not switch on on the ground, and switches off on touchdown, a crash or restart.
- Throttle, trim, flaps and gear stay with you. The status line shows the held heading and height.
- **Test:** in level flight press H, let go of the stick: height and heading should hold. Switch on in a gentle climbing turn: it levels out and returns to the heading and height at the moment you pressed H. Move the stick firmly: control comes back to you.
- **Tests:** 1,015 pass; every aircraft holds within 2° and 20 m at slow and fast cruise, and recovers from a steep bank without exceeding about 2.5 g.

## Pilot g limits amended (30 Dec 2026, D44)
- **Positive g:** grey from +4.1 g, full blackout at +4.7 g, loss of consciousness (G-LOC) when held past +5.4 g.
- **Negative g:** red from −2 g, full redout at −3 g, incapacitated when held beyond −3 g.
- **Out of action:** the stick, rudder and brakes are released (the aircraft flies on its trim) until 12 s after the g eases; throttle and levers stay put. Same for AI pilots.
- **Timing:** effects build over 3 s, so a brief jab past a limit only greys the view; vision clears over 4 s.
- **Test:** at about 300 mph pull hard and hold: the view greys, goes black, then F3 shows "PILOT UNCONSCIOUS" and the stick stops answering; it comes back about 12 s after the aircraft eases the pull. Push hard over for a few seconds for the red equivalent.
- **Tests:** 978 pass.

## Phase 4 part A: done
- **The map:** the whole area, latitude 47.0-50.2 N, longitude 1.0 W-4.5 E, from OpenStreetMap and Copernicus elevation, corrected to 1944: no motorways, high-speed lines or post-war ring roads and reservoirs; towns shrunk to their 1936 size (D43, docs/MAP_DATA.md).
- **3D world:** terrain coloured by fields, forests, water and towns; rivers, railways and main roads; towns as simple blocks; streamed in 10 km tiles around the aircraft.
- **Airfields:** 16 Luftwaffe airfields and 12 Allied landing grounds in Normandy, with sourced positions. Runway starts and air starts are at the airfield you choose.
- **2D map (M):** drag to move, wheel to zoom, C to centre on your aircraft; a lettered 10 km grid.
- **Tests:** 975 pass; the build succeeds; validation unchanged.

## What Mike should test (Phase 4 part A)
1. **Runway start at an airfield:** choose an aircraft, Start "Runway", and an airfield (your side's fields are listed first). Take off.
2. **Navigate by landmarks:** press M; find your arrow, then pick a town about 50 km away (for example Évreux to Rouen, or B-6 Coulombs to Caen and on to Lisieux). Fly there by following the rivers, railways and roads, checking the map as you go.
3. **Return and land** at your airfield.
4. **Tell me:** whether the rivers, railways, towns and forests are recognisable enough to navigate by, and what you'd most like improved in part B.

## Phase 3: done
- **Three new aircraft**, each validated against period sources (FLIGHT_VALIDATION.md). Every counted row is within 10%:
  - **P-38J-25:** Wright Field flight tests (S49, S50, S51).
  - **Mosquito FB VI:** A&AEE trials and the Merlin 25 chart (S13, S14, S53).
  - **Me 262:** RAE flight tests and the US handbook (S18, S47).
- **Engines as a list:** thrust at each engine, so a dead engine yaws the aircraft. The four Phase 1 fighters are unchanged.
- **Engine-out exit check:**
  - **P-38:** flies on one engine down to 119 mph (manual: 130).
  - **Me 262:** minimum control speed 245 km/h (handbook: 260).
  - **Feathering:** a feathered propeller climbs better than a windmilling one, for both twins.
- **Jet engine:** slow spool-up, compressor stall, flame-out, relight limits, exhaust temperature (S47).
- **Nosewheels** (P-38, Me 262; the Me 262 steers with its brakes, S47), **automatic slats** (Me 262), and wheels drawn on all aircraft.
- **Controls:** K, L, N (D38); two-needle engine dials; the jet's gauges.
- **Tests:** 918 pass; the build succeeds.

## What Mike should test (Phase 3 exit)
1. **Each new aircraft:** a runway start, take-off, circuit and landing.
   - **Mosquito, P-38 and Me 262:** their tail or nose wheels castor. Steer on the ground with the brakes: hold button 12 and push the rudder the way you want to go (D40), or use the separate left and right brakes, U and I, or the buttons you give them in the J screen (D41). The Me 262's rudder does nothing on the ground (S47); the Mosquito's tailwheel now resists the take-off swing, so the rudder can hold it (D42).
2. **Twin engine failure** (P-38 or Mosquito, air start):
   - press K until the readout says "throttle moves L", then L to stop the left engine;
   - hold the heading with right rudder and rudder trim;
   - press N to feather the propeller and watch the climb improve;
   - below about 140 mph at full power the rudder can no longer hold it.
3. **Me 262 engine handling:**
   - push the throttle slider from idle to full in one go: a compressor stall message, and the exhaust temperature needle climbs; throttle back to clear it;
   - open the throttle slowly instead: about 13 seconds from idle to full power;
   - at 10 km close the throttle: flame-out. Below 4 km and at about 300 km/h, press L (twice if needed: off, then on) to relight.
4. **Tell me:** how the twins feel on one engine, and whether the jet's slow throttle feels right.

## Decisions
- **P-38 stall:** Mike accepted the model's figures, 121 mph clean and 94 mph flaps down at 19,000 lb (D39).

## Phase 2 part B: done
- **Ground handling:** wheels on springs, tyre grip, differential brakes (Space or button 12, steered with the rudder), steerable tailwheel, gear that takes time to move and stays down with weight on the wheels. Crashes: belly, wingtip, propeller, or too hard a landing (D36).
- **Runway and grass-strip starts** in the panel, beside the air start.
- **Views (V or thumb button):** cockpit with a simplified gunsight (the hat looks around), chase, and free look (mouse drag or hat) (D37).
- **Blackout and redout:** grey from 4.5 g, black at +6 g; red at −2 g; builds over 3 s, clears over 4 s (D37; limits since amended by D44).
- **Temporary airfield:** paved runway, grass strip, windsock, hangars, trees.
- **Bf 109:** gains its 1.42 ata take-off power (S6, S7).
- **Take-off checks:** reported in FLIGHT_VALIDATION.md, not counted (D36).
- **Tests:** 630 pass; all counted validation rows within 10%.

## What Mike should test (Phase 2 exit: a circuit in each aircraft)
1. **Choose and start:** pick an aircraft, set Start to "Runway (paved)" or "Grass strip", and press Start. Press the trigger once so the stick is seen.
2. **Before take-off:** hold the brakes (button 12, or Space) and set flaps down one stop for take-off (button 6). Set full throttle on the slider; for the German aircraft, button 7 for take-off or emergency power.
3. **Take-off run:** release the brakes. Keep straight with the twist rudder; the aircraft swings left as the tail comes up. Ease the stick forward to raise the tail, then back gently to lift off at about 180-200 km/h (110-125 mph).
4. **Climb out:** gear up (button 11), flaps up (button 4).
5. **Circuit:** a left-hand circuit at about 300 m (1,000 ft). V changes view; the hat looks around in the cockpit.
6. **Approach and landing:** gear down, flaps down. Approach at about 1.3 × the stall speed (roughly 220 km/h / 140 mph), close the throttle over the runway, and hold the nose up for a three-point landing. Brakes (button 12) to stop; the rudder steers the brakes.
7. **Watch for:** a ground loop if the rudder is late; nosing over if you brake hard at speed; a crash message if you land too hard.

Tell me how each one handles on the ground and in the circuit.

## Phase 2 part A: done
- **Joystick:** the Logitech Extreme 3D Pro, using Battle of Britain's joystick code and screen (J or F2), at Mike's request (D35). It replaces the Dawn Patrol code (D33).
  - **Screen:** "Set neutral", sensitivity and dead-zone choices, and axis and button menus.
  - **Button layout:** as in Battle of Britain.
  - **Keychron fix:** the game now picks the Logitech stick even though Chrome lists the Keychron keyboard receiver first.
- **Input mapper:** keyboard and joystick together. Keys typed into the panel's boxes no longer move the controls (a Phase 1 known issue, fixed).
- **Trim:**
  - elevator trim on stick buttons 3 and 4;
  - rudder trim on 11 and 12 (keys , and .). The Bf 109 has no rudder trim (S11).
- **Instrument panel** along the bottom, in each nation's units: airspeed, horizon, altimeter, climb, compass, turn and slip, rpm, boost (in Hg, lb or ata), g.
- **Tests:** 575 pass; the build succeeds.

## What Mike should test (part A)
1. **Start:** run `npm run dev` and open the address it prints (or the live site, after the push). Press the trigger once so Chrome sees the stick; the line under the title then says "joystick".
2. **Check the stick (J or F2):**
   - the bars move with the stick, twist and slider;
   - with hands off, press "Set all neutral" so the twist reads 0.00;
   - choose sensitivity and dead zones if you wish (as in Battle of Britain).
3. **Fly each of the four from an air start** with the stick, the twist rudder and the slider throttle.
4. **Stick buttons (Battle of Britain layout):**

   | Button | Action |
   |---|---|
   | 5 / 3 | trim nose up / down |
   | 4 / 6 | flaps up / down |
   | 11 | gear |
   | 7 | emergency power or MW 50 / water injection |
   | 9 | P-47 dive flaps |

   - Rudder trim stays on the keyboard (, and .) until you assign buttons in the J screen.

5. **Re-run the Phase 1 checks:**
   - top speed;
   - stall and wing drop;
   - spin and recovery;
   - the P-47 dive and its dive flaps;
   - the g warnings.

   Tell me how each aircraft feels.

## Phase 1: done
- **Research (Step 0):** DB 605 AM data sheet (S42), Messerschmitt's calculated G-14/U4 performance with MW 50 (S43), War Thunder estimates for the Typhoon, 109 and 190 (S44-S46). The figures are recorded in AIRCRAFT_DATA.md.
- **Physics (src/physics):**
  - atmosphere;
  - lifting surfaces (left and right wing, tailplane, fin);
  - supercharged engine with time-limited ratings;
  - propeller by momentum theory;
  - compressibility and the P-47's dive-recovery flaps;
  - airframe and pilot g limits;
  - the 120 Hz flight model;
  - the steady-flight solver.
  - Method: D24.
- **Aircraft files (src/aircraft):** P-47D-30, Typhoon Mk Ib, Bf 109 G-6 (MW 50) and Fw 190 A-8. Every number is marked sourced, estimate or calibrated, and a test checks it.
- **Validation (docs/FLIGHT_VALIDATION.md, `npm run validate`):** all 30 rows pass within 10%. The German landing speeds are compared through a 1.15 touchdown margin (D29). The P-47 stall is an accepted estimate (D30).
  - Every level speed passes, most within 3.5%, including the Bf 109's eight calculated G-14 figures with gondola guns.
  - The calibration rules and shared estimates are D25 and D26.
- **Handling tests:**
  - trimmed hands-off flight;
  - stall with wing drop;
  - spin and recovery;
  - left torque swing at full power and low speed;
  - compressibility tuck and the dive-flap relief;
  - overstress and break-up;
  - pilot blackout and redout reported.
- **Browser:** air start in any of the four, keyboard flying, chase view, F3 flight-data readout in each nation's units. Checked in Chrome: 75 frames/s (this screen's maximum), no console errors.
- **Tests:** 478 pass. The build is 556 KB.

## What Mike should test (npm run dev, then open the address it prints)
1. **Choose an aircraft** in the panel (top right), keep 3000 m and 450 km/h, and press Air start. It should fly level hands-off, drifting only slowly. Press F3 to hide or show the flight data.
2. **Top speed.** Hold + until throttle 100%. For the German aircraft press E for emergency power or MW 50, or for the P-47 water injection. Fly level and watch the speed settle (about a minute):
   - P-47 near 389 mph TAS with water injection;
   - Typhoon near 420 mph TAS;
   - Bf 109 near 630 km/h TAS with MW 50;
   - Fw 190 near 611 km/h TAS on emergency power.
   (These are the model's figures at 3000 m and full weight. The readout shows TAS beside IAS.)
3. **Stall.** Throttle to 0, hold ↓ (stick back). The nose rises, the speed falls, STALL shows, and a wing drops.
4. **Spin.** In the stall, hold ↓ and X (right rudder) for several seconds. To recover: rudder against the rotation, stick forward until the rotation stops, then centralise and ease out of the dive.
5. **P-47 dive.** At 7000 m or more, dive steeply at full power. Above about Mach 0.72 the nose tucks down and the elevator goes heavy. Press B (dive flaps) and the tuck largely goes.
6. **g.** Pull hard at speed: the g reading climbs. Above +4.1 g it warns that the pilot is greying out (limits amended by D44). Past the airframe's limit it warns of overstress, then structural failure.

## Phase 1: left
- **Mike's browser check: deferred (29 Dec 2026).** Keyboard flying proved too hard for a fair test, so Mike's hands-on check of the four aircraft waits until the Logitech Extreme 3D Pro joystick works in the game, which is the first item of Phase 2. The Phase 1 exit check (validation table within 10%) is met.
- **First publication (29 Dec 2026):** done.
  - Repository: https://github.com/mdayv261/WW2-GroundAttack1944 (public).
  - Live game: https://mdayv261.github.io/WW2-GroundAttack1944/
  - GitHub Actions run 52492745561 tested, built and deployed. The live page serves the same build as the local one (index-DEH7_cyT.js) and was checked in Chrome: it flies, with no console errors.
  - GitHub gives a notice (not a failure) that its standard actions move from Node.js 20 to 24.

## Added after Phase 1
- **Me 262 A-1 Pilot's Handbook** (USAAF, Wright Field, 10 Jan 1946), supplied by Mike: recorded as S47 (D32). It settles the Me 262's length and weight, and gives the engine limits, jet throttle rules, speed limits, stall, single-engine and climb speeds for Phase 3.

## Phase 1: known issues
- **Spin direction.** With right rudder, the P-47 and Bf 109 sometimes spin left: the left wing stalls first and its roll wins. Recovery works when the rudder opposes the actual rotation. To review with the Phase 2 handling work.
- **Slow left roll.** Hands-off at cruise all four roll slowly left (about 1-2° per second). The pilot holds a touch of right stick; rudder and aileron trim come in Phase 2.
- **Typhoon engine curve.** Its power against height is estimated and fitted (no Sabre IIA curve found), and its fitted drag is low for the type.
- **Keyboard focus.** Keys typed into the panel's boxes also move the controls. Phase 7's menus replace the panel.



## Phase 0: done
- **Documents:**
  - CLAUDE.md;
  - docs/GAME_SPEC.md, AIRCRAFT_DATA.md, MAP_DATA.md, DECISIONS.md (D1-D11) and this file;
  - README.md.
- **Skeleton:**
  - Vite and Three.js page with a blue sky, the sun and a flat ground;
  - a frame-rate and physics-step counter;
  - a map-data credit line.
- **Fixed-step loop:** a 120 Hz loop and its tests. The tests check 120 equal steps per second at 30, 60, 75 and 144 frames/s, the catch-up cap after a stall, and the blend fraction.
- **Data test:** every figure in AIRCRAFT_DATA.md cites a known source and has a valid confidence level. 206 figures were checked.
- **Deploy file:** `.github/workflows/deploy.yml` tests, builds and publishes on a push to main. It has not been pushed.
- **Aircraft research:** 40 sources and 206 figures in total.
  - **Second pass (Wikipedia, D12):** after Mike allowed Wikipedia as a gap-filler (D12), 18 Wikipedia articles were added. Each is recorded with its revision number.
  - **Fw 190 A-8:** Focke-Wulf and RLM data sheets. Wikipedia agrees, which raised several figures to "high".
  - **Bf 109 G-6:** RLM sheet, Messerschmitt records, Luftwaffe dive limits and the AFDU trial. Span, length and rounds per gun now come from Wikipedia.
  - **Mosquito FB VI:** Pilot's Notes engine limits and A&AEE tests. Wing, guns, bomb series and fuel come from Wikipedia.
  - **P-38J:** 1945 AAF manual and the NASM record. Wikipedia confirms the J-25 dive flaps and boosted ailerons, and gives P-38L weights and power.
  - **Me 262 A-1a:** 1945 RAE flight tests, the NASM record and Wikipedia. The KG 51 detachment in France is now sourced: 20 July to 30 August 1944.
  - **P-47D:** NACA D-30 report plus Wikipedia (D-40 specification): size, weight, power with water injection, speeds and ceiling.
  - **Typhoon Mk Ib:** Wikipedia (Mason 1991 as its reference): size, weight, Sabre IIA, top speed, climb, ceiling, stall, guns and stores.
- **Map research:**
  - licences: OSM ODbL, Copernicus DEM and IGN Licence Ouverte 2.0;
  - measured download sizes;
  - a published-size budget under 60 MB;
  - the 1944 correction rules and the first assumptions.
- **Build:** `npm run build` makes a 524 KB site.

## Phase 0: left
1. **Variant decisions:** done (D14, D16).
2. **Smaller gaps.** These are listed in AIRCRAFT_DATA.md "Open research gaps": dive and g limits for the Allied fighters, rounds per gun for the P-47, Mosquito and Me 262, and the P-38J engine ratings. They can be filled at the start of Phase 1 or Phase 3, when each aircraft is built.
3. **Exit check.** "Every figure sourced; test runs" is now met: every recorded figure has a source, and the 218 tests pass.

## Known issues
- **Missing archive documents.** wwiiaircraftperformance.org returns "not found" for its P-47, P-38 and Typhoon pages and files.
- **Blocked museum sites.** The NMUSAF site blocks automated reading (403). The RAF Museum's collection pages were not found at the expected addresses.
- **Vitest warning.** Vitest prints a warning that Node 25 is not on its list. Tests run correctly, and the deploy uses Node 24.
- **Repository not created.** The GitHub repository is not created yet; its name is chosen (D23). Creating it and pushing need Mike's go-ahead.

## Decided 29 Dec 2026
- **P-38J-25 rockets** included (D17); **no WGr 21** (D18); **units by nation** (D19); **German ground control in German** (D20); **no escorts** (D21); **map download approved** (D22); **repository name** chosen (D23).
- **P-47:** the D-30 with dive-recovery flaps (D14).
- **Bf 109 G-6:** with MW 50 boost (D16).
- **G limits:** each airframe has its own structural limit (P-47D-30: -5/+12 g); pilots have no g-suit: blackout +4.7 g, G-LOC +5.4 g, redout -3 g (D15, amended by D44).

## Phase 1 decisions (29 Dec 2026)
- **German landing speeds:** compared through a 1.15 touchdown margin (D29).
- **P-47 stall:** the estimate of about 111 mph clean is accepted (D30).
- **GitHub:** the repository is created and the first push published (D31).

## Phase 0 questions
All answered (29 Dec 2026):
- **P-38J-25 rockets:** included as an accepted deviation (D17).
- **German WGr 21 rockets:** left out (D18).
- **Display units:** follow the aircraft's nation (D19).
- **German ground control:** speaks German (D20).
- **Escorts:** none; lone fighter-bombers only (D21).
- **Map download and tools:** approved for Phase 4 (D22).
- **Repository:** named `mdayv261/WW2-GroundAttack1944` (D23); not created yet.

## Historical problems found
See AIRCRAFT_DATA.md "Historical problems found so far" and DECISIONS.md D9. In short:
- **Me 262 role:** accepted deviation.
- **P-38J rockets:** 1945 evidence only.
- **Bf 109 G-6 1.42 ata:** cleared at an unknown date.
- **Fw 190 A-8 increased boost:** not yet approved in March 1944.
- **WGr 21:** an anti-bomber weapon.
- **P-47D-30 dive flaps:** dating to be sourced.
- **P-38J dive flaps:** only the last 210 J models had them, and 200 field kits for Europe were lost in March 1944.
- **Typhoon tail failures:** these continued despite Mod 286.
- **Wikipedia variants:** some Wikipedia specifications are for a neighbouring variant (P-47D-40, P-38L, Mosquito B XVI); only figures that carry over are used.
