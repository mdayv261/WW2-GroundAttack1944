# Aircraft Data

Research record for the seven aircraft and their weapons. Phase 0 first pass, 29 Dec 2026.
Values are stored in SI units; the figure and unit exactly as printed in the source sit beside them.

## How to read this file

- **Source** holds source IDs (S1, S2 …) from the table below. A figure that no source gives is
  marked `ASSUMPTION` and must say why in Notes. There are none yet: anything not found is listed under
  "Open research gaps" with no value.
- **Confidence**
  - `high`: two independent sources agree, or a museum record of an original aircraft gives it.
  - `medium`: one source, or a close variant, or sources from the same origin (for example two
    Focke-Wulf sheets), or slight disagreement explained in Notes.
  - `estimate`: not in any source; reason and method in Notes.
- **Allowed sources** (CLAUDE.md): museum records, period test reports and data sheets, pilot's
  manuals, official histories, recognised reference books, NACA/NASA reports. Scans of period
  documents hosted on archive sites (wwiiaircraftperformance.org, kurfurst.org, archive.org) count, and
  are labelled "scan on archive site" (product owner, 29 Dec 2026, D7). No Wikipedia, forums or game sites.
- `tests/aircraftData.test.js` checks every data row: a known source ID (or ASSUMPTION), a valid
  confidence, and a note on every estimate.
- Unit conversions: 1 PS = 0.7355 kW; 1 hp = 0.7457 kW; 1 lb = 0.4536 kg; 1 ft = 0.3048 m;
  1 mph = 0.4470 m/s = 1.609 km/h; 1 km/h = 0.2778 m/s; 1 sq ft = 0.0929 m²; 1 ata = 98.07 kPa;
  1 lb/sq in = 6.895 kPa; 1 in Hg = 3.386 kPa; 1 lbf = 4.448 N.

## Variants (proposed; to be confirmed with the product owner)

