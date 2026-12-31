# Design Decisions

Each entry records what was decided, why, and when. Newest entries go at the bottom.

---

## D1. Toolchain and versions (29 Dec 2026, Phase 0)
**Decision:**
- **Tools and versions:** Vite 8.3.4 (dev server and build), Three.js 0.186.1 (3D), Vitest 5.0.3 (tests).
- **Exact pins:** each is pinned to an exact version in `package.json`, with no `^` ranges.
- **Node versions:** this Mac runs Node 25.9.0. GitHub's build machine uses Node 24.

**Why:**
- **Same as the other games.** These are the versions the other two WW2/WW1 games use, so Mike's projects stay consistent.
- **Deliberate upgrades.** Exact pins stop a later `npm install` from silently changing behaviour. Upgrades are logged here.
- **Node 25 warning.** Vitest 5.0.3 lists Node 22, 24 and 26 or later, not the odd-numbered Node 25. It prints a warning but runs correctly here. The deploy uses Node 24, which is supported.

**Licences:** Three.js, Vite and Vitest are MIT-licensed. Map data licences are in docs/MAP_DATA.md.

## D2. Module map (29 Dec 2026, Phase 0)
```
src/
  core/      fixed-step loop, constants, shared maths              (Phase 0)
  render/    Three.js scene, cameras, models, effects              (scene in Phase 0)
  physics/   rigid body, atmosphere, aerodynamics, engines, propellers, jets, ground contact
  aircraft/  DATA FILES ONLY: one per aircraft, every figure traceable to docs/AIRCRAFT_DATA.md
  input/     keyboard, mouse, joystick -> a ControlInput object
  weapons/   guns, rockets, bombs, ballistics, gunsights
  damage/    aircraft systems damage; ground-target strength
  ai/        pilot behaviour (interceptor, attacker, Me 262) -> a ControlInput object
  world/     terrain, sector loading, roads/rail/rivers/towns, airfields, trains, flak
  mission/   briefing, objectives, ground control vectoring, results
  ui/        menus, 2D map, instruments, HUD, F3 debug overlay
  audio/     synthesised engines, guns, explosions, warnings
scripts/     map data pipeline, flight validation
tests/       one test file per module
```
Each folder is created in the phase that needs it, so the repository never holds empty scaffolding.

## D3. Data flow (29 Dec 2026, Phase 0)
```
keyboard / mouse / joystick ─┐
                             ├─> ControlInput { pitch, roll, yaw, throttle, flaps, gear, fire, release, ... }
AI pilot ────────────────────┘                    │
                                                  v
                 fixed physics step (120 Hz): aerodynamics, engines, weapons, damage, ground
                                                  │
                                                  v
                    simulation state (position, quaternion, velocities, systems, stores)
                              │                                  │
                              v                                  v
             render: blends the last two states            audio, HUD, map, debug overlay
```
1. **One set of rules.** The player and every AI aircraft produce the same `ControlInput` and run through the same physics, weapons and damage code. This enforces the rule "no hidden AI advantage".
2. **Physics stays separate.** Physics never imports render, UI or audio code and never touches the page, so it is testable in Node and identical in tests and in the game.
3. **State flows one way.** Rendering, audio and the HUD read the state; they never change it.

## D4. Fixed physics step (29 Dec 2026, Phase 0)
- **Fixed step:** physics runs at a fixed 120 Hz (`src/core/constants.js`), driven by an accumulator loop (`src/core/fixedStepLoop.js`).
- **Blending:** the renderer receives a blend fraction (alpha) for smooth drawing.
- **Catch-up cap:** after a stall the loop runs at most 12 steps (0.1 s) in one frame and drops the rest. The game pauses briefly instead of lurching forward.
- **Why:** the same inputs give the same flight on every computer and in every test.

## D5. Units (29 Dec 2026, Phase 0)
- **Inside the simulation:** SI units throughout (m, kg, s, N, Pa, rad).
- **Display:** units are selectable, either mph and feet or km/h and metres. Whether the default follows the aircraft's nation (as in Battle of Britain) is an open question.

## D6. Period (29 Dec 2026, Phase 0, product owner)
- **Period:** June to August 1944, from D-Day to the liberation of Paris.
- **What follows from it:**
  - full invasion stripes on Allied aircraft;
  - German airfields around Paris active;
  - Allied landing grounds in Normandy;
  - only stores in service in those months.

## D7. Sources (29 Dec 2026, Phase 0, product owner)
- **Allowed sources:**
  - museum records;
  - pilot's manuals and period flight test reports;
  - official histories;
  - recognised reference books;
  - NACA/NASA reports.
- **Archive scans:** scans and transcriptions of period documents hosted on archive sites (wwiiaircraftperformance.org, kurfurst.org, archive.org) count as the original document, labelled "scan on archive site". This is the same rule as Battle of Britain.
- **Not allowed:** Reddit, forums and game websites. (Wikipedia was excluded here; D12 changes that.)

## D8. Repository (29 Dec 2026, Phase 0, product owner)
- **Public repository:** `mdayv261/WW2-GroundAttack1944` is public, so free GitHub Pages can publish it.
- **Not yet created:** on 29 Dec 2026 the repository did not exist yet. The name was chosen later the same day (D23).
- **Not pushed:** nothing has been pushed.

## D9. Me 262 as an interceptor over France (29 Dec 2026, Phase 0, accepted deviation)
- **History:** in France in mid-1944 the Me 262 flew mainly as a fighter-bomber, not as an interceptor. The fighter-bomber completion was the A-2a. NASM says Hitler ordered about 30% of airframes completed that way (AIRCRAFT_DATA S19).
- **The game:** offers the A-1a as an interceptor flown by the player or by AI.
- **Accepted:** the product owner accepted this in the brief.
- **Not included:** R4M rockets, which came later than this period.

## D10. No code copied from the reference projects (29 Dec 2026, Phase 0)
- **What was taken:** Dawn Patrol and Battle of Britain were used only for the process, the document layout, the source-table format and the deploy workflow pattern.
- **Phase 0 code:** all of it was written fresh.
- **Adapting a module:** if a module looks worth adapting, Mike is asked first, one module at a time.

## D11. Reading scanned documents (29 Dec 2026, Phase 0)
- **The problem:** many period reports are scanned images with no text layer, and this Mac has no PDF renderer.
- **The approach:**
  - scans are read by eye from the page images;
  - the embedded page images are extracted from the PDFs with a small one-off Python script, kept in the session scratchpad and not in the repository;
  - figures read from a graph say so in Notes, with their reading accuracy.

## D12. Wikipedia allowed where other sources are lacking (29 Dec 2026, Phase 0, product owner)
- **Allowed:** Wikipedia may be used as a source for technical and period information about each aircraft (and its weapons and history) where museum records, manuals, test reports, official histories and reference books are lacking.
- **How it is used:**
  - **Gaps only.** It fills gaps. Where a period document gives a figure, the period document wins, and any disagreement is noted.
  - **Labelled.** Each Wikipedia source is listed with its article title, section and the revision date read, so the exact text can be found again.
  - **Confidence.** Wikipedia alone is `medium`. It is a summary of other works, mostly reference books, not an original record. A figure is `high` only if an independent period document or museum record agrees.
- **Why:** the archive site has removed its P-47, P-38 and Typhoon documents. Museum fact sheets block automated reading, so several aircraft had large gaps after the first research pass.
- **Replaces:** the "no Wikipedia" part of D7. The rest of D7 stands.

## D13. War Thunder wiki as a last-resort source (29 Dec 2026, Phase 0, product owner)
- **Allowed:** the War Thunder wiki (wiki.warthunder.com), a game company's site, may be used for **performance figures and weapon loadouts** only. It is a last resort: it fills a gap only where no museum record, manual, test report, official history, reference book or Wikipedia article gives a figure.
- **How it is used:**
  - **Grading.** Every figure taken from it is graded `estimate`, with the reason "game website, values may be tuned for gameplay".
  - **Cross-check.** Where another source already gives the figure, the War Thunder value goes in Notes as a cross-check only and never replaces the sourced figure.
  - **Labelled.** Each page is listed with its exact address and the date it was read.
- **Why:** Mike asked for it for the P-47D-30, where period sources found so far are thin.
- **Risk:** game values may be adjusted for balance, and a page may describe a different service variant (for example the in-game Chinese-service P-47D-30). Flight-model validation (the 10% check) still targets period or museum figures wherever they exist.
- **Replaces:** part of the "no game websites" rule in D7 and the brief, for this one site and these two kinds of data.

## D14. P-47D variant: D-30 with dive-recovery flaps (29 Dec 2026, Phase 0, product owner)
- **Decision:** the game models the P-47D-30 Thunderbolt, with its electrically operated dive-recovery flaps, bubble canopy and R-2800-59 with water injection.
- **Why:** this meets the spec's call for dive-recovery flaps "where fitted". It also has the most data: the NACA D-30 tests (S17) and the War Thunder D-30 page (S41).
- **Possible deviation:** when the D-30 first reached P-47 units in France is not yet sourced. If it was after August 1944, its presence in a June-August mission becomes a recorded deviation.

