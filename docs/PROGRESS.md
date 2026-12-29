# Progress

Read this at the start of every session.

## Current status: Phase 0 (foundations and research) done, 29 Dec 2026, apart from Mike's variant decisions. Wikipedia allowed as a gap-filler (D12).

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
1. **Variant decisions** (Questions 1-2).
2. **Smaller gaps.** These are listed in AIRCRAFT_DATA.md "Open research gaps": dive and g limits for the Allied fighters, rounds per gun for the P-47, Mosquito and Me 262, and the P-38J engine ratings. They can be filled at the start of Phase 1 or Phase 3, when each aircraft is built.
3. **Exit check.** "Every figure sourced; test runs" is now met: every recorded figure has a source, and the 218 tests pass.

## Known issues
- **Missing archive documents.** wwiiaircraftperformance.org returns "not found" for its P-47, P-38 and Typhoon pages and files.
- **Blocked museum sites.** The NMUSAF site blocks automated reading (403). The RAF Museum's collection pages were not found at the expected addresses.
- **Vitest warning.** Vitest prints a warning that Node 25 is not on its list. Tests run correctly, and the deploy uses Node 24.
- **Repository not visible.** The GitHub repository `mdayv261/WW2-GroundAttack1944` is not visible to the signed-in account (D8).

## Decided 29 Dec 2026
- **P-47:** the D-30 with dive-recovery flaps (D14).
- **G limits:** each airframe has its own structural limit (P-47D-30: -5/+12 g); pilots have no g-suit, so +6 g blackout and -2 g redout (D15).

## Questions for Mike
1. ~~P-47D variant~~ **Decided:** the D-30 with dive-recovery flaps (D14).
2. **Bf 109 G-6 engine.** Should it be the plain G-6 at 1.42 ata, or the G-6 with MW 50 (the August 1944 RLM sheet lists the G-6 with 2 × 10 min methanol)?
3. **P-38J rockets.** Leave them off, or offer them as a flagged deviation? The rocket evidence is from 1945 (P-38L).
4. **German WGr 21 rockets.** These were anti-bomber weapons. Leave them off, or offer them as a flagged option?
5. **Display units.** Should the default follow the aircraft's nation (Allied mph/ft, German km/h/m, as in Battle of Britain), or be one global setting?
6. **German ground-control calls.** English, or German with English subtitles?
7. **Escorts.** Do Allied AI attackers ever have fighter escort when Mike flies German?
8. **Map download.** About 1.8 GB of OpenStreetMap regional extracts plus about 130 MB of elevation, in Phase 4. Is that acceptable? Also, may I install map tools with Homebrew then?
9. **Repository name.** What exact repository name or account did you create? I could not see it.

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
