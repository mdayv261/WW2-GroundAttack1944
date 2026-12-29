# WW2 Ground Attack 1944

Single-player browser flight simulator: ground attack and interception over central and northern
France, June to August 1944. Mike is the product owner: a retired mechanical engineer, not a
professional programmer. Explain results and decisions in plain English, briefly.

Full specification: @docs/GAME_SPEC.md
Current status: read docs/PROGRESS.md at the start of every session.
Design decisions: docs/DECISIONS.md. Aircraft data: docs/AIRCRAFT_DATA.md. Map data: docs/MAP_DATA.md.

Repository: mdayv261/WW2-GroundAttack1944 (public). Live game: https://mdayv261.github.io/WW2-GroundAttack1944/

## Commands
- npm run dev       start the dev server
- npm test          run all tests
- npm run build     production build
- npm run preview   serve the production build locally

## Reference projects (keep all codebases separate)
- Dawn Patrol (WW1), ../WW1-DawnPatrol and github.com/mdayv261/WW1-DawnPatrol:
  process, documents, architecture, AI pilots, controls, publishing.
- Battle of Britain 1940, github.com/mdayv261/WW2-BattleOfBritain:
  WW2 aircraft, phase structure, weapons, damage.
- Country Airfield Flight Simulator, github.com/mdayv261/CountryAirfield-FlightSim:
  ground handling, airfield scenery, altocumulus sky, instruments.
- Do not copy code. If a module is worth adapting, ask Mike first, one module at a time.

## Scope
- Single player only. No multiplayer, no game server. Daytime, fine weather only.
- Player chooses a side (Allied or German), then an aircraft. The opponent is AI (Novice, Regular, Ace).
- Allied: P-47D, Typhoon Mk Ib, P-38J, Mosquito FB VI. German: Bf 109 G-6, Fw 190 A-8, Me 262 A-1a.
- Period June to August 1944: invasion stripes, airfields, and stores in service at that time.

## Rules
- Plan first. List the files you will change and wait for Mike's approval.
- One phase at a time. Do not start the next phase until Mike confirms the current one passes its exit check.
- SI units internally (m, kg, s, N, Pa, rad). Convert only for display (mph/ft or km/h/m, selectable).
- No magic numbers: one data file per aircraft in src/aircraft/, constants in named data files.
- Never invent aircraft or map data. Every figure in docs/AIRCRAFT_DATA.md has value, unit, original
  figure, source ID and confidence (high: two independent sources or an original-aircraft museum
  record; medium: one source or a close variant; estimate: state why). Gaps go under
  "Open research gaps" with no value.
- Sources: museum records (RAF Museum, NMUSAF, Smithsonian, de Havilland Museum), pilot's manuals,
  period flight test reports, official histories, recognised reference books, NACA/NASA reports.
  Scans of period documents on archive sites (wwiiaircraftperformance.org, kurfurst.org,
  archive.org) count, labelled "scan on archive site". Wikipedia may be used for technical and period
  information where those sources are lacking (D12): label it "Wikipedia", give the article, section and
  revision date, and mark it medium unless an independent source agrees. The War Thunder wiki is a last
  resort for performance figures and weapon loadouts where no other source has a figure (D13): always
  `estimate`, never overriding another source. No Reddit or forums; no other game websites.
- Flag every deviation from published or historical figures to Mike and record it in docs/DECISIONS.md.
- Validation: top speed, climb, stall and ceiling within 10% of sourced figures; a table per aircraft.
- Write tests for every physics, weapons, AI and map-processing change. Run npm test before saying done.
- Keep files under about 400 lines; split modules when larger.
- Physics never imports render, UI or audio, and never touches the page (DECISIONS D3).
- Never commit raw map downloads (data/raw/ is git-ignored).
- Ask before anything that creates an account, costs money, downloads large data or changes GitHub
  (including every push). Tell Mike download and published sizes before downloading.
- Ask questions when a requirement is unclear.
- At the end of each phase: tell Mike exactly what to test in the browser, update docs/PROGRESS.md
  (done, left, known issues), record significant choices in docs/DECISIONS.md, and commit.