## D15. G limits: airframe structure and pilot (29 Dec 2026, Phase 0, product owner)
- **Two separate limits:**
  - **Airframe:** each aircraft has an airframe structural g limit, where it is damaged or breaks. For the P-47D-30 this is the War Thunder figure of about -5 / +12 g (S41, estimate). For the other aircraft, their sourced airframe limits are used (for example the Fw 190 A-8 design load factor of 6.0 at 4,450 kg, S4). Phase 1 settles how a design (limit) load factor relates to the break-up point, and asks Mike if a choice is needed.
  - **Pilot:** typical limits for a pilot without a g-suit, the same for every aircraft and both sides: **+6 g blackout** and **-2 g redout** (product owner's figures). **Amended by D44.**
- **Why:** this keeps the aircraft's strength and the pilot's tolerance apart, so a strong airframe such as the P-47 can survive more than its pilot can sustain.
- **Not yet decided (Phase 2):**
  - how fast the vision effects build up and recover (greying before full blackout, and time at g);
  - whether the AI pilots get the same effects. The default is yes, because the AI must follow the same rules as the player (D3).
- **To check:** whether any P-47 or P-38 units over France already used early g-suits in mid-1944. If so, the no-g-suit rule is a deliberate simplification to record.

## D16. Bf 109 G-6 with MW 50 (29 Dec 2026, Phase 0, product owner)
- **Decision:** the game models the Bf 109 G-6 with MW 50 methanol-water injection (the DB 605 A with MW 50, known as the DB 605 AM).
- **Sources:**
  - **Use:** 2 × 10 minutes of MW 50 per sortie (S6, RLM sheet of 20 Aug 1944);
  - **Power:** up to 1,800 PS for take-off and emergency (S40);
  - **Speeds:** 570 km/h at sea level and 650 km/h at full-throttle height (S6).
- **Historical note:** not every G-6 over France in June-August 1944 had MW 50. The G-14, the standardised G-6 with MW 50, reached the invasion front in July 1944 (S28). The game's G-6 therefore represents the better-equipped aircraft of that summer.
- **Still to find:** the MW 50 boost pressure (ata), and the power and speed against height with MW 50. These are needed for Phase 1 validation.

## D17. P-38J-25 carries rockets (29 Dec 2026, Phase 0, product owner, accepted deviation)
- **Decision:** the P-38J-25 can carry rockets: 4 × M10 triple-tube launchers with M8 4.5 in rockets (12 rockets), as listed for the P-38L (S25).
- **Why it is a deviation:** every source found puts rockets on the P-38L in 1945 (S15, S25), not on the P-38J in mid-1944.
- **Choice of rocket:** the M8, not the HVAR. The M8 was in use on P-47s in mid-1944 (S23), so it is the more period-like rocket. The P-38L's alternative of 10 HVARs is not offered.

## D18. No German air-to-air rockets (29 Dec 2026, Phase 0, product owner)
- **Decision:** the WGr 21 (21 cm) rocket is not offered on the Bf 109 G-6 or the Fw 190 A-8.
- **Why:** it was an anti-bomber weapon (S27), and the game's targets are single-engined fighter-bombers and twins without escort.

## D19. Display units follow the aircraft's nation (29 Dec 2026, Phase 0, product owner)
- **Allied aircraft:** mph, feet and ft/min. Manifold pressure in in Hg for US aircraft and boost in lb/sq in for British aircraft.
- **German aircraft:** km/h, metres and m/s. Manifold pressure in ata.
- **Override:** the menu option to change units is kept (spec: "units selectable"), but the default follows the aircraft.
- **Internally:** SI throughout (D5).

## D20. German ground control speaks German (29 Dec 2026, Phase 0, product owner)
- **Decision:** the vectoring calls (bearing, distance, height of the attackers) are in German.
- **To design in Phase 7:**
  - the exact period phrasing, with a source to be found;
  - whether calls are spoken (the browser's built-in German speech voice) or shown as radio text, or both;
  - whether an optional English translation line is offered. Mike to decide then.

## D21. No escorts (29 Dec 2026, Phase 0, product owner)
- **Decision:** Allied attackers fly as lone fighter-bombers with no fighter escort. The menu's "number of AI aircraft" (1, 2 or 4) sets how many attackers there are.
- **Both sides:** when Mike flies Allied, the opponents are the German interceptors (1, 2 or 4); there is no escort on his side either.

## D22. Map download and tools approved for Phase 4 (29 Dec 2026, product owner)
- **Approved:**
  - about 1.8 GB of OpenStreetMap regional extracts (nine Geofabrik regions) and about 130 MB of Copernicus GLO-90 elevation, downloaded once into `data/raw/` and never committed;
  - installing `osmium-tool` and `gdal` with Homebrew for the map pipeline.
- **Scope:** this approval covers Phase 4 as described in docs/MAP_DATA.md. A larger download, or a different data set, is asked again.

## D23. Repository name (29 Dec 2026, product owner)
- **Name:** `mdayv261/WW2-GroundAttack1944`, public. This matches the brief's live address (https://mdayv261.github.io/WW2-GroundAttack1944/) and the build setting in `vite.config.js`.
- **Not created yet.** Creating the repository on GitHub, and every push, still need Mike's go-ahead at the time (CLAUDE.md). This replaces the note in D8.

## D24. Flight-model method (29 Dec 2026, Phase 1)
- **Rigid body:** six degrees of freedom: position, velocity, orientation quaternion and body angular velocity, with a diagonal inertia.
  - Integrated by semi-implicit Euler at the fixed 120 Hz step.
  - The quaternion is renormalised every step.
  - The planned separate `rigidBody.js` was folded into `src/physics/flightModel.js`, which stays well under 400 lines.
- **Axes:** world +X east, +Y up, +Z south (as MAP_DATA); body +X forward, +Y up, +Z right. Three.js uses the same world axes, so the flight state's position and quaternion drive the 3D model directly.
- **Aerodynamics by component build-up:** left wing, right wing, tailplane and fin are separate lifting surfaces, each with its own local airflow (including rotation, sideslip, downwash at the tail, and slipstream and swirl at the tail).
  - Stability, damping, dihedral effect, wing drop at the stall and spins come out of this rather than being scripted.
  - Parasite drag (one zero-lift drag coefficient per aircraft, plus flaps, gear, cooling flaps, stores and compressibility) acts at the centre of gravity.
- **Engine:** each rating is a table of power against height from the data sheets.
  - Above the full-throttle height, power falls with intake density to a set power (D26).
  - The ram effect raises intake pressure.
  - Time-limited ratings (MW 50 2 × 10 min, Fw 190 increased boost 10 min) need the pilot to switch them off before another run can start.
- **Propeller:** constant speed, using momentum (actuator-disc) theory with a profile efficiency. This gives static thrust, thrust at speed, the slipstream, torque reaction and gyroscopic precession.
- **Compressibility:** above an estimated critical Mach number, drag rises (Lock's rule plus a steeper term), the nose tucks down and the elevator weakens. The P-47D-30's dive-recovery flaps remove 80% of the tuck.
- **Structure and pilot (D15):** g is measured along the body "up" axis.
  - Overstress and break-up are recorded.
  - The pilot's +6 g / −2 g are reported. Their vision effects come in Phase 2.
- **Validation solver:** trims the aircraft using the same force calculation the flight uses, so the validation tests the real model.

## D25. Calibration rule (29 Dec 2026, Phase 1)
- **Fitted values:** one zero-lift drag coefficient per aircraft, to one sourced level speed. The Typhoon also has its estimated Sabre F.S.-gear power fitted, to its one sourced climb rate.
- **Bf 109 gondola drag area:** fitted to S10's 7 mph loss.
- **Everything else is an independent check:** all other speeds, climbs, times to height, ceilings and stalls.
- **Marking:** fitted rows say "calibration point" in docs/FLIGHT_VALIDATION.md and must match within 1%.
- **Refitting:** `npm run calibrate` refits and rewrites `src/aircraft/calibration.js`.

## D26. Shared estimates chosen to fit the physics, not per aircraft (29 Dec 2026, Phase 1)
- **The first run** over-predicted the climb of every aircraft by 10-28% and the ceilings by up to 26%.
- **First idea rejected:** fitting the cooling-flap drag per aircraft would have needed the drag nearly doubled in the climb, which is not believable.
- **Instead, three physical effects missing from the first model were added**, each with one value for all aircraft:
  - radiator or cowl flaps open in the climb (+0.004 drag coefficient), as the German climb data state;
  - a span efficiency of 0.72 that includes the profile drag rising with lift (0.8 for the wing alone);
  - above the full-throttle height, power falling as density^1.15 for gear-driven superchargers (1.0 for the P-47's exhaust turbocharger).
- **Result:** with these, every climb and ceiling check passes with nothing fitted to it.

## D27. Rigging and trimmed air starts (29 Dec 2026, Phase 1)
- **Rigging:** real fighters had fixed aileron tabs (rigging) so they flew straight at cruise power. The model has an equivalent fixed aileron angle that cancels the torque at 50% of sea-level combat power at 350 km/h IAS.
  - Because it is an aerodynamic tab, its effect grows with speed.
  - At full power and low speed the torque swing shows: a left swing with a clockwise propeller.
- **Trimmed air start:** the air start sets the elevator trim for level flight at the chosen speed, so the aircraft starts hands-off.

## D28. Stall comparisons (29 Dec 2026, Phase 1)
- **Typhoon:** Wikipedia's 88 mph stall (S24) does not state the configuration. A clean stall at 11,400 lb would need an impossible lift coefficient (about 2.1), so it is taken as flaps and wheels down.
- **German "Landegeschwindigkeit" (landing speed) is a touchdown speed, not a stall speed.** The model's flaps-down stalls (Bf 109 140 km/h, Fw 190 145 km/h) are 12-18% below the sheets' landing speeds (170 and 165 km/h). Awaiting Mike's decision on how to compare them.
- **P-47D-30:** no stall speed found in any source. The model's estimate is about 111 mph clean at 13,230 lb.

## D29. German landing speeds compared through a touchdown margin (29 Dec 2026, product owner, option a)
- **Rule:** the German data sheets' landing speeds (Bf 109 G-6 170 km/h, S6; Fw 190 A-8 165 km/h at 3.8 t, S2) are turned into stall targets by dividing by 1.15. That is the midpoint of the usual 10-20% margin of touchdown over the stall (estimate).
- **Targets:** 148 km/h for the Bf 109 and 143 km/h for the Fw 190, both with flaps and wheels down.
- **Result:** the model gives 140 and 145 km/h, both within the 10% band.

## D30. P-47D-30 stall speed estimate accepted (29 Dec 2026, product owner)
- **No source:** no stall speed for the P-47 was found in any source.
- **The estimate stands:** the model's estimate, from a typical wing maximum lift of 1.4, is about 111 mph clean at 13,230 lb. It is recorded as an estimate.
- **No validation row:** the P-47 has no stall row, because there is no figure to check against.

## D31. First publication (29 Dec 2026, product owner)
- **Approved:** Mike approved creating the public repository `mdayv261/WW2-GroundAttack1944` and the first push, which publishes the game to GitHub Pages through the deploy workflow.
- **Later pushes:** each later push still needs his go-ahead.

## D32. Me 262 A-1 Pilot's Handbook added as source S47 (29 Dec 2026)
- **The source:** Mike supplied the USAAF Air Materiel Command's "Me 262 A-1 Pilot's Handbook" (Wright Field report F-SU-1111-ND, 10 January 1946). It is a US translation of the German handbook, made for the captured aircraft. All 18 pages were read.
- **Status:** a period pilot's handbook, so it ranks above Wikipedia and the game website.
- **Disagreements it resolves:**
  - length 10.59 m (NASM's 12.1 m is not used);
  - normal take-off weight 6,474 kg (agrees with Wikipedia).
- **What it adds for Phase 3:** engine time limits, jet throttle-handling rules, speed limits, stall, single-engine and climb speeds.
- **The PDF itself is not put in the repository:** it is Mike's copy, kept in his Downloads folder. AIRCRAFT_DATA.md cites it by title and report number.
- **Not to be confused with German service limits:** its "no spins, no aerobatics, no high-speed dives" were US test restrictions on captured aircraft. The game models the physics and does not forbid these.

## D33. Joystick code adapted from Dawn Patrol (29 Dec 2026, Phase 2, product owner)
- **Approved:** Mike approved adapting three Dawn Patrol files: `src/input/joystickMath.js`, `joystickMapping.js`, `joystick.js`, with their tests (now `tests/input/joystick.test.js`).
- **Why:** they were proven on his Logitech Extreme 3D Pro: twist = axis 5, slider = axis 6, hat = axis 9.
- **Kept:** axis shaping (dead zones, a gentle curve near centre), the slider taking over the throttle only once moved, hat decoding, Learn, the saved mapping.
- **Changed:**
  - this game's storage key;
  - WW2 default buttons (trim, power and MW 50, flaps, gear, dive flaps, cooling flaps, restart, rudder trim);
  - no Dawn Patrol version upgrades.
- **Written fresh:** the F2 joystick screen (`src/ui/joystickPanel.js`) and the input mapper (`src/input/inputMapper.js`), since only the three files were approved.

## D34. Phase 2 part A: inputs, trim and instruments (29 Dec 2026)
- **Input mapper:** the keyboard and joystick feed the one ControlInput.
  - Stick and rudder: a held key wins on its own axis, otherwise the joystick.
  - Keys typed into the test panel's boxes are ignored.
- **Rudder trim:** added as a fin angle (±25% of full rudder, estimate). The Bf 109 G-6 has none, because the AFDU trial says it had no rudder trimming device (S11).
- **Instrument panel:** nine round gauges in the aircraft's units (D19): airspeed, horizon, altimeter, climb, compass, turn and slip, rpm, boost, g.
  - Boost readings are the sourced rated boosts: Fw 190 1.32 / 1.42 / 1.65 ata; Bf 109 1.30 ata; P-47 65 / 70 inHg; Typhoon +9 lb.
  - The Bf 109's MW 50 boost (about 1.70 ata) and the idle pressure are display-only estimates.
- **First stick check:** Chrome on Mike's Mac found his stick ("Logitech Extreme 3D Pro, Vendor 046d Product c215") with the axes as expected.

## D35. Battle of Britain's joystick code and screen replace Dawn Patrol's (29 Dec 2026, Phase 2, product owner)
- **Mike's preference:** he prefers Battle of Britain's joystick configuration screen. It only works with Battle of Britain's own joystick code, so both were adapted, with his approval:
  - `src/input/joystick.js`;
  - `src/ui/joystickPanel.js`, opened with J or F2.
- **Removed:** the Dawn Patrol joystick files of D33. The input mapper and the J/F2 screen use the new code.
- **Kept from Battle of Britain:**
  - "Set neutral" calibration for axes 0-5 (his twist read about 0.15 hands-off);
  - sensitivity and dead-zone choices per flight axis;
  - axis and button choice by menu;
  - the slider taking over the throttle only once moved in each flight.
- **Button layout as in Battle of Britain (Mike's choice):**

  | Button | Action |
  |---|---|
  | 1 trigger | machine guns |
  | 2 thumb | cannon |
  | 3 | trim nose down |
  | 4 | flaps up |
  | 5 | trim nose up |
  | 6 | flaps down |
  | 10 | view |
  | 11 | undercarriage |
  | 12 | brakes |

  - **WW2-only commands:** power / MW 50 / water injection on 7, the P-47 dive flaps on 9. Button 8 is kept free (bail-out in Battle of Britain).
  - **Unassigned until Mike chooses:** radiator flaps, rudder trim, restart. They are on the keyboard.
- **Fix found on Mike's Mac:** Chrome also lists his Keychron keyboard's receiver ("Keychron Link") as a gamepad, before the stick. Battle of Britain's code took the first device, so it read the keyboard receiver. The game now picks the Logitech stick by name, then any device with at least four axes (`choosePad`, tested).

## D36. Ground handling and take-off checks (29 Dec 2026, Phase 2 part B)
- **Undercarriage** (`src/physics/undercarriage.js`):
  - **Wheels:** two main wheels and a tailwheel, each a spring and damper.
  - **Tyres:** rolling resistance; brakes worked by a brake lever and the rudder (differential braking, as on the real aircraft); side grip that grows with the slip angle.
  - **Tailwheel:** steerable with the rudder.
  - **Crashes:** a wingtip, the propeller, the belly or the tail touching; or a touchdown faster than the gear's sink-rate limit (Fw 190 4.5 m/s, S29; others estimated 3 m/s).
  - **Gear movement:** the gear takes time to move and will not retract while the wheels carry weight.
  - **Geometry:** estimated, except the Typhoon's 4.13 m track (S24).
- **Tyre model, first version rejected:** full side grip at a slide of 0.3 m/s made the take-off swing violent (51° in the P-47). Real tyres build side force with the slip angle, so the model now reaches full grip at about 6°. Take-off swing is now about 4°, held with rudder.
- **Brakes:** a grip of 0.45 tipped three aircraft onto their noses when braking from taxi speed; set to 0.3 (estimate).
- **Propeller at rest:** less efficient than in cruise (static figure of merit 0.75, estimate, rising to 0.85 by 60 m/s).
- **Scripted take-off pilot** (`src/physics/scriptedPilot.js`):
  1. full take-off power, half flaps;
  2. tail up from half the stall speed, rotate at 1.1 × the stall speed;
  3. hold the attitude to 3 m, then wheels up;
  4. climb out at 1.3 × the stall speed.
- **Take-off rows are reported only, not counted.** The sources' distances depend mostly on unrecorded technique (flap setting, lift-off speed), and the Fw 190's two sources disagree by 20% (S2 350 m, S3 430 m). Fitting the propeller to one of them would have hidden that, so it was not done. Results:

  | Aircraft | Run | To 20 m | Figure (run / to 20 m) |
  |---|---|---|---|
  | Fw 190 | 365 m | 741 m | S3 430 / 715 m; S2 350 / 650 m |
  | Bf 109 | 260 m | 554 m | S6 300 / 585 m |

## D37. Views, blackout effects, temporary airfield (29 Dec 2026, Phase 2 part B)
- **Views:** cockpit (pilot's eye; the hat looks around), chase, and free look (orbit by mouse drag or hat). V or the thumb button changes view.
  - The cockpit view shows a simplified Revi (German) or ring-and-bead (Allied) sight and slim windscreen posts.
  - The real cockpits and target and weapon-release views come later.
- **Blackout and redout** (`src/physics/pilot.js`, shared by player and AI):
  - vision greys from 4.5 g and blacks out at +6 g;
  - it reddens from −1 g and reds out at −2 g (D15; all these limits amended by D44);
  - the effect builds over 3 s and clears over 4 s. These are estimates, for Mike to adjust after flying.
- **Temporary airfield:** a 1,600 × 50 m paved runway running north from the start point, a 1,200 × 80 m grass strip beside it, a windsock, hangars and trees, on the flat ground. The France map and the real 1944 airfields replace it in Phase 4.
- **Bf 109 G-6 take-off power:** it gains its sourced Start- und Notleistung, 1,475 PS at 1.42 ata (S6, S7), as its emergency rating. It is used for take-off, and is what the engine falls back to when MW 50 runs out.

## D38. Phase 3: twins and jet (29 Dec 2026, plan approved by the product owner)
- **Engines as a list** (`src/physics/powerplant.js`):
  - **Each engine:** its own place, propeller turning direction, throttle, on/off switch and feathering.
  - **Forces:** thrust acts at each engine, so a stopped engine yaws the aircraft. Torque, gyroscopic effect and swirl add up over the engines, so the P-38's counter-rotating propellers cancel and need no rigging.
  - **Stopped propeller:** windmilling, it costs much more drag than feathered.
  - **Single-engine fighters:** a one-engine list. Their validation report came out identical, take-off rows included.
- **Jet engine** (`src/physics/jet.js`):
  - **Thrust:** static thrust (S33) × rpm^3.5 × a speed factor × the RAE height law, pressure / temperature^n, with n from 1.4 in the climb to 2 at top speed (S18). The speed factor is the one fitted value, to the RAE sea-level top speed.
  - **Drag:** the RAE's measured drag, 66 lb at 100 ft/s, used directly (cd0 0.0246).
  - **Independent checks:** top speed at 7 km, both climbs, ceiling and stall, all within 6%.
  - **Handling rules from S47:** slow spool-up; compressor stall if the throttle is opened too fast below 7,000 rpm; flame-out high up at low rpm; relight only below 4 km and near 300 km/h; turbine burn-out if overheated. The numbers in these rules are estimates.
- **Mosquito engine:** Rolls-Royce Merlin 24/25 chart (S53), its heights moved from the chart's 400 mph ram to static. The +9 lb climbing rating is not on the chart: estimated.
- **Flying on one engine** (`src/physics/engineOut.js`):
  - **Method:** the solver flies straight with a 5° bank towards the live engine and finds the rudder, aileron and sideslip needed.
  - **What it reports:** minimum control speed (full rudder), the lowest one-engine speed with as much power as the rudder holds (the P-38 manual's technique), climb, and top speed on one engine.
  - **Fuselage side force, new aircraft only:** the first attempt showed the model had no sideways force from the fuselage. Sideslip could then replace rudder without limit, and the minimum control speed came out as the stall. The new aircraft now have one. The four Phase 1 fighters do not yet, so their signed-off handling stays unchanged; adding it to them is a later decision for the product owner.
  - **Fin size:** the twins and the jet take the typical twin and jet fin size (Raymer: tail volume 0.07, against 0.04 for single-engine aircraft). With the single-engine figure the P-38 needed 163 mph on one engine against the manual's 130.
  - **Results:** the P-38 flies on one engine down to 119 mph (S15: 130 mph, -8.7%). The Me 262's minimum control speed is 245 km/h (S47: 260 km/h, -5.8%). Feathered climbs beat windmilling climbs.
- **Sources that disagree or read low (reported, not counted):**
  - **S49 against S51, P-38J sea-level climb at 60 in Hg:** 4,000 against 3,570 ft/min. The model gives 3,486 and agrees with S51.
  - **S52 climb figures:** computed comparisons that read about 18% below the flight-tested models, for the P-47 as well as the P-38.
  - **S47's one-engine speed of 450-500 km/h:** no height or weight given. The model gives 459 km/h at 1 km.
- **For the product owner to decide: P-38 stall (S15).** The manual's power-off indicated stall speeds (105 mph clean and 78 mph flaps down, at 19,000 lb) imply lift coefficients of 2.0 and 3.7, beyond any 1940s wing. They probably contain a large airspeed-indicator error near the stall. The model uses an estimated 1.55 clean, and Fowler flaps adding 1.0, giving 121 and 94 mph. These rows are reported, not counted.
- **Scripted take-off** now handles nosewheel aircraft (no tail-up), castoring tailwheels (differential brakes at low speed) and jets (run up on the brakes, throttles opened only as fast as the engines follow).
- **Keys:** K selects the engines the throttle moves (both, left, right); L stops or starts the selected engines (every aircraft); N feathers the selected propeller. The plan said M, but M is reserved for the map (spec section 6), so feathering moved to N. All three can be assigned to stick buttons in the J screen (unassigned by default).
- **Display:** two needles on the twins' rpm and boost dials (left white, right amber); the Me 262 shows rpm to 10,000 and exhaust temperature with the 650 °C red line. Jet events (flame-out, compressor stall, relight refused) and the Me 262's 400 km/h gear limit (S47) appear on the message line.

## D39. P-38 stall speeds: the model's figures accepted (29 Dec 2026, product owner)
The P-38 manual's power-off indicated stall speeds (S15: 105 mph clean, 78 mph flaps and gear down, at 19,000 lb) imply lift coefficients of 2.0 and 3.7, which no wing of the period reaches; they probably include a large airspeed-indicator error near the stall. The product owner accepted the model's figures: 121 mph clean and 94 mph flaps down at 19,000 lb (estimated clean maximum lift 1.55, Fowler flaps +1.0). The two S15 stall rows stay in FLIGHT_VALIDATION.md as reported, not counted. A deviation from a published figure, flagged as the rules require.

## D40. Mosquito taxiing: propeller swirl removed from the fin; castoring tailwheel sourced (29 Dec 2026, from the product owner's test)
- **The report:** on the ground the Mosquito yawed left at idle and right rudder had no effect (product owner's test).
- **Cause, a modelling error:** the shared estimate sends the propeller's swirl onto the fin, which is right for a single-engine fighter with its propeller on the nose. The Mosquito's fin stands on the centre line, outside both propeller slipstreams (hubs 2.6 m out), but it was given the same swirl. At taxi speed that false sideways flow outweighed the rudder: the aircraft turned about 17° left in 5 s at low power.
- **Fix:** the Mosquito's fin takes no swirl (estimate 0, reason in the data file). It now taxis nearly straight (about 6° in 5 s at low power, a castoring tailwheel's mild wander).
- **Unaffected:** the P-38's counter-rotating swirl cancels, and the jet has none. In the air the rudder always worked (full rudder about 7° of heading in 2 s); validation rows unchanged, single-engine table within 0.1%.
- **Tailwheel, now sourced:** S26 says the prototype's tailwheel jammed and failed to castor, and a Dowty castoring unit was fitted from mid-1941. So on the ground the Mosquito steers as the real one did: the brake (Space or button 12) with rudder in the direction wanted. Rudder alone has little effect at taxi speed, because the fin is outside the slipstreams; it takes hold as the speed builds on the take-off run.

## D41. Separate left and right wheel brakes (29 Dec 2026, product owner's request)
- **The request:** the product owner could not keep the Mosquito straight on take-off without differential braking, and asked for a left and a right brake.
- **What every aircraft now has:** a left brake (U) and a right brake (I), held down. The two joystick buttons are unassigned by default and are set in the J screen (product owner's choice).
- **The existing brake is unchanged:** Space or button 12, shared between the wheels by the rudder, as on British and German fighters. Each wheel takes whichever brake is harder.

## D42. Mosquito tailwheel: a centring castor (29 Dec 2026, product owner's choice)
- **The finding:** with rudder alone, the scripted pilot could not keep the Mosquito straight on take-off: it swung 68°.
  - **Cause:** both propellers turn the same way. Their torque acts along the nose-up thrust line, so on the ground part of it yaws the aircraft, and a free-castoring tailwheel gives nothing to resist it.
  - **Checks:** with the torque removed, or the propellers counter-rotating, the take-off runs straight. Opening the throttles gradually did not help.
  - **The source disagrees with the model:** the prototype's first take-off was "straightforward and easy" (S26).
- **P-factor ruled out:** proposed first and approved, but too small on the ground: about a tenth of the torque effect at take-off speeds. Not added; the product owner chose this fix instead.
- **Fix:** the Mosquito's castoring tailwheel resists sideways movement with 30% of a tyre's grip (estimate: castoring units had centring springs or swivel friction). The rudder alone now holds the take-off within about 6°, like the single-engine fighters.
- **Unchanged:** other castoring wheels (the P-38 and Me 262 nosewheels) keep none; the separate brakes (D41) still help at low speed.

## D43. Phase 4 part A: the France map streamed in tiles (29 Dec 2026, plan approved by the product owner)
- **Whole area, streamed (product owner's choice):**
  - the area is cut into 1,476 tiles of 10 × 10 km, each one compressed file: 100 m elevation, 100 m land cover (field, forest, water, town, sea), and roads, railways, rivers and place names;
  - the game loads the 7 × 7 tiles around the aircraft (70 km across, inside the 40 km view) and drops those left behind;
  - a 1 km whole-area mesh fills the view to the horizon.
  - About 30 MB published (`public/map/`); 75 frames per second in Chrome on Mike's Mac.
- **The ground in the physics:** the flight state carries a `ground` object (`src/world/terrain.js`, pure data, D3), giving the height and surface under each wheel and crash point.
  - Without it the ground is the old flat plane, so every test and the validation report are unchanged.
  - Touching water is a ditching.
  - Slopes on the 100 m grid are gentle, so each point treats the ground as level.
- **Airfields:** the 1944 airfields (16 Luftwaffe, 12 Allied landing grounds) in `src/world/airfields1944.js`, every value sourced or flagged.
  - Each runway sits on a level area at the field's height, with a concrete or grass-track surface for the wheels.
  - Runway starts and air starts are now at a chosen airfield. The temporary Phase 2 airfield is removed.
- **1944 corrections** (`src/world/corrections1944.js`, tested): motorways, high-speed lines and post-war ring roads and reservoirs removed; towns shrunk to their 1936 size (A4).
- **2D map (M, or a joystick button):**
  - whole area with rivers, railways, main roads, towns, forests, the airfields in each side's colour, and a lettered 10 km grid matching the tiles;
  - drag, zoom, C to centre; town names that would overlap are left out.
- **Tools:** osmium 1.19.1 and GDAL 3.13.4 (Homebrew, D22).
  - **Side effect:** GDAL's install upgraded a shared library (simdjson) that Homebrew's Node needed, so Node would not start. Node was upgraded by Homebrew from 25.9.0 to 26.15.1, which fixed it. Mike's other projects run on the same Node.
- **Coming in part B:** towns with houses and church spires, forests, minor roads, airfield buildings, haze.

## D44. Pilot g limits amended: grey-out, blackout, G-LOC, redout and incapacitation (30 Dec 2026, product owner)
- **Replaces the pilot figures in D15 and D37** (product owner's figures):
  - **Positive g:** grey-out starts at +4.1 g and deepens to full blackout at +4.7 g; G-LOC (loss of consciousness) at +5.4 g.
  - **Negative g:** red vision starts at −2 g and deepens to complete redout at −3 g; incapacitated beyond −3 g.
  - **No control inputs** are accepted past +5.4 g or −3 g.
- **Timing (product owner's choices):**
  - G-LOC and incapacitation need the g held past the limit for the same 3 s build-up as the vision, so a brief spike only greys the view. Time spent back inside the limits lets this fade at the vision's recovery rate.
  - Once out, the pilot stays out until **12 s after the g is relieved**. The 12 s is the average time unconscious in USAF centrifuge studies of G-LOC (Whinnery, about 500 episodes); quoted from memory, not checked against the paper, so `estimate`. The same time is used for negative-g incapacitation (assumption).
  - Vision clears over 4 s afterwards (D37 estimate).
- **Hands off:** while out, the pilot's stick, rudder and wheel brakes go to neutral, so the aircraft flies on its trim. Throttle, trim, flaps, gear and the other levers stay where they were.
- **Same rule for AI pilots** (D3): `pilotControls` in `src/physics/pilot.js` filters every pilot's input inside the flight model.
- **Code:** `src/physics/structure.js` (`PILOT_LIMITS`), `src/physics/pilot.js`, `src/physics/flightModel.js`; screen effects in `src/render/visionEffects.js`; F3 warnings in `src/ui/debugOverlay.js`.

## D45. Autopilot: heading and height hold (30 Dec 2026, product owner's request; deliberate deviation from history)
- **Deviation:** none of the seven aircraft had an autopilot in 1944 (single-seat fighters had none; I have not checked whether any Mosquito FB VI carried one). Added at Mike's request as a convenience for long transits.
- **Use:** one key, **H**, toggles it (plus an assignable joystick button, unassigned by default). It holds the heading (present track) and height at the moment it is switched on; to change them, switch off, fly, and switch on again (product owner's choice).
- **Takeover:** moving the stick or rudder past 35% of its travel switches it off (product owner's choice). It refuses to engage on the ground and switches off on touchdown, a crash or restart.
- **How it flies** (`src/physics/autopilot.js`, pure, no page code): through the same ControlInput as the pilot, stick and rudder only, so the flight model and validation are unchanged (D3). Throttle, trim, flaps, gear and engine levers stay with the pilot.
  - Height: wanted climb rate 0.08 m/s per metre of error, at most 5 m/s; turned into a pitch attitude; elevator with an integrator that finds the trim.
  - Heading: 2.5° of bank per degree of error, at most 20°; ailerons hold the bank; rudder holds zero sideslip.
  - Banked beyond 30° it rolls level before working on the height (beyond 60° only rolls), and keeps the g between 0 and +2.5 while recovering.
  - Gains scale with dynamic pressure, so the same settings suit every aircraft from slow cruise to fast.
- **G-LOC:** the pilot's hands-off rule (D44) is applied after the autopilot, so an unconscious pilot's autopilot input is also dropped. Within the autopilot's 2.5 g limit this cannot arise.
- **Phase 6:** AI pilots do not use it.

## D46. Trim and flaps in degrees, swapped trim buttons, pitch rigging and a lower static margin (30 Dec 2026, product owner)
- **Joystick trim buttons swapped** (product owner): button 5 is now nose down (trim tab up), button 3 nose up. A layout saved in the browser with the old defaults is swapped once; buttons the owner moved are left alone.
- **Trim shown in degrees** (product owner's choice): the tailplane angle the trim gives, + nose up, for every aircraft (the Bf 109, Fw 190 and Me 262 really trimmed the whole tailplane). Range ±3.9°.
- **Flaps shown in degrees, with each aircraft's real lever stops:** up, take-off and fully down (table in AIRCRAFT_DATA.md). Sourced for the Me 262 (S47: 20°/50°), Mosquito (S57: 15°/45°) and the P-47's fully-down 40° (S17); the rest are estimates and listed as research gaps. The scripted take-off now uses each aircraft's take-off angle instead of half flap (take-off rows are reported only, D36).
- **Me 262 cruise rpm:** S47 gives no separate cruise rpm. Its continuous rating, 8,400 rpm (90%), is taken as cruise; there the model flies level at about 748 km/h true against S47's 750 km/h cruising speed.
- **Pitch rigging** (product owner): each tailplane is set (fitted by `npm run calibrate`) so level flight needs no trim at cruise: 350 km/h indicated at 3,000 m for the propeller aircraft (the D27 rigging speed), 8,400 rpm at 3,000 m for the Me 262.
- **Static margin lowered to about 10% of the chord** (product owner, after the rigging showed the problem):
  - **Problem:** the model's stick-fixed static margin was about 25% of the chord (typical WWII fighters: 5-15%; the NACA P-47D-30 tests, S17, found it near neutral with power on). Trim changed two to three times too much with speed: the P-47 ran out of trim before its top speed, and rigged for cruise the Me 262 ran out of nose-up trim below about 450 km/h.
  - **Fix:** a nose-up fuselage and nacelle pitching moment (+0.75 per radian of angle of attack, not growing beyond 20°), the destabilising body effect that was not modelled. Static margin now 8-13%.
  - **Knock-on estimates:**
    - full elevator reduced from 13° to 9° of tailplane angle, so full back stick still takes the wing just past the stall, not deep beyond it (deeper stalls stopped the wing drop and spin);
    - trim range kept at ±3.9° (now 43% of full elevator);
    - span efficiency re-set from 0.72 to 0.67 to keep the climb checks in tolerance.
  - **Solver fix:** the steady-flight trim now settles the downwash at the tail on the wing's lift; before, it used a fixed value. The air-start state also starts with the matching downwash.
  - **Result:** every counted validation row is still within 10% (docs/FLIGHT_VALIDATION.md). Each aircraft trims hands-off from 300 to 650 km/h within ±3.9°; the Me 262 needs about +2.3° nose-up at 300 km/h and 0° at cruise.
  - **Handling change:** the aircraft are more responsive in pitch. At 200 m/s, 10% of stick now gives about +2.3 g (before: about +1.4 g). The joystick sensitivity setting in the J screen can soften this.
  - **Spin test:** the autorotation check now asks for 40°/s rather than 45°/s (no sourced spin rate; the Typhoon spins at about 41°/s).

## D47. Flap speed limits and overspeed damage (30 Dec 2026, product owner)
- **Request:** flap speed limits, with structural damage above them.
- **Limits** (indicated airspeed, take-off position / fully down; table in AIRCRAFT_DATA.md): P-38 250 / 150 mph (S15) and Mosquito 175 kt up to 25° / 130 kt (S57) are sourced. The P-47, Typhoon, Bf 109, Fw 190 and Me 262 figures come from the War Thunder wiki (D13, estimates); the Fw 190's 700 km/h take-off figure is above its top speed and is capped at an estimated 450 km/h. Between the two points the limit falls in proportion to the flap angle.
- **Damage** (product owner's choices):
  - up to 5% over the limit: a warning only;
  - beyond it, damage builds: from none to a flap torn away in 2 s at 10% over, faster further over;
  - at 40% damage the bent flaps jam and stop answering the lever;
  - at full damage one flap tears away (the side meeting the sideslip, or the right one): that wing loses its flap lift, so the aircraft rolls towards it and must be held with aileron, and the torn structure adds drag;
  - repaired only by a restart.
- **P-47D-30 blow-up flaps** (product owner, S17): the airflow pushes them back above 145 mph (about 28° at 175 mph, closing further at the same rate), so they stay inside their limit and are not damaged.
- **Warnings:** a notice when the limit is passed and at each damage stage; the F3 panel shows how far over.
- **Same rules for the AI pilots** (D3): the damage is in the flight model.

## D48. Flaps in 10° steps (30 Dec 2026, product owner)
- **Request:** each press of F or joystick button 6 lowers the flaps 10°; each press of Shift+F or button 4 raises them 10°.
- **Steps:** 10° up to the full angle; where the full angle is not a multiple of 10 (Mosquito 45°) the last step reaches it. The Me 262's flaps really are marked every 10° (S47).
- **Fw 190 A-8 keeps three fixed positions** (product owner's choice): up, take-off (10°) and landing (60°), as its electric flaps had (estimate; no allowed source found).
- **Take-off setting** stays each aircraft's own (D46) for the scripted take-off; on the Mosquito its 15° (S57) lies between the 10° and 20° steps.
- Speed limits, damage and the P-47's blow-up flaps (D47) are unchanged.

## D49. Phase 4 part B: the 1944 countryside, towns, landmarks and airfields (30 Dec 2026, plan approved by the product owner)
- **Churches from the map** (product owner's choice): 13,210 churches from OpenStreetMap places of worship and church buildings (rule 9, A9), from the map data already downloaded (no new download); the published tiles grew by 0.1 MB.
- **Landmarks** (product owner): the cathedrals of Chartres, Rouen, Reims, Amiens, Beauvais, Évreux and Orléans and the Eiffel Tower as simple models at their Wikipedia heights (S58). Évreux is drawn without its spire, burnt in June 1940 and rebuilt in 1953.
- **Forests thinned to 70%** of today's mapped area (S59; A3): deep forest kept, edges and small woods dropped first; trees drawn within 7 km.
- **Bocage hedgerows** (product owner: yes, near the aircraft): staggered 110 m fields with 3.5 m hedges and hedgerow trees (S60), within 4 km, west of the Caen plain and in the Pays d'Auge (A10).
- **Fields:** pre-consolidation strips about 60 × 250 m with summer crop colours, painted in the ground shader (A11), blending to an average colour beyond 2.5-7 km so they do not shimmer.
- **Towns:** houses with pitched roofs (slate and tile) within 5 km, denser towards town centres; the part A blocks beyond.
- **Airfields:** illustrative buildings (A12): hangars, control building, dispersal pens and windsock at Luftwaffe fields; tents and windsock at landing grounds.
- **Haze:** a sky that pales to a hazy horizon; land fades into it from 4 km to 38 km.
- **Frame rate:** near detail is built for the aircraft's tile and its eight neighbours, one tile per frame, and shown by distance in 2.5 km squares. Measured in Chrome: 75 frames per second (the display's rate) over Paris, Chartres and the bocage.
- **Not yet solid:** trees, hedges and buildings are scenery only; the aircraft passes through them. Collisions with them come with the damage model (Phase 5) if wanted.

## D50. Roads, railways and rivers fixed; grey roads, avenues of trees, railway stations (30 Dec 2026, product owner)
- **Bug found from the product owner's report:** the road, railway and river strips laid on the ground since part A were wound facing downwards, so the renderer culled them and none was ever drawn. Now wound facing up, with a test.
- **Roads mid grey** (product owner): main, secondary and minor.
- **Avenues of trees** (product owner: three rows in total, on main and secondary roads): two rows on one side (chosen per road) and one on the other, a tree every 18 m, through open farmland only (A15); drawn within 7 km of the aircraft.
- **Railway stations, brown** (product owner): 866 OSM stations and halts after removing post-war metro, tram, RER-only and high-speed stations (rule 10, A14), from the map data already downloaded. Each is a brown building with a platform beside the nearest drawn track (a halt smaller); none where no railway is drawn. Map tiles still 19.5 MB.
- Frame rate in Chrome unchanged: 75 frames per second.

## D51. Railway track drawn as rails on sleepers, at twice real size (30 Dec 2026, product owner)
- **Request:** railways shown as two black rails on light-brown timber sleepers, to make them easier to see.
- **How:** a small image of one sleeper pitch of track, painted in code (`src/render/railTexture.js`), repeats along every railway strip; it follows the curves and costs one small texture. Sidings look the same.
- **Deviation, approved by the product owner: twice real size.** At real size the rails (about 7 cm) would vanish from any height and the 2.6 m track would be a thin line. Drawn: gauge 2.87 m (2 × 1,435 mm, S61), sleepers 5.2 × 0.5 m (2 × S62) every 1.3 m (2 × an estimated 0.65 m), rails 0.3 m wide (wider again, so they show from about 300 m), with 0.6 m of grey ballast beyond the sleeper ends: a 6.4 m strip (was a plain dark 5 m strip). Recorded as A16.
- **Limitation:** every line is drawn as single track; the map tiles do not record how many tracks a line had. Adding it needs a map rebuild.

## D52. Trees cleared from the railways; bocage hedges removed (30 Dec 2026, product owner)
- **Railways:** no tree (forest, bocage field-edge or roadside avenue) stands within 10 m of a railway's centre line, so no crown breaks the line: a cleared corridor about 20 m wide through woods (A17). Worked out once per tile when its near detail is built; no frame-rate cost.
- **Hedgerows removed:** the bocage hedge boxes are no longer drawn. The small bocage fields stay shaded on the ground, and the trees that stood in the hedges stay as scattered field-edge trees (product owner: keep the scattered trees). The 3.5 m hedge height (S60) is no longer used and was taken out of `countryside1944.js`. A10 updated.

## D53. Trees cleared around the airfields; runway surfaces, lengths and headings checked (30 Dec 2026, product owner)
- **Trees:** none within 500 m of any point of a runway (product owner), forest, field-edge or roadside; forest ground there drawn as farmland (A18). Houses are not removed.
- **Surfaces checked against the airfield articles (S55):**
  - Luftwaffe: concrete confirmed at Juvincourt, Cormeilles, Laon-Athies, Laon-Couvron (Luftwaffe-built), Dreux and Évreux (1930s); a hard runway implied at Chartres, Villacoublay and Châteaudun (asphalt repairs, concrete at liberation). Concrete kept as an estimate at the six with no source. Melun's 1944 runway surface is not stated.
  - Allied landing grounds were not plain grass but laid tracks. Now drawn by type: square mesh track (B-2, B-3, A-1, A-9; the other RAF fields as an estimate), prefabricated hessian surfacing (A-12) and pierced steel planking (A-13). The wheels still roll as on firm grass (unchanged).
- **Lengths and headings from the articles** replace estimates: Juvincourt, Laon-Athies, Laon-Couvron, Chartres, Villacoublay, Dreux, B-2, A-1, A-9, A-12, A-13 (several were taken east-west, or from a modern runway that is not the wartime one). Runway numbers are converted with the 1944 magnetic declination, about 9° W (S63, an estimate). Where a field had several runways, the first listed is used.
- **Changes from before:** Dreux heading 20° → 11° (the runway number is magnetic); Villacoublay length 1,600 → 1,212 m; A-9 5,000 → 4,000 ft; B-2 3,600 → 5,000 ft.

## D54. Luftwaffe runways camouflaged, no markings; concrete taxiways and aprons (30 Dec 2026, product owner)
- **Research (product owner's question: centreline, threshold markers, cones?):** no source shows painted markings on 1944 Luftwaffe runways; the period intelligence reports (S64, S65) describe the opposite: airfields camouflaged to look like farmland, with sprayed brown, green and yellow and painted hedges, and dummy farms. Runway markings were standardised internationally after the war (ICAO Annex 14, first edition 1951; its content not checked). No reliable source found for a landing T or cones (only forum posts, not used).
- **Done:** the white threshold bars (added in D49 without a source) are removed. Concrete runways are toned down with patches of brown, green and yellow and dark hedge lines across them every 150-300 m: moderate camouflage (product owner), so a runway still reads as one on finals. No centreline, threshold marks or cones.
- **Taxiways and aprons (product owner; S64):** at each Luftwaffe field a 14 m concrete taxiway runs beside the runway on the pens' side, joined to it near each end, with a track into each pen, a concrete pen floor, an apron near each end (about six aircraft) and an apron before the hangars. The wheels roll on them as on concrete. Layout illustrative (A12).

## D55. Phase 5 part A: guns, rockets, bombs, gunsights (30 Dec 2026)
- **Guns** fire at their sourced rate, with sourced ammunition, from estimated positions, one representative round per gun (the belts mixed several). Rounds follow gravity and drag: one drag curve for a pointed projectile, its form factor fitted to the Rechlin firing tables (S21) for the MG 131, MG 151/20 and MK 108 (time, speed and drop within 5-10% to 1,000 m), and estimated from those fits for the .303, .50 and Hispano (no tables found). Dispersion 2 mil and one tracer in four: estimates.
- **Harmonisation:** wing guns aim at the sight line 300 m ahead (US within S72's range; RAF and Luftwaffe not found, the same taken); nose and fuselage guns parallel to the sight line (S72 for the P-38).
- **Gunsights:** fixed reflector sights, a ring with a dot and cross bars on the sight line (Revi 16B on the German aircraft, sourced; GM.2 and N-3B estimated). Ring 100 mil, an estimate (no reticle size found). Gyro sights came later (S73). The Phase 2 placeholder sight is removed.
- **Rockets:** RP-3 with the 60 lb head (S37: 1.6 s burn, 230 m/s gained) on the Typhoon and Mosquito; M8 (S69: 850 ft/s reached 70 ft from the 10 ft tube) on the P-47 and P-38 (D17). Fired in pairs, outboard first, or all at once. RP-3 rails stay on (S24) and RP-3s go only by firing (S57); the M10 launchers can be jettisoned with their rockets (S69).
- **Bombs:** US AN-M57A1/M64A1/M65A1 (S70, replacing the War Thunder masses), British 500/1,000 lb M.C. (S71), SC 250/500 (S22); they fall with drag. Fuze chosen on the test panel: instantaneous, short or long delay. US short 0.1 s (S76) and German 0.05/1/8 s (S22) sourced; the US long delay and all British delays are estimates (the 11 s delay not found). Jettisoned bombs fall unarmed.
- **Stores** add their mass and drag until released: bombs Cd 0.3 on the body section (estimate); the Typhoon's rails and rockets fitted to S24's 15 and 38 mph speed losses (checked in a test).
- **Deviations to note:**
  - P-47 M8 rockets: S38 dates them "from the second half of 1944", at the edge of the period.
  - Fw 190 A-8 SC 250: the ETC 501's load was not found.
  - Mosquito: S57 puts the cannon on the forefinger trigger and the .303s on the thumb; the game keeps one layout for all (trigger machine guns, thumb button cannon).
  - Mosquito rounds per gun from War Thunder (S74; D13).
- **Controls:** Enter fires all guns; Q releases the bombs (also joystick button 8); T fires a pair of rockets, Shift+T all; Y jettisons. Rockets and jettison can be put on spare buttons in the J screen.
- **Weapon view (V):** follows the last bomb or rocket down and watches it go off. The target view comes with the targets (Part B).

## D56. Place names within 10 miles (31 Dec 2026, product owner; a navigation aid, not historical)
- The names of the cities and towns of the map data (417, the same as the 2D map; villages left out) and of all 28 airfields float above them in the 3D view when within 10 miles (16.1 km) of the aircraft, fading out over the last 15% of the range; nearest 60 at most.
- Towns white (cities larger), Luftwaffe airfields pale yellow and Allied landing grounds light blue, each with a small aircraft mark. Fixed size on screen; every view.
- O (or an assignable joystick button) turns them on and off; on by default.

## D57. Rocket appearance: longer, flame while burning, white smoke trail (31 Dec 2026, product owner)
- Rockets drawn 1.5 times their size so they show from the cockpit (display only; the flight is unchanged).
- The motor flame shows only while the motor really burns (RP-3 1.6 s, S37; M8 about 0.2 s, S69), up to 3 m long.
- A white, see-through smoke trail for the whole flight: puffs every 1.2 m that grow and fade over 0.8 s, staying where they were laid. Puffs within 20 m of the camera are not drawn, so the pilot does not look through them.

## D58. Phase 5 part B: ground targets and their damage (31 Dec 2026)
- **Target range** (test panel tick box; product owner): around the chosen airfield, from the real map within 15 km: a train (SNCF 140 C locomotive, S81; tender; ten wagons) running at 40 km/h on the nearest main line; a rail yard (18 wagons on three sidings and a goods shed) at the nearest station; a bridge at the nearest railway or main-road crossing of a river; a tank column (2 Tiger, 2 Panther, 2 Panzer IV, 2 half-tracks, 4 trucks) at 20 km/h on the nearest main road, with three vehicles parked beside it; parked aircraft at the airfield (in the pens at Luftwaffe fields, in a line at landing grounds). Marked on the M map. Speeds and layouts are estimates. The parked group stands in the open (not under trees, as first planned).
- **Damage:** a round that strikes a target is checked against the armour of the face hit (S77-S80), thicker at an angle; if it gets through, its energy (and any explosive filling) counts against the target's toughness. Bursts damage by scaled distance (d / filling^(1/3)) against each target's kill and damage distances. Damaged targets smoke; destroyed ones blacken and burn; a bridge loses its middle span. A notice names each change.
- **Deviation and estimates to note:** how close bursts must be (tanks, vehicles, bridges, the player's aircraft), every toughness, the locomotive boiler's resistance, the truck and wagon sizes, and the bridge's need for a 250 lb bomb or larger were **not found** in any source read; all are estimates, ranked from soft to hard so that machine guns and cannon stop trucks, half-tracks, locomotives, wagons and parked aircraft but not a Tiger or Panther, which need a rocket hit or a close bomb (S37: the 60 lb head "capable of knocking turrets off tanks"). Real rocket accuracy was poor (about 4% hits, S24); the game does not add any.
- **Own bomb blast** (part B's simple form, product owner): within the kill distance the aircraft is destroyed; within the damage distance the airframe is weakened (structural g limits reduced by up to half). Part C replaces this with damage to its parts.
- **Target view** on V; Tab picks the next target, by distance.

## D59. Cannon fire can knock out Tigers and Panthers (31 Dec 2026, product owner; deviation)
- A burst of cannon hits knocks out a tank (Tiger, Panther, Panzer IV) on any face: 9 hits from a 20 mm Hispano or MG 151/20, 3 from a 30 mm MK 108; fewer hits leave it damaged and smoking.
- **Deviation:** by the sources the 20 mm could not pierce even a Tiger's 25 mm top (MG 151/20 AP 10-12 mm at 300 m, S66; S77). Kept at the product owner's request. Machine guns (.303, .50, MG 131) still cannot hurt a tank, as the spec requires.

## D60. Target marker (31 Dec 2026, product owner; a sighting aid, not historical)
- Tab marks the nearest standing ground target, then the next by distance: its name and distance (miles for Allied aircraft, km for German) with a downward arrowhead pointing at it, in every view. Off screen, an arrow on the screen edge points the way to turn (kept clear of the instruments).
- A destroyed target reads "destroyed" for 3 s, then the marker moves on to the nearest one still standing. Shift+Tab hides the marker. The target view looks at the marked target.

## D61. Weapon and engine sound brought forward from Phase 8 (31 Dec 2026, product owner)
- Sounds made in code with the browser's sound synthesis (spec §2: no recorded assets). Guns crack by calibre (.303 light and fast, .50 and MG 131 heavier, 20 mm a thud, 30 mm a deep pound) at their rates, at most 40 sounded a second per gun type; rockets whoosh; bombs clunk on release and whistle as they fall in the weapon view or within 400 m of the camera; bursts boom, louder for bigger charges, arriving late (340 m/s) and fainter with distance; rounds striking a target clang.
- Engines: a piston engine's note is its firing frequency (rpm / 60 × cylinders / 2), with an exhaust beat and a roar, louder with power; the Me 262 a roar and a whine rising with rpm; wind rising with airspeed; quieter in the cockpit. Cylinder counts: Sabre 24 (S32), DB 605 12 (S40); R-2800 18, BMW 801 14, Merlin and Allison 12 are not in the sources read (estimates).
- A one-time notice tells the player if the sound output adds more than 0.25 s delay (the product owner's Mac reported 2.0 s, typical of AirPlay): the game cannot remove a delay added after the browser.
- Sound starts with the Start button or a key press (browsers require one); ; turns it on and off; volume on the test panel. Warnings and the rest of the sound stay in Phase 8. GAME_SPEC §10 updated.

## D62. Phase 5 part C: flak and damage to the aircraft (31 Dec 2026)
- **Flak** (S82-S85): German 2 cm Flak 38, 2 cm Flakvierling 38 and 3.7 cm Flak 36 (the Flak 43 reached service only in August 1944) defend the target range: three guns at the bridge, three at the rail yard, six round a Luftwaffe field, a Flakvierling with the tank column. Allied 40 mm Bofors and .50 M45 mounts defend the landing grounds against the German player. Each gun is itself a ground target. Practical rates of fire, muzzle velocities, effective ranges and the 2 cm self-destruct (about 6 s) are sourced; misses burst as grey puffs.
- **Aiming:** a gun opens fire after its crew's reaction time and leads the aircraft by a time-of-flight table worked out from the shell's drag. The crew's lead error wanders over about 1.5 s (they walk their fire onto the target), plus 3 mil of gun scatter. Errors: Novice 50, Regular 30, Ace 18 mil (estimates). Measured on a straight pass at 600 m: about 0.3-1.5 hits per Regular gun, up to about 4 from an Ace Flakvierling. Test panel: flak on/off and accuracy (Phase 6 ties it to the AI level).
- **Where hits land:** simple zones per aircraft from its size and engines: cockpit, engines, radiators (chin on the Typhoon, booms on the P-38, inner wing on the Mosquito, under the wings on the Bf 109; none on the P-47, Fw 190 or Me 262), oil coolers, fuel tanks, wings, tail, fuselage. Protection where the sources show it (S23-S26: P-47 armoured cockpit and self-sealing tanks; Typhoon armour; P-38 self-sealing tanks and armour); the rest estimates.
- **Effects** (all through the same physics the AI uses): engine power lost, an engine destroyed or seized; coolant or oil running out, overheating, then seizure about a minute later; fuel leaking (self-sealing tanks seal in 15 s); fire burning through the wing in about 45 s unless a fast dive (over about 400 mph indicated) blows it out (product owner); elevator, aileron or rudder weakened; the airframe weakened (lower g limits, more drag) or a wing torn off; the pilot wounded (greys out sooner) or, about one hit in four, killed, ending the flight (product owner). The aircraft's own bomb burst now damages its parts (replaces part B's simple weakening).
- **Display:** notices, a damage line on the flight data (F3), white glycol and black oil trails, fire and smoke; flak tracer, puffs and thumps, and a clang when hit.
- **Estimates to note:** every leak rate, fire chance, armour effect, severity scale and crew accuracy is an estimate (not found in the sources read); they are recorded in the data with reasons.

## D63. Phase 6 part A: AI pilots that fly and fight (31 Dec 2026)
- **Same rules as the player (spec §5):** AI aircraft use the same flight model, weapons, ammunition, damage and pilot g limits (D44), through the same ControlInput (stick, rudder, throttle, power lever, triggers; tested). Rounds strike any aircraft but the one that fired them.
- **Flying:** a controller rolls the lift onto the acceleration needed to turn the flight path towards a wanted direction (and hold it up against gravity), pulls the g it needs within a limit, and keeps the sideslip at zero; its stick is bounded by the g it gives at that speed (no runaway pulls). It keeps clear of the ground by the height a pull-out from its present dive needs.
- **Fighting:** sees enemies ahead within 6 km, behind only when it checks its six; picks the nearest; breaks into a threat on its tail; otherwise attacks: straight at the target beyond 1.5 km, then at the gunnery lead (firing table, its aim error wandering), firing when the nose is within 2° plus its error and inside its firing range. Uses emergency power or boost in a fight. Blacked out, it flies on blind and cannot aim.
- **Skill (all estimates, game design):** Novice: reaction 1.2 s, aim 25 mil, fires from 700 m, looks behind every 10 s, pulls 5.2 g (blacks out), turns down to the stall, pulls 30% of the lead, goes head-on. Regular: 0.7 s, 12 mil, 450 m, 5 s, 4.8 g, 1.15 × stall, 70% lead, half the time avoids a head-on pass. Ace: 0.35 s, 5 mil, 400 m, 2 s, 4.5 g, 1.3 × stall (dives to regain speed), full lead, climbs off head-on passes.
- **Tuning found by the duel runs:** a runaway pull (11 g) broke airframes until the stick was bounded; Novices pulling 5.6 g G-LOC'd and crashed (lowered to 5.2 g, now blacking out); head-on passes decided fights in seconds (Aces now avoid them); 20 mm hits were too weak against airframes (wing and fuselage damage per hit raised: also makes flak hits a little worse).
- **Results (`npm run duel`, 10 runs, 300 s):** Aces win nearly every decided fight (about 49 of 55); many Bf 109 and Typhoon fights are undecided after 5 minutes; the Me 262 turns with a P-38 instead of slashing (part B).
- **In the game:** test panel opponents (none, 1, 2, 4; type; skill), starting 4 km ahead heading in; Tab marks enemy aircraft too; target view follows them. Low down a cruising Typhoon is about as fast as an Fw 190 on boost (historically right), so the Fw 190s close slowly unless you turn to fight.

## D64. Pilot g limits raised; g meter readable through blackout (31 Dec 2026, product owner; amends D44)
- Grey-out now starts at +5 g (was 4.1), full blackout at +6 g (was 4.7), G-LOC at +6.7 g (was 5.4; the product owner chose the same 0.7 g margin above blackout). Build-up (3 s) and recovery (12 s) and the negative-g limits are unchanged. Applies to player and AI alike.
- The g meter is drawn on its own layer above the blackout and redout, so it stays readable; the blackout and redout now also cover the place names, markers and gunsight.
- AI pulls scaled with the limits: Novice 6.3 g (past blackout), Regular 5.8 g (edge of blackout), Ace 5.0 g (below grey-out). Duel runs after the change (8 each): Aces win nearly every fight, with almost none undecided (the Me 262 against the P-38 still waits for part B's tactics).


## D65. Phase 6 part B: roles, tactics, the sun, pairs and watch mode (31 Dec 2026)
- **The sun** (S86, S87; product owner: mid-afternoon, mid-July 1944): fixed for 15 July 1944, 15:00 German summer time, at the middle of the game area. Worked out from published formulas: about 60° up, bearing 212° (south-south-west). The sky and the AI share it. An aircraft within 12° of the sun is lost in its glare beyond the pilot's "sun range" (Novice 600 m, Regular 1,500 m, Ace 3,000 m; estimates). Regulars and Aces climb towards a point on the sun side of their target ("keep the sun behind you", S89).
- **Interceptor:** vectored by ground control (it knows where the nearest enemy is within 30 km). Climbs to a set-up point above and behind its target (700 m higher; the jet 400 m), dives in only with the target within 40° of its nose, makes one pass, then zooms away and climbs again (boom and zoom). It turns with the enemy only if its type turns as well (judged by stalling speed, i.e. wing loading) and it is not an Ace. A target running away tail-on is simply chased.
- **Me 262 (spec §5):** slashing passes only. It keeps its pull to 3.5 g until the last 800 m of a pass, never climbs or turns hard below about 540 km/h, and after each pass extends straight away for 14 s. Caught close without height or speed, it runs until 3.5 km clear, then comes round. It opens fire a little further out (closing speed). Against a fighter that chases it (the P-38 duels) the fights end undecided: the jet can always leave, which matches its record.
- **Fighter-bomber** (S90: dive bombing "normally between 45 and 60 degrees"; rockets from shallower dives): flies to the target at the weapon's approach height (bombs 2,000 m, rockets 1,200 m, guns 600 m above it), rolls into a dive (about 50°, 30° and 15°), and works out the direction to fly so the weapon's real ballistics put it on the target. It releases bombs at 700 m, or higher if its pull-out needs more; rockets inside 900 m (S37 advises against firing inside 600 yd), as a salvo; strafing from 800 m. It climbs out, flies out and comes round while weapons remain (guns-only aircraft make 3 strafing passes), then heads home: the Allies west, the Germans east. Release heights, ranges and dive angles are estimates, as no figures were found in the sources read.
- **Bounced:** a fighter-bomber that sees an enemy coming at it inside 1.5 km, or on its tail, jettisons its bombs, fires off its RP-3s (they cannot be jettisoned, S57), defends and heads home.
- **Pairs** (S88): aircraft 2 and 4 are wingmen. They keep station 150 m out and 80 m back from their leader, who flies at 92% throttle so they have power in hand, and join the leader's fight.
- **Breaking off:** damaged past its skill's limit (Novice 0.7, Regular 0.4, Ace 0.3 on a 0-1 scale of engine loss, structure, fire and wounds; a fuel leak counts 0.25), a pilot breaks off and heads home.
- **Flying changes found by the runs (all AI, no physics change):**
  - in gentle manoeuvres (3.6 g or less: climbs, transits, formation, the jet's passes) turns hold height and reversals stay level, rather than looping and losing speed; hard fighting turns still trade height;
  - small changes of path are made by pushing (to −1 g), not by rolling inverted;
  - the forward-stick limit is wider;
  - nobody climbs below 1.5 × stalling speed;
  - the guns are aimed with the nose, not the flight path. The Me 262 flies 1.5° nose-down at speed, so its shells had been passing low;
  - at longer range the firing cone narrows to about a wingspan (8 m; 20 m when strafing);
  - an attack dive's ground margin is 60 m with a 1.5 s look-ahead (250 m and 6 s otherwise).
- **Flak:** each gun now engages the nearest enemy aircraft, AI included (German flak fires at Allied AI fighter-bombers). Its accuracy follows the AI level unless set on the panel.
- **Watch mode:** an AI pilot of the chosen skill flies the player's own aircraft, so you can watch with the chase, free and target views. German aircraft fly as interceptors; Allied aircraft with stores attack the target range.
- **Test panel:** opponent role (usual, fighters, interceptors, fighter-bombers). The usual role: the Allied player meets interceptors, the German player fighter-bombers (Typhoons with RP-3s, others with bombs) attacking the target range, or the airfield if the range is off.
- **Results:**
  - `npm run duel`, 6 runs: Aces won 93 of 96 fights against Novices (2 lost, 1 undecided), not counting the Me 262 against the P-38.
  - `npm run sortie`, 6 runs, median miss of bombs and rockets: P-47 bombs Ace 16 m, Novice 19 m; Typhoon RP-3 Ace 6 m, Novice 24 m; Mosquito Ace 19 m, Novice 37 m. Ace rockets are far more accurate than the 4% hit rate on tanks recorded after Normandy (Hawker Typhoon article); a candidate for tuning once Mike has seen it.
  - Interceptors usually reach the fighter-bombers after their attack, not before.