| Aircraft | Proposed variant | Why | Status |
|---|---|---|---|
| P-47D | D-25 (bubble canopy, water injection, no dive-recovery flaps) or D-30 (adds dive-recovery flaps) | The only detailed sourced test so far is a D-30 (S17). The D-30 has dive-recovery flaps, which the spec asks for "where fitted" | **Decision needed** |
| Typhoon Mk Ib | Sabre IIA, sliding bubble canopy, four-blade propeller | Typical of 2nd TAF in mid-1944 | Not yet sourced |
| P-38J | J-25 (power-boosted ailerons, dive-recovery flaps) | NASM: boosted ailerons from the J-25; dive flaps fitted in 1944 (S16) | Medium |
| Mosquito | FB Mk VI with Merlin 25s | A&AEE tested FB VIs with Merlin 25s (S13, S14); Pilot's Notes give Merlin 25 limits (S12) | Medium |
| Bf 109 G-6 | G-6 with DB 605 A and MW 50 (the GL/C-E2 sheet's G-6 column is "2 × 10 min Methanol") | S6, dated 20 Aug 1944 | **Decision needed**: plain G-6 at 1.42 ata, or MW 50 |
| Fw 190 A-8 | BMW 801 D-2, with the March 1944 increased boost (1.58/1.65 ata) for fighters | S5. The C3-injection version was for fighter-bombers only | Medium |
| Me 262 | A-1a, two Jumo 004 B | Product owner's choice. Historical role deviation recorded in DECISIONS.md D9 | Accepted |

## Sources

| ID | Source | URL | Type |
|---|---|---|---|
| S1 | Focke-Wulf Flugzeugbau, Abt. Flugmechanik-L, "Flugleistungen über der Höhe, Normaljäger Fw 190 A-8", Blatt 131, Bl. n.J. 190.801-084, 12 Jan 1944 | https://www.wwiiaircraftperformance.org/fw190/fw190-a8-12jan44.jpg | Manufacturer performance sheet (scan on archive site) |
| S2 | GL/C-E2, "Flugzeug-Entwicklungs-Blatt Fw 190 (J)", Nr. 7578/44 gKdos, 1 Nov 1944 (values as of 11 May 1944) | https://www.wwiiaircraftperformance.org/fw190/fw190-a8-glce2.jpg | RLM official data sheet (scan on archive site) |
| S3 | Focke-Wulf, "Einmotorige Jäger: Leistungsdaten", 1 Oct 1944, signed Voigtsberger | https://www.wwiiaircraftperformance.org/fw190/leistungsdaten-1-10-44.jpg | Manufacturer performance table (scan on archive site) |
| S4 | Focke-Wulf Flugzeugbau Bremen, "Baubeschreibung Nr. 284, Jagdflugzeug Fw 190 A-8", Blatt 1 (Kennblatt) and 2, 27 Nov 1944 | https://www.wwiiaircraftperformance.org/fw190/td284.pdf | Manufacturer type description (scan on archive site) |
| S5 | Focke-Wulf report "Motorseitige Leistungssteigerung" (engine-side performance increase, Fw 190 with BMW 801 D), 15 Mar 1944; English translation by J. Dietrich and M. Williams | https://www.wwiiaircraftperformance.org/fw190/fw190-A-8-boost-15-03-44.html | Manufacturer report (translation on archive site; original scan linked there) |
| S6 | GL/C-E2, "Flugzeug-Entwicklungs-Blatt Bf 109 (J)" for G-5, G-6 and G-6/AS, Nr. 7536/44 gKdos, 20 Aug 1944 | https://www.wwiiaircraftperformance.org/me109/glce2-109g6.jpg | RLM official data sheet (scan on archive site) |
| S7 | Bayerische Flugzeugwerke Regensburg (now Messerschmitt GmbH), "Meßbrief Me 109 G", Blatt 5 (Triebwerk), for Bf 109 G-6 WNr 16647, 8 Apr 1943 | https://www.wwiiaircraftperformance.org/me109/Me109_G6_WkNr_16647_Messbrief_p5.jpg | Manufacturer measurement record (scan on archive site) |
| S8 | "Bf 109 G-2, G-4, G-6 Bedienungsvorschrift", p. 26, section J (Sturz- und Gleitflug) | https://www.wwiiaircraftperformance.org/me109/me109g2-6-pg26.jpg | Luftwaffe operating handbook (scan on archive site) |
| S9 | "Technical Instructions of the Generalluftzeugmeister", Berlin, 28 Aug 1942, "Me 109 – wing breakages"; A.I.2(g) translation, 15 Jan 1943 | https://www.wwiiaircraftperformance.org/me109/tig28aug42.jpg | Luftwaffe instruction (British intelligence translation, scan on archive site) |
| S10 | Messerschmitt AG, Versuchsbericht 109 10 L 43, "Leistungsmessung Me 109 G-6 Tropen mit DB 605 A; Einfluß verschiedener Anbauten", 16 Jun 1943 (English translation) | https://www.wwiiaircraftperformance.org/me109/me109g-16476.html | Manufacturer test report (translation on archive site). Read through the fetch tool's text, not the scan |
| S11 | Air Fighting Development Unit, "Tactical Trials – Me.109G-6/U-2" (aircraft TP.814), under Air Ministry letter S.5217/DAT of 31 Jul 1944 | https://www.wwiiaircraftperformance.org/me109/me109g6-tactical.html | Period trial report (transcription on archive site) |
| S12 | Air Ministry, A.P. 2019E (and related Mosquito marks), Pilot's Notes, Part III Operating Data, paras. 60-61A, pp. 30-31 | https://www.wwiiaircraftperformance.org/mosquito/mosquito-vi-pilot-notes-op-data.jpg | Pilot's Notes (scan on archive site) |
| S13 | A&AEE Boscombe Down, Mosquito FB Mk VI HJ.679 (2 Merlin 25), brief performance trials, 19 Sep 1943: Fig. 1 (climb), Fig. 2 (level speeds) and the archive site's summary of the report | https://www.wwiiaircraftperformance.org/mosquito/mosquito.html (figures: …/mosquito/hj679-climb.jpg, …/hj679-level.jpg) | Period test report (scans and summary on archive site). Numbers come from the site's summary, cross-checked by eye against the charts |
| S14 | A&AEE Boscombe Down, Mosquito FB Mk VI HX.809 (2 Merlin 25), level speeds at normal and increased boost, 1 Feb 1944: archive site's summary | https://www.wwiiaircraftperformance.org/mosquito/mosquito.html (report: …/mosquito/hx809.pdf) | Period test report (summary on archive site) |
| S15 | HQ AAF, Office of Assistant Chief of Air Staff, Training, "Pilot Training Manual for the Lightning P-38", 1945 | https://archive.org/details/PilotTrainingManualP38 | Official AAF manual (scan on archive.org, read from its OCR text). Its data page describes the late P-38 (P-38L era) |
| S16 | Smithsonian NASM, Lockheed P-38J-10-LO Lightning, A19600295000 | https://airandspace.si.edu/collection-objects/lockheed-p-38j-10-lo-lightning/nasm_A19600295000 | Museum record, original aircraft |
| S17 | C. C. Daft, R. F. Goranson and J. P. Reeder, "Flight Measurements of Flying Qualities of a P-47D-30 Airplane (AAF No. 43-3441) to Determine Longitudinal Stability and Control and Stalling Characteristics", NACA RM, 18 Feb 1948 | https://ntrs.nasa.gov/citations/20090022749 | NACA research report |
| S18 | F. Smith and J. Brotherton, "Note on the performance in flight of the German jet-propelled aircraft Messerschmitt 262, Heinkel 162 and Arado 234", RAE Tech. Note F.A. 235/5 (Aero. 1705), Oct 1945 (TNA AVIA 6/9201) | https://www.wwiiaircraftperformance.org/me262/RAE-german-jets.pdf | Period test report (scan on archive site) |
| S19 | Smithsonian NASM, Messerschmitt Me 262 A-1a Schwalbe, A19600328000 | https://airandspace.si.edu/collection-objects/messerschmitt-me-262-1a-schwalbe-swallow/nasm_A19600328000 | Museum record, original aircraft |
| S20 | War Department, TM 9-225, "Browning Machine Gun Caliber .50 M2, Aircraft, Fixed and Flexible", 30 Apr 1942, p. 2 (data) | https://archive.org/details/TM9-225_1942 | Government technical manual (scan on archive.org, read from its OCR text) |
| S21 | "Handbuch der Flugzeug-Bordwaffenmunition 1936-1945", Teil 1 (Schußtafeln, E-Stelle Rechlin E 6 firing tables) | https://archive.org/details/HandbuchDerFlugzeugBordwaffenmunitionHandbookOfAirborneWeaponsAmmunition19361945German | Period test tables in a retyped compilation (compiler and date not stated; read from its OCR text) |
| S22 | Department of the Army, TM 9-1985-2 / TO 11A-1-26, "German Explosive Ordnance (Bombs, Fuzes, Rockets, Land Mines, Grenades and Igniters)", 1953 | https://archive.org/details/tm-9-1985-2-german-explosive-ordnance-bombs-fuzes-rockets-land-mines-grenades-and-igniters-1953 | Government technical manual (scan on archive.org, read from its OCR text) |

## Focke-Wulf Fw 190 A-8

| Quantity | SI value | Original figure | Source | Confidence | Notes |
|---|---|---|---|---|---|
| Wing span | 10.5 m | b = 10,5 m | S4 | medium | |
| Wing area | 18.3 m² | F = 18,3 m² | S2, S4 | high | Two official sheets agree |
| Aspect ratio | 6.0 | b²/F = 6,0 | S2, S4 | high | |
| Length (greatest) | 8.95 m | L = 8,95 m | S4 | medium | |
| Height (greatest, propeller blade vertical) | 3.15 m | H = 3,15 m (Luftschr. quer) | S4 | medium | |
| Main wheels | 0.700 m dia × 0.175 m | 700 Ø x 175 mm | S4 | medium | Tail wheel 350 × 135 or 380 × 150 mm |
| Equipped weight (Rüstgewicht) | 3200 kg | 3,2 t | S2 | medium | Empty airframe structure alone is 1225 kg (S4, Leerzellengewicht) |
| Take-off weight, fighter | 4300 kg | 4300 kg | S1, S3 | medium | S2: 4365 kg; S4: 4400-4450 kg. All Focke-Wulf or RLM figures, so not independent. Spread is 3.5% |
| Take-off weight with 300 l drop tank | 4680 kg | 4,68 t | S2 | medium | |
| Take-off weight, fighter-bomber | 4775 kg | G = 4775 kg (Jabo-Einsatz) | S4 | medium | |
| Limit load factor, fighter at 4450 kg | 6.0 g | n_A = 6,0 | S4 | medium | Abfanglastvielfaches (pull-out load factor) |
| Limit load factor, fighter-bomber at 4775 kg | 5.5 g | n_A = 5,5 | S4 | medium | |
| Engine | BMW 801 D (D-2) | BMW 801 D (F 600); ab ca. Juli 44 BMW 801 TU | S4 | medium | 801 TU from about July 1944 |
| Take-off and emergency power (Start- u. Notleistung) | 1324 kW | 1800 PS; 2700 U/min, 1,42 ata | S1, S2 | medium | rpm and ata from S1, PS from S2 |
| Climb and combat power, sea level | 1162 kW | 1580 PS; 2400 U/min, 1,32 ata | S1, S2 | medium | |
| Climb and combat power at full-throttle height | 1000 kW at 5200 m | 1360 PS / 5,2 km | S2 | medium | |
| Max continuous power, sea level | 1015 kW | 1380 PS | S2 | medium | |
| Max continuous power at full-throttle height | 890 kW at 5500 m | 1210 PS / 5,5 km | S2 | medium | |
| Increased boost, fighter (no C3 injection) | 155 kPa / 162 kPa | 1,58 ata (1st supercharger gear), 1,65 ata (2nd gear); 10 min | S5 | medium | March 1944: "not yet approved by Rechlin". S3 gives speeds with it (below) |
| Increased boost, fighter-bomber with C3 injection | 162 kPa | 1,65 ata, C3 injection 65 l/min, 3 × 10 min per sortie, 10 min cool-down; not in 2nd gear | S5 | medium | |
| Propeller | VDM, 3 blades, 3.3 m | VDM 3,3 / 3 | S2 | medium | |
| Internal fuel | 640 l | 525 l + 115 l (rear fuselage) | S2, S4 | high | S4: the 115 l tank was fitted to all A-8s from Aug-Sep 1944 and could instead hold MW 50 or GM 1 |
| Drop tank | 300 l | Abwurfbehälter 300 l | S2, S4 | high | |
| Max speed, emergency power, sea level | 152.2 m/s | 548 km/h | S3 | medium | S2 gives 555 km/h |
| Max speed, emergency power, at full-throttle height | 178.9 m/s at 6300 m | 644 km/h in 6,3 km | S3 | medium | S2: 645 km/h at 6.2 km. Both from Focke-Wulf data |
| Max speed, combat power, at full-throttle height | 170.6 m/s at 5800 m | 614 km/h in 5,8 km | S3 | medium | S2: 618 km/h at 5.8 km |
| Max speed, increased boost, sea level | 160.6 m/s | (578) km/h | S3 | medium | Bracketed values in S3 are emergency power with increased boost |
| Max speed, increased boost, at full-throttle height | 181.1 m/s at 5500 m | (652) km/h in (5,5) km | S3 | medium | |
| Service ceiling (0.5 m/s), combat power | 9950 m | 9,95 km | S3 | medium | S2: 10.3 km at 4.12 t. With increased boost 10.6 km (S3) |
| Rate of climb, combat power, at full-throttle height | 9.6 m/s at 5500 m | 9,6 m/s in 5,5 km | S3 | medium | 14.0 m/s at 4.9 km with increased boost (S3). S2 gives w_steig 14.4 m/s (condition not stated) |
| Time to 8000 m | 804 s | 13,4 min auf 8 km | S2 | medium | |
| Take-off roll on concrete | 430 m | 430 m | S3 | medium | S2: 350 m |
| Take-off distance to 20 m | 715 m | 715 m | S3 | medium | S2: 650 m |
| Landing speed | 45.8 m/s at 3800 kg | 165 km/h / 3,8 t | S2 | medium | |
| Guns, fuselage | 2 × MG 131, 475 rounds each | 2 MG 131 je 475 Schuß | S1, S4 | high | |
| Guns, wing roots | 2 × MG 151/20, 250 rounds each | 2 MG 151 je 250 Schuß | S1, S4 | high | |
| Guns, outer wings | 2 × MG 151/20, 140 rounds each | 2 MG 151 außen je 140 Schuß | S1, S4 | high | A-8/R-2: 2 × MK 108 with 55 rounds instead (S4) |
| Bomb rack | ETC 501 (moved 200 mm forward), later ETC 504 | Rüstsatz ETC 501 / ETC 504 | S4 | medium | Load not stated in the pages read |

## Messerschmitt Bf 109 G-6

| Quantity | SI value | Original figure | Source | Confidence | Notes |
|---|---|---|---|---|---|
| Wing area | 16.2 m² | 16,2 m² | S6 | medium | |
| Aspect ratio | 6.0 | 6,0 | S6 | medium | |
| Empty weight | 2260 kg | Leergewicht 2,26 t | S6 | medium | G-5 column (pressurised G-6); G-6 column left blank |
| Equipped weight | 2545 kg | Rüstgewicht 2,545 t | S6 | medium | G-5 column |
| Take-off weight | 3200 kg | Abfluggewicht 3,2 t | S6 | medium | G-6 column |
| All-up weight with gondola guns (G-6/U-2) | 3396 kg | approx. 7,488 lbs | S11 | medium | Captured aircraft TP.814 |
| Engine | DB 605 A | DB 605 A oder B | S6, S7 | high | Fuel 87 octane (OZ 87) per S7 |
| Take-off and emergency power | 1085 kW | 1475 PS; 2800 U/min; 1,42 ata | S6, S7 | high | In April 1943 marked "temporarily barred" by VT-Anweisung Nr. 2206 (S7). Date cleared not yet found |
| Climb and combat power, sea level | 963 kW | 1310 PS; 2600 U/min; 1,30 ata; 30 min | S6, S7 | high | |
| Climb and combat power at full-throttle height | 919 kW at 5800 m | 1250 PS / 5,8 km | S6 | medium | |
| Max continuous power | 791 kW | 1075 PS; 2300 U/min; 1,15 ata | S6, S7 | high | |
| Max rpm, level and climb | 2800 rpm | 2800 U/min | S7 | medium | |
| Max rpm in a dive | 3000 rpm | 3000 U/min | S7 | medium | S8 gives 2800 U/min in a dive. Disagreement to resolve |
| Crankshaft rotation | left (anticlockwise), seen in the direction of flight | Drehsinn der Kurbelwelle: links | S7 | medium | Propeller direction after the reduction gear still to be confirmed |
| MW 50 use | 2 × 10 min | Einsatzfall 2 × 10 min Methanol | S6 | medium | Small print on the scan. Power with MW 50 not yet found |
| Propeller | VDM 9-12087, 3 blades, 3.0 m | VDM 3,0 / 3 | S6, S10 | high | |
| Internal fuel | 400 l | Kraftstoff 0,3 t = 400 l | S6 | medium | |
| Max speed, combat power, sea level | 137.5 m/s | 495 km/h | S6 | medium | S10 (tropical G-6, fully equipped): 304-306 mph = 489-492 km/h |
| Max speed, combat power, at full-throttle height | 173.6 m/s at 6500 m | 625 km/h / 6,5 km | S6 | medium | S10 (tropical, sand filter): 379 mph = 610 km/h at 21,063 ft |
| Max speed, emergency power (MW 50 column), sea level | 158.3 m/s | 570 km/h | S6 | medium | Read from small print in the G-6 column |
| Max speed, emergency power, at full-throttle height | 180.6 m/s | 650 km/h | S6 | medium | Height not legible |
| Service ceiling | 11500 m | 11,5 km | S6 | medium | S10: 36,516 ft (11.13 km) for the tropical G-6 at 7,187 lb |
| Time to 6000 m | 420 s | 7 min auf 6 km | S6 | medium | |
| Rate of climb (w_steig) | 16 m/s | 16 m/s | S6 | medium | Condition not stated |
| Take-off roll / to 20 m | 300 m / 585 m | 300 - 585 m | S6 | medium | |
| Landing speed | 47.2 m/s | 170 km/h | S6 | medium | |
| Dive limit up to 3 km | 208.3 m/s IAS | 750 km/h | S8, S9 | high | S8: "harsh aileron use in the dive and pull-out leads to failure" |
| Dive limit at 5 km | 194.4 m/s IAS | 700 km/h | S9 | medium | |
| Dive limit at 7 km | 159.7 m/s IAS | 575 km/h | S9 | medium | |
| Dive limit at 9 km | 125.0 m/s IAS | 450 km/h | S9 | medium | |
| Dive limit at 11 km | 111.1 m/s IAS | 400 km/h | S9 | medium | |
| Guns, fuselage | 2 × MG 131 | 2x MG 131 | S6, S11 | high | Rounds per gun not yet found |
| Engine cannon | 1 × MG 151/20 | 1x MG 151 | S6, S11 | high | Rounds per gun not yet found |
| Underwing gondolas (optional) | 2 × MG 151/20 | 2 x M.G. 151/20 m.m. cannon in under-wing gondolas | S11 | medium | Speed loss about 7 mph (S10) |
| Under-fuselage store | 250 kg bomb or drop tank | "A 250 K.G. bomb may be carried … in place of the fuel tank" | S11 | medium | |

## de Havilland Mosquito FB Mk VI (Merlin 25)

| Quantity | SI value | Original figure | Source | Confidence | Notes |
|---|---|---|---|---|---|
| Merlin 25 fuel | 100 or 150 grade | 100 octane or 150 grade | S12 | medium | |
| Max take-off (to 1,000 ft) | 3000 rpm, +124 kPa boost | 3,000 r.p.m., +18 lb/sq in (both fuels) | S12 | medium | Boost is gauge (above atmospheric) |
| Max climbing, 1 hour | 2850 rpm, +62 kPa | 2,850 r.p.m., +9 lb/sq in | S12 | medium | |
| Max continuous | 2650 rpm, +48 kPa | 2,650 r.p.m., +7 lb/sq in | S12 | medium | |
| Combat, 5 min, 100 octane | 3000 rpm, +124 kPa | 3,000 r.p.m., +18 lb/sq in | S12 | medium | |
| Combat, 5 min, 150 grade | 3000 rpm, +172 kPa | 3,000 r.p.m., +25 lb/sq in | S12, S14 | high | S14 tested at +25 |
| Coolant / oil limits, combat | 125 °C / 105 °C | 125 / 105 °C | S12 | medium | Climbing: coolant 125, oil 90 |
| Test weight, climb | 9970 kg and 9535 kg | ~21,980 lb and ~21,020 lb | S13 | medium | With auxiliary wing drop tanks |
| Test weight, level speeds | 9070 kg | mean weight ~20,000 lb | S13 | medium | |
| Max level speed, F.S. gear, tanks on | 162.3 m/s at 3630 m | 363 mph at 11,900 ft | S13 | medium | HJ.679 judged 10-15 mph below average (S13, S14) |
| Max level speed, F.S. gear, tanks off | 164.5 m/s at 3660 m | 368 mph at 12,000 ft | S13 | medium | |
| Max level speed, M.S. gear, tanks on | 156.9 m/s at 1430 m | 351 mph at 4,700 ft | S13 | medium | |
| Max level speed, +18 lb, F.S. gear (HX.809) | 162.3 m/s at 3810 m | 363 mph at 12,500 ft | S14 | medium | |
| Max level speed, +25 lb, F.S. gear (HX.809) | 165.0 m/s at 2190 m | 369 mph at 7,200 ft | S14 | medium | |
| Max level speed, sea level, max full-throttle boost (23.9 lb) | 158.3 m/s | 354 mph | S14 | medium | |
| Max rate of climb, M.S. gear | 8.84 m/s at 3170 m | 1,740 ft/min at 10,400 ft | S13 | medium | Loading I (21,020 lb) |
| Time to 20,000 ft | 771 s | 12.85 min | S13 | medium | Loading I |
| Estimated service ceiling | 9080 m | 29,800 ft | S13 | medium | Loading I |

## Lockheed P-38J Lightning

| Quantity | SI value | Original figure | Source | Confidence | Notes |
|---|---|---|---|---|---|
| Propeller rotation | Left anticlockwise, right clockwise (pilot's view) | "propeller on the right engine rotates clockwise while the one on the left rotates counter-clockwise" | S15, S16 | high | Both sources agree |
| Wing span | 15.8 m | NASM: 1580 cm (51 ft 10 in); manual: 52 ft | S15, S16 | high | NASM figure is from the artefact record |
| Wing area | 30.43 m² | 327.5 sq ft | S15 | medium | |
| Aspect ratio | 8.26 | 8.26:1 | S15 | medium | |
| Gross weight, combat | 7257 kg | 16,000 lbs | S15 | medium | 1945 manual, late (L-era) aircraft |
| Max speed | over 187.8 m/s | "over 420 mph" | S15 | medium | No altitude given. NASM quotes 420+ mph at 25-30,000 ft for the P-38L |
| Operational ceiling | 9144 m | 30,000 feet | S15 | medium | |
| Stall, power off, flaps and gear up, 19,000 lb | 46.9 m/s IAS | 105 mph | S15 | medium | OCR lost the lighter-weight values |
| Stall, power off, flaps and gear down | 30.8 / 33.1 / 34.9 m/s IAS | 69 / 74 / 78 mph at 15,000 / 17,000 / 19,000 lb | S15 | medium | |
| Red-line IAS, up to 10,000 ft | 187.8 m/s | 420 mph | S15 | medium | Decreasing with height |
| Red-line IAS at 30,000 ft | 129.6 m/s | 290 mph | S15 | medium | |
| Power-boosted ailerons | from P-38J-25 | "installed in all Lightnings beginning with version J-25" | S16 | high | Museum record |
| Dive-recovery flaps | fitted 1944 | "Lockheed installed dive recovery flaps under each wing in 1944" | S16 | high | Block not stated by NASM |
| Guns | 4 × .50 cal, 300-500 rounds each; 1 × 20 mm, 150 rounds | "Three hundred to 500 rounds … 150 rounds for the cannon" | S15 | medium | |
| Stores (1945 manual) | 2 bombs up to 907 kg each; 10 rockets | "2 bombs up to 2000 lbs each"; "Installations to carry 10 rockets" | S15 | medium | 1945 (P-38L). Not evidence for rockets on a J in mid-1944 |

## Republic P-47D Thunderbolt

| Quantity | SI value | Original figure | Source | Confidence | Notes |
|---|---|---|---|---|---|
| Wing area | 27.87 m² | Total wing area, sq ft 300 | S17 | medium | D-30 |
| Engine | Pratt & Whitney R-2800-59 | R-2800-59 | S17 | medium | D-30 |
| Propeller | Curtiss, 4 blades | Propeller (four blades) Curtiss | S17 | medium | Diameter not legible |
| Dive-recovery flaps | fitted (D-30) | "incorporates an R-2800-59 engine, a dorsal fin, dive-recovery flaps, round-nose ailerons, and a bubble canopy" | S17 | medium | |
| Test gross weight range | 5384-5987 kg | 11,870 to 13,200 pounds | S17 | medium | Test aircraft, not a standard loading |

## Messerschmitt Me 262 A-1a

| Quantity | SI value | Original figure | Source | Confidence | Notes |
|---|---|---|---|---|---|
| Wing span | 12.5 m | 12.5 m (40 ft 11 in) | S19 | medium | |
| Length | 12.1 m | 12.1 m (39 ft 9 in) | S19 | medium | |
| Height | 3.8 m | 3.8 m (12 ft 7 in) | S19 | medium | |
| Wing area | 21.0 m² | 226 sq ft | S18 | medium | |
| Aspect ratio | 7.5 | 7.5 | S18 | medium | |
| All-up weight (no ammunition) | 6681 kg | 14,730 lbs | S18 | medium | NASM gross 6,010 kg (S19): 10% lower. To resolve |
| Weight with tanks empty | 5044 kg | 11,120 lbs | S18 | medium | NASM empty weight 4,419 kg (S19) |
| Engines | 2 × Junkers Jumo 004 B | Jumo 004B axial flow | S18, S19 | high | |
| Static thrust, each | 8.9 kN | 2000 lb nominal static thrust | S18 | medium | |
| Max engine speed | 8700 rpm | 8700 R.P.M. maximum | S18 | medium | Nozzle bullet moves above 8000 rpm or 300 mph ASI |
| Thrust lapse with height | proportional to (p/T)^n, n = 2 at top speed, 1.4 in the climb | as printed | S18 | medium | |
| Profile drag at 100 ft/s | 295 N | 66 lb (66.3 estimated) | S18 | medium | Useful for drag calibration |
| Max level speed, sea level | about 218 m/s | about 488 mph (read from Fig. 1) | S18 | medium | Read from a graph, ±5 mph |
| Max level speed, best height | about 237 m/s at about 6700-7300 m | about 530 mph at 22,000-24,000 ft (Fig. 1) | S18 | medium | NASM: 870 km/h (540 mph), height not stated |
| Rate of climb, sea level | about 16.8 m/s | about 3,300 ft/min (Fig. 1) | S18 | medium | About 2,000 ft/min at 15,000 ft |
| Guns | 4 × 30 mm MK 108 | "four 30-mm cannons" | S19 | medium | Rounds per gun not yet found |
| Throttle handling | Slow, careful throttle movement needed to avoid compressor stall | "as long as the pilot used care in moving the throttles to avoid an engine compressor stall" | S19 | medium | |

## Hawker Typhoon Mk Ib

No figures sourced yet. See "Open research gaps".

## Weapons

| Quantity | SI value | Original figure | Source | Confidence | Notes |
|---|---|---|---|---|---|
| .50 M2 aircraft gun, rate of fire | 11.7-14.2 rounds/s | 700 to 850 rounds per minute | S20 | medium | |
| .50 M2 aircraft gun, mass (fixed) | 27.9 kg | 61.4 pounds | S20 | medium | |
| MG 151/20 mine shell (M-Gesch.), mass and muzzle velocity | 0.092 kg, 775-790 m/s | 92 g; 775 m/s, revised to 790 m/s (May 1943) | S21 | medium | 95 g / 770 m/s in the 1945 revision |
| MK 108 mine shell, mass and muzzle velocity | 0.330 kg, 500 m/s | 330 g; 500 m/s (Ausf. A) | S21 | medium | 20 Jul 1944 revision: 370 g, 485 m/s (its own note says 475 m/s) |
| 13 mm (MG 131) HE tracer, mass and muzzle velocity | 0.034 kg, 750 m/s | 34 g; 750 m/s | S21 | medium | Noisy OCR. AP tracer: 38.5 g, 710 m/s |
| SC 250 bomb, total / filling | 249 kg / 130 kg | 548 lb / 287 lb | S22 | medium | |
| SC 500 bomb, total / filling | 500 kg / 220 kg | 500 kg / 220 kg | S22 | medium | |
| 21 cm spin-stabilised HE rocket (Wgr. 42 Spr., the WGr 21 round), total / filling | 109.5 kg / 10.2 kg | 241.3 lb / 22.4 lb | S22 | medium | Burn time and velocity not in that entry |

## Open research gaps

Phase 1 cannot validate the P-47D or Typhoon until these are filled. The gaps in the twin and jet sections are needed by Phase 3, and the weapon gaps by Phase 5.

**Why the gaps:**
- **Typhoon and P-47 documents moved.** wwiiaircraftperformance.org removed its P-47, P-38 and Typhoon pages and files in late 2026. The Internet Archive holds copies but was refusing automated requests (HTTP 429/503) on 29 Dec 2026. Planned retry: slowly, or Mike opens them in a browser.
- **Museum fact sheets blocked.** The NMUSAF site refused automated reading (HTTP 403).
- **RAF Museum pages not found.** Its collection pages could not be found at the expected addresses.

**Hawker Typhoon Mk Ib (everything):**
- dimensions and weights;
- Sabre IIA ratings and boost limits;
- propeller;
- speed against height, climb, ceiling and stall;
- dive limit and g limit;
- fuel;
- rounds per Hispano;
- RP-3 and bomb loads, and their speed penalty.
- **Sources to try:** the Typhoon IB Aircraft Data Sheet, A&AEE R.8762 and R.7700, the AFDU tactical trials and USAAF report Eng-47-1658-E (all on the archive site's removed Typhoon page), A.P. 1803A Pilot's Notes, and the RAF Museum MN235 record.

**P-47D:**
- span, length, empty and gross weight;
- R-2800-59/-63 ratings with and without water injection (the 3 Feb 1944 and 24 Jun 1944 AAF documents);
- speed and climb against height;
- stall and ceiling;
- dive limits and g limit;
- fuel;
- rounds per gun;
- M8 rocket introduction date;
- the D-25 against D-30 differences.

**P-38J:**
- length, empty and gross weight for the J-25;
- V-1710-89/91 ratings (take-off, military, war emergency) and turbo critical altitude;
- single-engine minimum control speed;
- speed and climb against height (the "Performance Data on Fighter Aircraft" PDF is saved but not yet read);
- fuel;
- 1944 bomb loads.

**Mosquito FB VI:**
- span, length, wing area, tare and maximum weight;
- propeller;
- stall and single-engine safety speed;
- dive limit;
- fuel;
- rounds per gun;
- bomb bay and wing bomb loads (2 × 500 lb internal: the Series 2 question).

**Bf 109 G-6:**
- span and length;
- rounds for the MG 131 and MG 151;
- the date 1.42 ata was cleared;
- MW 50 power;
- the propeller rotation direction.

**Fw 190 A-8:**
- bomb load on the ETC 501;
- rounds and data for the WGr 21 if used.

**Me 262 A-1a:**
- rounds per MK 108;
- fuel capacity;
- Jumo 004 B throttle limits and flame-out data;
- take-off run and landing speed;
- Mach limit;
- a source for the KG 51 operations in France in 1944.

**Weapons:**
- .303 Browning;
- 20 mm Hispano Mk II/V and M2;
- MK 108 rate of fire;
- RP-3 with 60 lb head;
- US M8 4.5 in rocket;
- US 500 lb and 1,000 lb GP;
- British 500 lb and 1,000 lb MC;
- rates of fire for the German guns.

## Historical problems found so far

1. **Me 262 role.** NASM says Hitler ordered about 30% of airframes completed as A-2a fighter-bombers (S19). The game flies the A-1a as an interceptor over France. This is an accepted deviation, D9. No source yet for the KG 51 detachment in France.
2. **P-38J rockets.** The only rocket evidence so far is the 1945 manual's "10 rockets" (S15), from the P-38L era. Rockets on a P-38J in mid-1944 would be a deviation.
3. **Bf 109 G-6 emergency power.** In April 1943 the 1.42 ata rating was "temporarily barred" (S7). By August 1944 the RLM sheet lists the G-6 with MW 50 (S6). For June-August 1944 the game needs a choice between 1.42 ata only and MW 50 (decision needed).
4. **Fw 190 A-8 boost.** In March 1944 the fighter boost increase was "not yet approved by Rechlin" (S5). The October 1944 Focke-Wulf table quotes it (S3). Whether it was in service by June-August 1944 still needs confirming.
5. **WGr 21 rockets** are listed as an anti-bomber weapon. The game's targets are fighters, so they are proposed to be left out (open question).
6. **P-47D-30 dive-recovery flaps** (S17). If the game models the D-25, it has no dive flaps. The D-30 adds them, but its date of arrival in France is not yet sourced.
