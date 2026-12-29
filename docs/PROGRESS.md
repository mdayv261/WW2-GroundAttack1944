# Progress

Read this at the start of every session.

## Current status: Phase 0 (foundations and research) mostly done, 29 Dec 2026. Exit check partly met: see "Left".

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
- **Data test:** every figure in AIRCRAFT_DATA.md cites a known source and has a valid confidence level. 138 figures were checked.
- **Deploy file:** `.github/workflows/deploy.yml` tests, builds and publishes on a push to main. It has not been pushed.
- **Aircraft research, first pass:** 22 sources, 138 figures.
  - **Fw 190 A-8: well covered.** Focke-Wulf and RLM data sheets: dimensions, weights, engine ratings, speeds, climb, ceiling, armament, fuel and g limits.
  - **Bf 109 G-6: mostly covered.** RLM sheet, Messerschmitt records, Luftwaffe dive limits and the AFDU trial. Span, length and rounds per gun are still missing.
  - **Mosquito FB VI:** Merlin 25 limits from the Pilot's Notes, and A&AEE speeds and climb. Dimensions and weights are still missing.
  - **P-38J:** 1945 AAF pilot training manual and the NASM record. Engine ratings are still missing.
  - **Me 262 A-1a:** 1945 RAE flight tests and the NASM record.
  - **P-47D: thin.** A NACA P-47D-30 report gives wing area, engine and weights only.
  - **Typhoon: nothing yet** (see Known issues).
- **Map research:**
  - licences: OSM ODbL, Copernicus DEM and IGN Licence Ouverte 2.0;
  - measured download sizes;
  - a published-size budget under 60 MB;
  - the 1944 correction rules and the first assumptions.
- **Build:** `npm run build` makes a 524 KB site.

## Phase 0: left
1. **Typhoon and P-47D research.** Both are needed for Phase 1.
   - The archive site removed its P-47, P-38 and Typhoon documents.
   - The Internet Archive copies were refused to automated requests on 29 Dec 2026.
   - Next: retry slowly, or Mike opens a few links in his browser and saves the pages.
2. **Variant decisions** (see Questions 1-2).
3. **Fill the smaller gaps** listed in AIRCRAFT_DATA.md (Mosquito and 109 dimensions, P-38 engine ratings, rounds per gun).

## Known issues
- **Missing archive documents.** wwiiaircraftperformance.org returns "not found" for its P-47, P-38 and Typhoon pages and files.
- **Blocked museum sites.** The NMUSAF site blocks automated reading (403). The RAF Museum's collection pages were not found at the expected addresses.
- **Vitest warning.** Vitest prints a warning that Node 25 is not on its list. Tests run correctly, and the deploy uses Node 24.
- **Repository not visible.** The GitHub repository `mdayv261/WW2-GroundAttack1944` is not visible to the signed-in account (D8).

## Questions for Mike
1. **P-47D variant.** The D-25 has no dive-recovery flaps; the D-30 has them, but it reached France later in 1944 (date still to be sourced). Which should the game use?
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
