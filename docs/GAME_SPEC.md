# WW2 Ground Attack 1944 - Game Specification

## 1. Vision
A browser flight simulator set over central and northern France between June and August 1944, in
daylight and fine weather. As an Allied pilot, the player attacks ground targets and evades
interceptors. As a German pilot, the player intercepts Allied fighter-bombers before they hit their
targets. Single player only, against AI. Authentic flight behaviour comes first; graphics are clean
and low-polygon.

## 2. Technical constraints
- HTML5, JavaScript ES2022 modules, Three.js, Vite, Vitest. No TypeScript, no other frameworks.
- No paid or copyrighted assets. Models, scenery and sounds are built in code. Map data is open
  data with its licence and credit recorded (docs/MAP_DATA.md).
- Published on GitHub Pages from `mdayv261/WW2-GroundAttack1944` (public). A push to `main` runs the
  tests, builds and deploys (`.github/workflows/deploy.yml`). Every push needs Mike's permission.
- Target 60 frames per second on a Mac at 1080p.
- Physics on a fixed 120 Hz step, separate from rendering. SI units internally.

## 3. Aircraft
All seven are flyable by the player and by the AI. Variants are confirmed in docs/AIRCRAFT_DATA.md.

| Aircraft | Side | Engines | Weapons to confirm in research |
|---|---|---|---|
| Republic P-47D-30 Thunderbolt (bubble canopy, dive-recovery flaps; D14) | Allied | 1 × P&W R-2800 | 8 × .50 cal; bombs; air-to-ground rockets (M8) |
| Hawker Typhoon Mk Ib | Allied | 1 × Napier Sabre | 4 × 20 mm; 8 × 60 lb RP-3 OR 2 bombs up to 1,000 lb |
| Lockheed P-38J-25 Lightning | Allied | 2 × Allison V-1710, counter-rotating | nose 1 × 20 mm + 4 × .50 cal; bombs; M8 rockets in M10 triple tubes (accepted deviation, D17) |
| de Havilland Mosquito FB Mk VI | Allied | 2 × Merlin 25 | 4 × .303 + 4 × 20 mm; 2 × 500 lb internal + 2 × 500 lb under wings |
| Messerschmitt Bf 109 G-6 (MW 50; D16) | German | 1 × DB 605 A with MW 50 (DB 605 AM) | 2 × MG 131, 1 × MG 151/20; optional gondolas; no rockets (D18) |
| Focke-Wulf Fw 190 A-8 | German | 1 × BMW 801 D-2 | 2 × MG 131, 4 × MG 151/20; no rockets (D18) |
| Messerschmitt Me 262 A-1a | German | 2 × Jumo 004 B | 4 × MK 108 |

Accepted historical deviation: in France in mid-1944 the Me 262 flew mainly as a fighter-bomber.
Here it is an interceptor (docs/DECISIONS.md D9).

## 4. Missions
### 4.1 Allied player: ground attack
- Targets: railway sidings, moving trains, bridges, tanks (parked and in column), airfields and parked aircraft.
- Mission types: single-target strike; armed reconnaissance (find targets along a road or rail line); airfield attack.
- Flow: briefing with map → choose aircraft and loadout → air or runway start → attack → evade interceptors → return or end mission.
- Success: required targets destroyed and the aircraft survives.

### 4.2 German player: interception
- Objective: shoot down the Allied fighter-bombers, preferably before they hit their targets.
- AI Allied aircraft fly real attack runs on the ground targets.
- Flow: briefing → scramble or air start → vectoring calls from ground control in German (bearing, distance, height; D20) → intercept → return or end mission.
- The attackers are lone fighter-bombers with no escort (D21).
- Success: attackers shot down or driven off before the targets are destroyed.

### 4.3 Menu options
- Side, aircraft, loadout, mission type and sector.
- Start type (air or runway).
- AI skill: Novice, Regular or Ace.
- Number of AI aircraft: 1, 2 or 4 (default 1).
- Flak on or off; assists on or off.

## 5. AI pilots
- Three levels: Novice, Regular, Ace.
- **Same rules as the player.** AI aircraft use the same flight model, weapons and damage rules, through the same control input. No hidden speed, ammunition or vision advantage.
- **Skill changes only:**
  - reaction time;
  - aiming error;
  - firing range;
  - energy management;
  - awareness of the sun and of six o'clock;
  - choice of manoeuvre.
- **Interceptor:**
  - climb to an advantage;
  - bounce from above;
  - avoid turning fights where its type is weaker;
  - disengage when damaged.
- **Attacker:**
  - navigate to the target;
  - attack with the correct weapon;
  - drop stores when bounced;
  - defend;
  - head for home.
- **Me 262:** fast slashing attacks; protects itself during low-speed take-off and landing.

## 6. Map and terrain
- **Area:** latitude 47.0 to 50.2 N, longitude 1.0 W to 4.5 E (lower Normandy to Champagne, the Loire to Picardy).
- **Layers:** primary and secondary roads, railway track, rivers, towns, forests, coastline, elevation.
- **Data:**
  - OpenStreetMap regional extracts (ODbL);
  - IGN data (Licence Ouverte 2.0) as a cross-check;
  - an open elevation model.
  - Details, licences and sizes are in docs/MAP_DATA.md.
- **1944 corrections:**
  - remove motorways, LGV high-speed lines, modern airports, ring roads and new reservoirs;
  - restore important closed 1944 railways where a reliable source shows them;
  - place 1944 airfields from historical sources;
  - reduce towns to their approximate 1944 size.
  - Every assumption is listed in docs/MAP_DATA.md.
- **Processing:** a script downloads, filters, simplifies and tiles the data once. Raw downloads are never committed.
- **In 3D:** only the chosen sector (about 60 × 60 km) is loaded, with distant detail reduced.
- **2D map:** a full-area map for the briefing and in flight (key M), showing roads, rail, rivers, towns and target markers.
- **Credits:** map data is credited on the menu screen and in README.

## 7. Flight model
- **Rigid body:** six degrees of freedom; fixed 120 Hz step; SI units; International Standard Atmosphere.
- **Aerodynamics:** stall and spin; compressibility at high dive speed.
- **Engines:**
  - power falls with altitude, following each supercharger's or turbocharger's full-throttle height;
  - boost limits and water or MW 50 injection limits, each with its time limit.
- **Propeller effects:** torque.
- **Twins and jet:**
  - P-38J: counter-rotating propellers;
  - P-38J and Mosquito: single-engine handling and feathering;
  - Me 262: slow jet throttle response and a risk of flame-out.
- **Equipment:** retractable gear, flaps, and dive brakes or dive-recovery flaps where fitted.
- **External stores:** their weight and drag affect performance until they are released.
- **Ground handling:** taxi, take-off and landing.
- **G limits (D15):**
  - each airframe has its own structural g limit, where it is damaged or breaks;
  - every pilot, player or AI, without a g-suit (D44, amended by D64): grey-out from +5 g, **blackout at +6 g**, **G-LOC at +6.7 g**; red vision from -2 g, **redout at -3 g**, incapacitated beyond -3 g. No control inputs are accepted past +6.7 g or -3 g. The g meter stays readable through blackout and redout.
- **Validation:** top speed, climb, stall and ceiling within 10% of sourced figures; a table per aircraft.
- **Debug overlay (F3):**
  - airspeed (indicated and true), altitude, angle of attack, sideslip, g;
  - thrust, lift, drag;
  - boost or ata, rpm and temperatures.

## 8. Weapons, damage and ground targets
- **Ballistics:**
  - guns, rockets and bombs follow gravity and drag;
  - gun convergence;
  - period gunsights.
- **Damage to aircraft:** engine, coolant, fuel, oil, pilot, control surfaces, structure and fire.
- **Ground targets:**
  - separate strength for locomotives, wagons, bridges, tanks, buildings and parked aircraft;
  - heavy tanks need bombs or rockets, not machine guns.
- **Bomb blast:** bombs released too low damage the player's own aircraft.
- **Flak:**
  - light anti-aircraft guns at bridges, yards and airfields;
  - can be switched off;
  - scaled by AI level.

## 9. Controls, views, graphics and sound
- **Controls:** keyboard, mouse and Logitech Extreme 3D Pro joystick, all rebindable.
- **Views:** cockpit, chase, free look, target view and weapon-release view.
- **Instruments:** cockpit instruments and an optional HUD.
- **Units:** follow the aircraft's nation by default (Allied mph/ft, US in Hg, British lb/sq in boost; German km/h/m/ata), with a menu override (D19).
- **Sound:** synthesised engines, guns, rockets, bombs and warnings.
- **Sky:** blue sky, sun, and scattered fair-weather and altocumulus cloud.
- **Models:** low-polygon models and scenery built in code. 1944 markings, with Allied invasion stripes from June 1944.

## 10. Phases and exit checks
| Phase | Content | Exit check |
|---|---|---|
| 0 | Foundations and research: documents, skeleton, aircraft and map data research | Every figure sourced; tests run |
| 1 | Flight model: P-47D, Typhoon, Bf 109 G-6, Fw 190 A-8 | Validation table within 10% |
| 2 | Controls, cameras, ground handling, take-off and landing | Mike can fly a circuit in each |
| 3 | Twins and jet: P-38J, Mosquito, Me 262 | Validation and engine-out checks pass |
| 4 | France map and world: data pipeline, terrain, roads, rail, rivers, towns, airfields | Mike can navigate by landmarks using the map |
| 5 | Weapons, damage and ground targets, including trains and flak | Each target type can be destroyed with a suitable weapon |
| 6 | AI pilots (air combat and ground attack), 3 levels | Ace beats Novice in most test runs |
| 7 | Missions and menus for both sides | Full mission from menu to result, Allied and German |
| 8 | Controls screen, assists, sound (warnings and the rest; weapon and engine sound came early, D61), performance, player guide | Mike's check |
| 9 | Publish release 1.0 to GitHub Pages | Live site checked |
