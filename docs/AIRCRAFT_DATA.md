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
  are labelled "scan on archive site" (product owner, 29 Dec 2026, D7). Wikipedia is allowed where
  those sources are lacking (product owner, 29 Dec 2026, D12): it fills gaps only, never overrides a
  period document, and alone it is `medium`. The War Thunder wiki is a last resort for performance
  figures and weapon loadouts only (product owner, 29 Dec 2026, D13): it fills a gap only where no other
  source has a figure, and is always `estimate`. Where another source already has the figure, the
  War Thunder value appears in Notes as a cross-check only. No forums; no other game sites.
- `tests/aircraftData.test.js` checks every data row: a known source ID (or ASSUMPTION), a valid
  confidence, and a note on every estimate.
- Unit conversions: 1 PS = 0.7355 kW; 1 hp = 0.7457 kW; 1 lb = 0.4536 kg; 1 ft = 0.3048 m;
  1 mph = 0.4470 m/s = 1.609 km/h; 1 km/h = 0.2778 m/s; 1 sq ft = 0.0929 m²; 1 ata = 98.07 kPa;
  1 lb/sq in = 6.895 kPa; 1 in Hg = 3.386 kPa; 1 lbf = 4.448 N.

## Variants (proposed; to be confirmed with the product owner)

| Aircraft | Proposed variant | Why | Status |
|---|---|---|---|
| P-47D | **D-30** with dive-recovery flaps (bubble canopy, R-2800-59 with water injection) | NACA tested a D-30 (S17); War Thunder page is a D-30 (S41). Wikipedia's specifications are for the D-40 (S23) | **Decided** by the product owner, 29 Dec 2026 (D14) |
| Typhoon Mk Ib | Sabre IIA, four-blade propeller | Wikipedia's top speed is for the Sabre IIA with a 4-blade propeller (S24) | Medium |
| P-38J | J-25 (power-boosted ailerons, dive-recovery flaps) | The final 210 J models; both features from this block (S16, S25) | High |
| Mosquito | FB Mk VI with Merlin 25s | A&AEE tested FB VIs with Merlin 25s (S13, S14); Pilot's Notes give Merlin 25 limits (S12) | Medium |
| Bf 109 G-6 | **G-6 with MW 50** (DB 605 A with MW 50, known as DB 605 AM) | RLM sheet's G-6 column "2 × 10 min Methanol" (S6, 20 Aug 1944); DB 605 AM up to 1,800 PS (S40) | **Decided** by the product owner, 29 Dec 2026 (D16) |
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
| S23 | Wikipedia, "Republic P-47 Thunderbolt": "Specifications (P-47D-40 Thunderbolt)" (cites P-47 Thunderbolt in Action and NMUSAF) and text; revision 1393523389, 27 Dec 2026 | https://en.wikipedia.org/w/index.php?oldid=1393523389 | Wikipedia (D12) |
| S24 | Wikipedia, "Hawker Typhoon": "Specifications (Typhoon Mk Ib)" (cites Mason 1991) and text; revision 1390906222, 11 Dec 2026 | https://en.wikipedia.org/w/index.php?oldid=1390906222 | Wikipedia (D12) |
| S25 | Wikipedia, "Lockheed P-38 Lightning": "Specifications (P-38L)" (cites the P-38H/J/L Pilot's Flight Operating Instructions) and text; revision 1391018683, 11 Dec 2026 | https://en.wikipedia.org/w/index.php?oldid=1391018683 | Wikipedia (D12) |
| S26 | Wikipedia, "de Havilland Mosquito": "Specifications (B Mk.XVI)" and text on the FB Mk VI; revision 1390381880, 9 Dec 2026 | https://en.wikipedia.org/w/index.php?oldid=1390381880 | Wikipedia (D12) |
| S27 | Wikipedia, "Messerschmitt Bf 109": "Specifications (Bf 109G-6)" (cites Green and Swanborough, The Great Book of Fighters); revision 1390080879, 7 Dec 2026 | https://en.wikipedia.org/w/index.php?oldid=1390080879 | Wikipedia (D12) |
| S28 | Wikipedia, "Messerschmitt Bf 109 variants"; revision 1388785768, 30 Nov 2026 | https://en.wikipedia.org/w/index.php?oldid=1388785768 | Wikipedia (D12) |
| S29 | Wikipedia, "Focke-Wulf Fw 190": "Specifications (Fw 190 A-8)" (cites Nowarra 1993); revision 1389749630, 5 Dec 2026 | https://en.wikipedia.org/w/index.php?oldid=1389749630 | Wikipedia (D12) |
| S30 | Wikipedia, "Messerschmitt Me 262": "Specifications (Me 262 A-1a)" (cites Loftin 2004; Radinger and Schick 1996 from Messerschmitt data) and text; revision 1393581675, 27 Dec 2026 | https://en.wikipedia.org/w/index.php?oldid=1393581675 | Wikipedia (D12) |
| S31 | Wikipedia, "Kampfgeschwader 51" (cites de Zeng, Stankey and Creek 2007); revision 1383892937, 5 Nov 2026 | https://en.wikipedia.org/w/index.php?oldid=1383892937 | Wikipedia (D12) |
| S32 | Wikipedia, "Napier Sabre": Variants; revision 1371421006, 26 Aug 2026 | https://en.wikipedia.org/w/index.php?oldid=1371421006 | Wikipedia (D12) |
| S33 | Wikipedia, "Junkers Jumo 004"; revision 1374097247, 9 Sep 2026 | https://en.wikipedia.org/w/index.php?oldid=1374097247 | Wikipedia (D12) |
| S34 | Wikipedia, "Hispano-Suiza HS.404"; revision 1393485873, 27 Dec 2026 | https://en.wikipedia.org/w/index.php?oldid=1393485873 | Wikipedia (D12) |
| S35 | Wikipedia, "MG 131 machine gun"; revision 1328395078, 19 Dec 2025 | https://en.wikipedia.org/w/index.php?oldid=1328395078 | Wikipedia (D12) |
| S36 | Wikipedia, "MK 108 cannon"; revision 1364736319, 18 Jul 2026 | https://en.wikipedia.org/w/index.php?oldid=1364736319 | Wikipedia (D12) |
| S37 | Wikipedia, "RP-3"; revision 1379704401, 11 Oct 2026 | https://en.wikipedia.org/w/index.php?oldid=1379704401 | Wikipedia (D12) |
| S38 | Wikipedia, "M8 (rocket)"; revision 1350949783, 25 Apr 2026 | https://en.wikipedia.org/w/index.php?oldid=1350949783 | Wikipedia (D12) |
| S39 | Wikipedia, "M2 Browning"; revision 1391323438, 13 Dec 2026 | https://en.wikipedia.org/w/index.php?oldid=1391323438 | Wikipedia (D12) |
| S40 | Wikipedia, "Daimler-Benz DB 605"; revision 1358725691, 10 Jun 2026 | https://en.wikipedia.org/w/index.php?oldid=1358725691 | Wikipedia (D12) |
| S41 | War Thunder wiki, "P-47D-30 (China)", game version 2.63.0.31, read 29 Dec 2026. Each row has four values: Realistic fully upgraded / Realistic stock / Arcade upgraded / Arcade stock (confirmed from the page code). Only the first is used | https://wiki.warthunder.com/unit/p-47d_30_china | Game website: last resort, always `estimate` (D13) |
| S42 | Daimler-Benz DB 605 AM data sheet (1944): ratings at 0 m, 4.0 km and 5.8 km, full-throttle height, propeller rotation | http://www.kurfurst.org/Engine/DB60x/DB605_datasheets_AM.html | Engine data sheet (transcription on archive site) |
| S43 | Messerschmitt Oberammergau, "Leistungen Me 109 G-14/U4 mit DB 605 AM u. ASM", A/IV/140/44 and data sheet A/IV/141/44, 5 Jul 1944 (calculated values) | http://www.kurfurst.org/Performance_tests/109G14_PBLeistungen/Leistungen_g14u4_am-asm.html | Manufacturer calculated performance (transcription on archive site; the site notes the original is barely readable in places) |
| S44 | War Thunder wiki, "Typhoon Mk Ib", game version 2.63, read 29 Dec 2026 (first of four values: Realistic, fully upgraded) | https://wiki.warthunder.com/unit/typhoon_mk1b | Game website: last resort, always `estimate` (D13) |
| S45 | War Thunder wiki, "Bf 109 G-6", read 29 Dec 2026 (Realistic, fully upgraded) | https://wiki.warthunder.com/unit/bf-109g-6 | Game website: last resort, always `estimate` (D13) |
| S46 | War Thunder wiki, "Fw 190 A-8", read 29 Dec 2026 (Realistic, fully upgraded) | https://wiki.warthunder.com/unit/fw-190a-8 | Game website: last resort, always `estimate` (D13) |
| S47 | HQ Air Materiel Command, Wright Field, Summary Report F-SU-1111-ND, "Me 262 A-1 Pilot's Handbook" (F. D. Van Wart), 10 Jan 1946; pp. 95-108, 18 pages. A US translation of the German handbook, made for the captured aircraft; this copy is retyped | Copy supplied by the product owner (Manual_Me_262A-1.pdf); not published | Period pilot's handbook (official USAAF report; retyped copy) |
| S49 | AAF Engineering Division, Memorandum Report Eng-47-1706-A, "Flight Tests on the Lockheed P-38J Airplane, AAF No. 42-67869", 4 Feb 1944: principal results at 16,597 lb | https://www.wwiiaircraftperformance.org/p-38/p-38.html | Period flight test (summary on archive site) |
| S50 | AAF Materiel Command, Memorandum Report FS-M-19-1656-A, "P-38J Airplane, AAF No. 43-13563", 27 Oct 1943: level speeds with bhp, manifold pressure and turbo rpm by height | https://www.wwiiaircraftperformance.org/p-38/p-38.html | Period flight test (summary on archive site) |
| S51 | AAF Engineering Division, Memorandum Report Eng-47-1749-A, "Flight Tests on the Lockheed P-38J Airplane, AAF No. 43-28392 Using 44-1 Fuel", 5 Jul 1944 | https://www.wwiiaircraftperformance.org/p-38/p-38.html | Period flight test (summary on archive site) |
| S52 | AAF Materiel Command, Engineering Division (Brig. Gen. F. O. Carroll), "Performance Data on Fighter Aircraft", 26 Jul 1944, with Table I (P-38J, P-47, P-51B, P-80A) | https://www.wwiiaircraftperformance.org/mustang/Performance_Data_on_Fighter_Aircraft.pdf | Period official comparison (scan on archive site). Computed for comparison at 10,000 ft density height |
| S53 | Rolls-Royce, "Merlin 24, 25, 26, 27, 224, 225 Engines: altitude performance at 3,000 r.p.m. with 400 m.p.h. ram" (Fig. 1, TNA AVIA 6/5817) | https://www.wwiiaircraftperformance.org/mosquito/merlin25-powercurve.jpg | Engine manufacturer's chart (scan on archive site) |
| S57 | Air Ministry, A.P. 2019E-P.N., "Mosquito FB VI Pilot's Notes", January 1950 edition: para 18 (flaps), para 40 (take-off), para 52 (limitations) | https://airpages.ru/eng/uk/mos_02.shtml (and mos_03, mos_05) | Pilot's notes (transcription on archive site; OCR errors visible, figures checked for consistency) |
| S66 | Wikipedia, "MG 151 cannon": MG 151/20 specifications and Development (cites Williams 2002); revision 1382786606 | https://en.wikipedia.org/w/index.php?oldid=1382786606 | Wikipedia (D12) |
| S67 | Wikipedia, ".303 British": Mark VII; revision 1380323250 | https://en.wikipedia.org/w/index.php?oldid=1380323250 | Wikipedia (D12) |
| S68 | Wikipedia, "M1919 Browning machine gun": "Browning .303 Mark II"; revision 1393908356 | https://en.wikipedia.org/w/index.php?oldid=1393908356 | Wikipedia (D12) |
| S69 | War Department, TM 9-395, "4.5\" Aircraft Rocket Materiel", 12 Sep 1944: paras 3, 4, 13 | http://www.ibiblio.org/hyperwar/USA/ref/TM/pdfs/TM9-395.pdf | Government technical manual (scan on archive site, read from the page images) |
| S70 | Bureau of Ordnance, OP 1280 (First Revision), "Aircraft Bombs", 30 Aug 1955: sections 4.4-4.8 (AN-M57A1, AN-M64A1, AN-M65A1) | https://archive.org/details/bombs-navord-op-1280-1955 | Government manual (scan on archive.org, read from its OCR text). Post-war, describing the wartime bombs |
| S71 | Department of the Army, TM 9-1985-1, "British Explosive Ordnance", 17 Jul 1952: pp. 29-31 (500 lb and 1,000 lb M.C.) | https://archive.org/details/tm-9-1985-1-british-explosive-ordnance-1952 | Government technical manual (scan on archive.org, read from its OCR text) |
| S72 | Wikipedia, "Gun harmonisation" (cites AAF Manual 200-1, 30 Jan 1945); revision 1300945667 | https://en.wikipedia.org/w/index.php?oldid=1300945667 | Wikipedia (D12) |
| S73 | Wikipedia, "Gyro gunsight": British and German developments; revision 1369309796 | https://en.wikipedia.org/w/index.php?oldid=1369309796 | Wikipedia (D12) |
| S74 | War Thunder wiki, "Mosquito FB Mk VI", game version 2.63.0.31, read 30 Dec 2026 | https://wiki.warthunder.com/unit/mosquito_fb_mk6 | Game website, last resort (D13): estimate |
| S75 | Wikipedia, ".50 BMG": History (armour penetration); revision 1393199982 | https://en.wikipedia.org/w/index.php?oldid=1393199982 | Wikipedia (D12) |
| S76 | Department of the Army, TM 9-1325-200, "Bombs and Bomb Components", April 1966: 4-2 (nose fuze delays) | https://archive.org/details/TM91325200BombsAndBombComponents | Government technical manual (scan on archive.org, OCR). Post-war; fuzes of the wartime AN series |
| S77 | Wikipedia, "Tiger I": specifications (Ausf. E) and armour; revision 1391201468 | https://en.wikipedia.org/w/index.php?oldid=1391201468 | Wikipedia (D12) |
| S78 | Wikipedia, "Panther tank": specifications and armour; revision 1392826084 | https://en.wikipedia.org/w/index.php?oldid=1392826084 | Wikipedia (D12) |
| S79 | Wikipedia, "Panzer IV": specifications (Ausf. H, 1943) and armour; revision 1392236674 | https://en.wikipedia.org/w/index.php?oldid=1392236674 | Wikipedia (D12) |
| S80 | Wikipedia, "Sd.Kfz. 251": specifications and armour; revision 1380732120 | https://en.wikipedia.org/w/index.php?oldid=1380732120 | Wikipedia (D12) |
| S81 | French Wikipedia, "140-101 à 370 État ou 140 C SNCF": characteristics; revision 241886744 | https://fr.wikipedia.org/w/index.php?oldid=241886744 | Wikipedia (D12) |
| S82 | Wikipedia, "2 cm Flak 30, Flak 38 and Flakvierling 38": specifications and ammunition; revision 1385857755 | https://en.wikipedia.org/w/index.php?oldid=1385857755 | Wikipedia (D12) |
| S83 | Wikipedia, "3.7 cm Flak 18/36/37": specifications and development; revision 1337328506 | https://en.wikipedia.org/w/index.php?oldid=1337328506 | Wikipedia (D12) |
| S84 | Wikipedia, "Bofors 40 mm L/60 gun": specifications and development; revision 1389251690 | https://en.wikipedia.org/w/index.php?oldid=1389251690 | Wikipedia (D12) |
| S85 | Wikipedia, "M45 quad mount": specifications; revision 1380926311 | https://en.wikipedia.org/w/index.php?oldid=1380926311 | Wikipedia (D12) |
| S86 | Wikipedia, "Position of the Sun": declination of the Sun, calculations; revision 1390659032 | https://en.wikipedia.org/w/index.php?oldid=1390659032 | Wikipedia (D12) |
| S87 | Wikipedia, "Solar azimuth angle" (subsolar point and atan2 formula), revision 1390660821; and "Solar zenith angle", revision 1380715396 | https://en.wikipedia.org/w/index.php?oldid=1390660821 | Wikipedia (D12) |
| S88 | Wikipedia, "Finger-four": the Rotte (pair) and Schwarm (two pairs); the leader attacks, the wingman scans for threats and protects him; revision 1356888909 | https://en.wikipedia.org/w/index.php?oldid=1356888909 | Wikipedia (D12) |
| S89 | Wikipedia, "Dicta Boelcke": "If possible, keep the sun behind you" (1916); revision 1333651853 | https://en.wikipedia.org/w/index.php?oldid=1333651853 | Wikipedia (D12) |
| S90 | Wikipedia, "Dive bomber": method, dives "normally between 45 and 60 degrees"; rockets allowed smaller dive angles; revision 1384932146 | https://en.wikipedia.org/w/index.php?oldid=1384932146 | Wikipedia (D12) |
| S48 | War Thunder wiki, "Me 262 A-1a", read 29 Dec 2026 (Realistic, fully upgraded) | https://wiki.warthunder.com/unit/me-262a-1a | Game website: last resort, always `estimate` (D13) |

## Focke-Wulf Fw 190 A-8

| Quantity | SI value | Original figure | Source | Confidence | Notes |
|---|---|---|---|---|---|
| Wing span | 10.5 m | b = 10,5 m | S4, S29 | high | Wikipedia: 10.506 m |
| Wing area | 18.3 m² | F = 18,3 m² | S2, S4 | high | Two official sheets agree |
| Aspect ratio | 6.0 | b²/F = 6,0 | S2, S4 | high | |
| Length (greatest) | 8.95 m | L = 8,95 m | S4, S29 | high | |
| Height (greatest, propeller blade vertical) | 3.15 m | H = 3,15 m (Luftschr. quer) | S4, S29 | high | |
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
| Increased boost, fighter (no C3 injection) | 155 kPa / 162 kPa | 1,58 ata (1st supercharger gear), 1,65 ata (2nd gear); 10 min | S5 | medium | March 1944: "not yet approved by Rechlin". S3 gives speeds with it (below). Wikipedia: up to 1980 PS (1456 kW) at 1.65 ata for 10 min (S29) |
| Increased boost, fighter-bomber with C3 injection | 162 kPa | 1,65 ata, C3 injection 65 l/min, 3 × 10 min per sortie, 10 min cool-down; not in 2nd gear | S5 | medium | |
| Propeller | VDM, 3 blades, 3.3 m | VDM 3,3 / 3 | S2 | medium | |
| Internal fuel | 640 l | 525 l + 115 l (rear fuselage) | S2, S4, S29 | high | S4: the 115 l tank was fitted to all A-8s from Aug-Sep 1944 and could instead hold MW 50 or GM 1 |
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
| Undercarriage strength | takes a 4.5 m/s sink rate | "designed to withstand a sink rate of 4.5 m/s, double the strength factor usually required" | S29 | medium | Wide-tracked, inward-retracting; hydraulic wheel brakes |
| Bomb rack | ETC 501 (moved 200 mm forward), later ETC 504 | Rüstsatz ETC 501 / ETC 504 | S4 | medium | Load not stated in the pages read |
| Top speed, game (cross-check only) | 181.1 m/s at 5500 m | 652 km/h at 5,500 m | S46 | estimate | Game website (D13); value may be tuned for gameplay. Realistic mode, fully upgraded. Matches S3's increased-boost figure exactly (652 km/h at 5.5 km) |
| Structural g limit, game | about -6 / +13 g | ≈ -6/13 G | S46 | estimate | Game website (D13); value may be tuned for gameplay. Realistic mode, fully upgraded. Break-up reference (D15). The design load factor 6.0 at 4450 kg (S4) is the sourced limit |
| Speed limits, game | 253.3 m/s IAS; Mach 0.83; gear 86.1 m/s IAS | 912 km/h; 0.83 M; gear 310 km/h | S46 | estimate | Game website (D13); value may be tuned for gameplay. Realistic mode, fully upgraded |
| Rate of climb, game | 14.1 m/s | 14.1 m/s | S46 | estimate | Game website (D13); value may be tuned for gameplay. Realistic mode, fully upgraded. Close to S2's 14.4 m/s |

## Messerschmitt Bf 109 G-6

| Quantity | SI value | Original figure | Source | Confidence | Notes |
|---|---|---|---|---|---|
| Wing area | 16.2 m² | 16,2 m² | S6 | medium | Wikipedia: 16.05 m² (S27), 1% smaller |
| Wing span | 9.925 m | 9.925 m | S27 | medium | |
| Length | 8.95 m | 8.95 m | S27 | medium | |
| Height | 2.6 m | 2.6 m | S27 | medium | |
| Aspect ratio | 6.0 | 6,0 | S6 | medium | |
| Empty weight | 2260 kg | Leergewicht 2,26 t | S6, S27 | high | G-5 column of S6 (pressurised G-6). Wikipedia G-6: 2247 kg, within 0.6% |
| Equipped weight | 2545 kg | Rüstgewicht 2,545 t | S6 | medium | G-5 column |
| Take-off weight | 3200 kg | Abfluggewicht 3,2 t | S6 | medium | G-6 column. Wikipedia: gross 3148 kg, maximum 3400 kg (S27) |
| All-up weight with gondola guns (G-6/U-2) | 3396 kg | approx. 7,488 lbs | S11 | medium | Captured aircraft TP.814 |
| Engine | DB 605 A | DB 605 A oder B | S6, S7 | high | Fuel 87 octane (OZ 87) per S7 |
| Take-off and emergency power | 1085 kW | 1475 PS; 2800 U/min; 1,42 ata | S6, S7 | high | In April 1943 marked "temporarily barred" by VT-Anweisung Nr. 2206 (S7). Date cleared not yet found |
| Climb and combat power, sea level | 963 kW | 1310 PS; 2600 U/min; 1,30 ata; 30 min | S6, S7 | high | |
| Climb and combat power at full-throttle height | 919 kW at 5800 m | 1250 PS / 5,8 km | S6 | medium | |
| Max continuous power | 791 kW | 1075 PS; 2300 U/min; 1,15 ata | S6, S7 | high | |
| Max rpm, level and climb | 2800 rpm | 2800 U/min | S7 | medium | |
| Max rpm in a dive | 3000 rpm | 3000 U/min | S7 | medium | S8 gives 2800 U/min in a dive. Disagreement to resolve |
| Crankshaft rotation | left (anticlockwise), seen in the direction of flight | Drehsinn der Kurbelwelle: links | S7 | medium | Propeller direction after the reduction gear still to be confirmed |
| MW 50 use | 2 × 10 min | Einsatzfall 2 × 10 min Methanol | S6 | medium | Small print on the scan |
| Engine with MW 50 | DB 605 AM (DB 605 A with MW 50) | "DB 605AM: 605A with MW-50 system, up to 1800 PS" | S40, S42 | high | |
| DB 605 AM maximum power (with MW 50), 2800 rpm | 1324 kW at 0 m; 1250 kW at 4000 m | 1800 PS at 0 m; 1700 PS at 4000 m | S42 | medium | MW 50 is cut off at 5.7 km, where power drops (S43) |
| DB 605 AM combat power (Kurzleistung), 2600 rpm | 938 kW at 0 m; 919 kW at 5800 m | 1275 PS at 0 m; 1250 PS at 5800 m | S42 | medium | S7 and S6 give 1310 PS at sea level for the DB 605 A. The 2.7% difference is noted |
| DB 605 AM continuous power | 772 kW at 0 m (2300 rpm); 794 kW at 5500 m | 1050 PS; 1080 PS | S42 | medium | |
| DB 605 AM full-throttle height (combat power) | 5800 m | Volldruckhöhe 5800 m | S42 | medium | Supercharger coupling begins to slip in at 0.9 km |
| Propeller rotation | right (clockwise seen from behind) | Drehrichtung Luftschraube: rechts | S42 | medium | Crankshaft turns left; the reduction gear reverses it |
| Speeds, G-14/U4 with gondolas, combat power, 3501 kg | 135.0 / 152.2 / 168.3 / 171.7 / 161.7 m/s at 0 / 3 / 6 / 6.6 / 9 km | 486 / 548 / 606 / 618 (VH 6.6 km) / 582 km/h | S43 | medium | Calculated. 2 × MG 151 gondolas and MK 108 fitted. Used as a validation case with gondolas modelled as stores |
| Speeds, G-14/U4 with gondolas, MW 50, 3501 kg | 154.7 / 174.4 / 181.1 / 179.7 / 168.1 m/s at 0 / 3 / 5.0 / 6 / 9 km | 557 / 628 / 652 (VH 5.0 km) / 647 / 605 km/h | S43 | medium | Calculated, as above |
| G-14/U4 dimensions | span 9.92 m, length 9.02 m, height 3.60 m, wing area 16.10 m² | as printed | S43 | medium | Agrees with S27 span 9.925 m |
| Top speed, game (cross-check only) | 185.8 m/s at 5500 m | 669 km/h at 5,500 m | S45 | estimate | Game website (D13); value may be tuned for gameplay. Realistic mode, fully upgraded. Engine DB-605AM. Higher than S43's 652 km/h with gondolas |
| Rate of climb, game | 19.6 m/s | 19.6 m/s | S45 | estimate | Game website (D13); value may be tuned for gameplay. Realistic mode, fully upgraded. Height not stated |
| Structural g limit, game | about -6 / +13 g | ≈ -6/13 G | S45 | estimate | Game website (D13); value may be tuned for gameplay. Realistic mode, fully upgraded. Break-up reference (D15). Sourced design limits still to find |
| Speed limits, game | 219.4 m/s IAS; Mach 0.82; gear 100.0 m/s IAS | 790 km/h; 0.82 M; gear 360 km/h | S45 | estimate | Game website (D13); value may be tuned for gameplay. Realistic mode, fully upgraded. The sourced Luftwaffe dive limit is 750 km/h up to 3 km (S8, S9) and is used in preference |
| Take-off and emergency power with MW 50 | 1324 kW | up to 1,800 PS for take-off | S40, S28 | medium | S28 gives the same 1,800 PS for the G-14 (the standardised G-6 with MW 50). Boost pressure (ata) and the power at full-throttle height with MW 50 are not yet found |
| Fuel with MW 50 | C3 at first; B4 plus MW 50 from mid-1944 | "In mid-1944, the requirement for C3 was dropped and standard B4 fuel with MW-50 was used" | S40 | medium | |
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
| Guns, fuselage | 2 × MG 131, 300 rounds each | 2x MG 131; "with 300 rpg" | S6, S11, S27 | high | Guns from S6 and S11; rounds from Wikipedia only (medium) |
| Engine cannon | 1 × MG 151/20, 200 rounds | 1x MG 151; "with 200 rpg" | S6, S11, S27 | high | Rounds from Wikipedia only (medium). G-6/U4: MK 108 with 65 rounds instead (S27) |
| Underwing gondolas (optional) | 2 × MG 151/20, 135 rounds each | 2 x M.G. 151/20 m.m. cannon in under-wing gondolas; "with 135 rpg" | S11, S27 | medium | Speed loss about 7 mph (S10) |
| Under-fuselage store | 250 kg bomb, 4 × 50 kg bombs or 300 l drop tank | "A 250 K.G. bomb may be carried … in place of the fuel tank" | S11, S27 | high | |
| Rudder trim | none in the cockpit | "As there is no rudder trimming device, it is necessary to apply right rudder for take-off and left rudder at high speeds" | S11 | medium | AFDU, G-6/U-2. The game's Bf 109 has no rudder trim |
| Start- und Notleistung (1.42 ata), 2800 rpm | 1085 kW at sea level | 1475 PS | S6, S7 | high | Added as the G-6's emergency rating (take-off power, and the fall-back when MW 50 runs out). Power at height estimated (1420 PS at 5.7 km) |
| Boost with MW 50 (gauge only) | 166.7 kPa | about 1.70 ata | ASSUMPTION | estimate | Not found in the sources read; used only by the boost gauge |
| WGr 21 rockets (optional) | 2 × 21 cm | "2 × 21 cm Wfr. Gr. 21 rockets (G-6 with BR21)" | S27 | medium | Anti-bomber weapon. Not offered in the game (D18) |
| MW 50 in service | 1944 | "MW 50 power boost in 1944"; G-6/R2 "with MW 50" | S28 | medium | Supports S6. Power with MW 50 for the G-6 still not found (Wikipedia's 1,800 PS is in the G-14 paragraph) |
| Why 1.42 ata was restricted | piston scaling, pre-ignition and detonation | "the primary reason that the full 1.42 ata manifold pressure was not permitted" | S40 | medium | Clearance date still not found |

## de Havilland Mosquito FB Mk VI (Merlin 25)

| Quantity | SI value | Original figure | Source | Confidence | Notes |
|---|---|---|---|---|---|
| Wing span | 16.51 m | 54 ft 2 in | S26 | medium | From Wikipedia's B Mk XVI specification; the wing is common to the bomber and fighter-bomber marks |
| Wing area | 42.18 m² | 454 sq ft | S26 | medium | B Mk XVI specification, same wing |
| Engines and propellers | 2 × Merlin 23 or 25; 3-blade DH Hydromatic | "two Merlin Mk.23 or Mk.25 engines driving three-bladed de Havilland hydromatic propellers" | S26, S13 | high | A&AEE tested FB VIs with Merlin 25s |
| Fixed guns | 4 × .303 Browning, 4 × 20 mm Hispano | "four Browning .303 machine guns and four 20-mm Hispano cannons" | S26 | medium | Rounds per gun not yet found |
| Offensive load | up to 907 kg of bombs, or 8 × RP-3 | "up to 2000 lb of bombs, or eight RP-3 unguided rockets" | S26 | medium | |
| Bomb size by series | Series i: 250 lb bombs only; Series ii: 500 lb bombs | "Series i aircraft could only carry 250 lb bombs, while Series ii could carry the 500 lb bombs" | S26 | medium | Supports 2 × 500 lb internal on the Series 2 (cropped-tail bombs) |
| Fuel, inner wing tanks | 2 × 650 l | 2 × 143 imp gal | S26 | medium | |
| Fuel, centre fuselage tanks (FB VI) | 2 × 114 l | 2 × 25 imp gal | S26 | medium | Outer wing tanks not stated |
| Drop tanks | 227 l or 455 l under each wing | 50 or 100 imp gal | S26 | medium | |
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
| Length (FB VI, over guns) | 12.55 m | 41 ft 2 in | S26 | medium | |
| Maximum take-off weight (FB VI) | 10115 kg | 22,300 lb | S26 | medium | Empty weight from the B Mk XVI: 14,300 lb |
| Stall, flaps and wheels up / down | 53.6 / 44.7 m/s | 120 mph; 100 mph (Pilot's Notes) | S26 | medium | Weight not stated; 20,000 lb assumed for the check |
| Merlin 25 power, +18 lb, 3,000 rpm | 1148 kW (M.S., sea level) to 1193 kW at the M.S. full-throttle height; F.S. 1081-1104 kW | 1,540-1,600 bhp M.S.; 1,450-1,480 bhp F.S. (chart with 400 mph ram) | S53 | high | Propeller reduction 0.42:1 |
| Merlin 25 power, +25 lb, 3,000 rpm | 1454 kW at sea level (M.S.); F.S. 1298-1342 kW | 1,950 bhp; 1,740-1,800 bhp to 8,000 ft (chart) | S53 | high | 150 grade fuel |

## Lockheed P-38J Lightning

| Quantity | SI value | Original figure | Source | Confidence | Notes |
|---|---|---|---|---|---|
| Propeller rotation | Left anticlockwise, right clockwise (pilot's view) | "propeller on the right engine rotates clockwise while the one on the left rotates counter-clockwise" | S15, S16 | high | Both sources agree |
| Wing span | 15.8 m | NASM: 1580 cm (51 ft 10 in); manual: 52 ft | S15, S16, S25 | high | NASM figure is from the artefact record |
| Length | 11.53 m | 37 ft 10 in | S25 | medium | P-38L specification |
| Height | 3.91 m | 12 ft 10 in | S25 | medium | P-38L specification |
| Empty / gross / max take-off weight | 5806 / 7938 / 9798 kg | 12,800 / 17,500 / 21,600 lb | S25 | medium | P-38L specification |
| War emergency power, each engine | 1193 kW | 1,600 hp at 60 inHg and 3,000 rpm | S25, S16 | high | S25 is for the L (V-1710-111/113). NASM gives 1,600 hp for the J. The J's engines are V-1710-89/91; their exact ratings are not yet found |
| Military power, each engine | 1063 kW at 7620 m | 1,425 hp at 54 inHg, 3,000 rpm and 25,000 ft | S25 | medium | P-38L |
| Max speed, military power | 185.1 m/s at 7620 m | 414 mph at 25,000 ft | S25 | medium | P-38L |
| Service ceiling | 13411 m | 44,000 ft | S25 | medium | P-38L |
| Rate of climb | 24.1 m/s | 4,750 ft/min | S25 | medium | P-38L, condition not stated |
| Zero-lift drag coefficient | 0.0268 | 0.0268; drag area 8.78 sq ft | S25 | medium | Useful for drag calibration |
| J-25 dive-recovery flaps | electrically actuated, outboard of the engines | "The final 210 J models, designated P-38J-25-LO … electrically actuated dive recovery flaps" | S25, S16 | high | |
| Dive flap kits for the European theatre | 200 kits lost, March 1944 | "200 dive flap kits intended for the ETO P-38Js were destroyed" | S25 | medium | See Historical problems |
| Wing area | 30.43 m² | 327.5 sq ft | S15 | medium | |
| Aspect ratio | 8.26 | 8.26:1 | S15 | medium | |
| Gross weight, combat | 7257 kg | 16,000 lbs | S15 | medium | 1945 manual, late (L-era) aircraft |
| Max speed | over 187.8 m/s | "over 420 mph" | S15 | medium | No altitude given. NASM quotes 420+ mph at 25-30,000 ft for the P-38L |
| Operational ceiling | 9144 m | 30,000 feet | S15 | medium | |
| Stall, power off, flaps and gear up, 19,000 lb | 46.9 m/s IAS | 105 mph | S15 | medium | OCR lost the lighter-weight values |
| Stall, power off, flaps and gear down | 30.8 / 33.1 / 34.9 m/s IAS | 69 / 74 / 78 mph at 15,000 / 17,000 / 19,000 lb | S15 | medium | Implies impossible lift (indicator error near the stall); the model's 121 mph clean and 94 mph flaps down at 19,000 lb are accepted (D39) |
| Red-line IAS, up to 10,000 ft | 187.8 m/s | 420 mph | S15 | medium | Decreasing with height |
| Red-line IAS at 30,000 ft | 129.6 m/s | 290 mph | S15 | medium | |
| Power-boosted ailerons | from P-38J-25 | "installed in all Lightnings beginning with version J-25" | S16, S25 | high | Museum record; Wikipedia agrees (hydraulically boosted) |
| Dive-recovery flaps | fitted 1944 | "Lockheed installed dive recovery flaps under each wing in 1944" | S16 | high | Block not stated by NASM |
| Guns | 4 × .50 cal, 500 rounds each; 1 × 20 mm Hispano M2, 150 rounds | manual: "Three hundred to 500 rounds … 150 rounds for the cannon"; Wikipedia: 500 rpg and 150 rounds | S15, S25 | high | Manual allows 300-500 per machine gun |
| Rocket fit in the game (D17) | 4 × M10 triple-tube launchers with M8 4.5 in rockets (12 rockets) | "4× M10 three-tube 4.5 in (112 mm) M8 rocket launchers" | S25 | medium | Listed for the P-38L. Fitted to the game's P-38J-25 by the product owner's decision: a recorded deviation (D17) |
| Flight test, 16,597 lb, 60 in Hg, 3,000 rpm | 188.4 m/s at 7864 m; 154.2 m/s at sea level; 20.3 m/s climb at sea level; 389 s to 7132 m | 421.5 mph at 25,800 ft; 345 mph at sea level; 4,000 ft/min at sea level; 6.49 min to 23,400 ft (critical height in the climb) | S49 | high | Period Wright Field test. Service ceiling 40,000 ft (rating not stated) |
| Flight test, P-38J-15, 60 in Hg | 184.6 m/s at 7315 m; 179.9 m/s at 6035 m; 18.1 m/s climb at sea level | 413 mph at 24,000 ft; 402.5 mph at 19,800 ft; 3,570 ft/min at sea level | S51 | high | Weight not stated in the summary. 70 in Hg with 44-1 fuel: 419 mph at 19,800 ft, 4,040 ft/min |
| Engine power at 60 in Hg | 1133 kW at 3048 m; 1119 kW at 6188 m | 1,520 bhp at 10,000 ft; 1,500 bhp at 20,300 ft | S50 | high | That aircraft lost about 7,500 ft of critical height to induction leaks; S49's 23,400 ft is used for the height |
| Minimum single-engine speed | 58.1 m/s IAS | 130 mph, landing gear up | S15 | medium | Technique: "reduce power to gain directional control", then "as much power as you can hold" |
| Rate of climb, military, 10,000 ft density height, 15,000 lb | 15.0 m/s | 2,960 ft/min | S52 | medium | Computed comparison; reads about 18% below the flight-tested models (D38) |
| Roll rate at 400 mph | 39 °/s without aileron boost (tested); 120 °/s with boost (estimated) | as printed, 80 lb wheel force | S52 | medium | The J-25 has boosted ailerons (S16). Not yet modelled: Phase 6 handling check |
| Stores (1945 manual) | 2 bombs up to 907 kg each; 10 rockets | "2 bombs up to 2000 lbs each"; "Installations to carry 10 rockets" | S15, S25 | medium | 1945 (P-38L). Wikipedia's P-38L list adds 4 × M10 triple-tube M8 launchers or 10 HVARs. Not evidence for rockets on a J in mid-1944 |

## Republic P-47D Thunderbolt

| Quantity | SI value | Original figure | Source | Confidence | Notes |
|---|---|---|---|---|---|
| Wing area | 27.87 m² | Total wing area, sq ft 300 | S17, S23 | high | NACA D-30 and Wikipedia D-40 agree |
| Wing span | 12.43 m | 40 ft 9 5/16 in | S23 | medium | D-40 specification (close variant). War Thunder D-30: 12.4 m (S41, cross-check) |
| Length | 11.02 m | 36 ft 1 3/4 in | S23 | medium | D-40. War Thunder D-30: 10.6 m (S41, cross-check), 4% shorter |
| Height | 4.47 m | 14 ft 8 1/16 in | S23 | medium | D-40 |
| Empty / gross / max take-off weight | 4536 / 6001 / 7938 kg | 10,000 / 13,230 / 17,500 lb | S23 | medium | D-40. The NACA D-30 test weights of 11,870-13,200 lb are consistent |
| Take-off and military power | 1491 kW | 2,000 hp at 2,700 rpm (take-off); military 2,000 hp at 2,700 rpm at 1,500 ft, or 2,500 rpm at 25,000 ft with turbocharger | S23 | medium | R-2800-59 |
| War emergency power, water injection | 1715 kW | 2,300 hp with water injection | S23 | medium | Manifold pressure 70 inHg (from the speed note) |
| Propeller diameter | 3.96 m | 13 ft 0 in, Curtiss Electric C542S | S23 | medium | |
| Max speed, water injection | 198.5 m/s at 7071 m | 444 mph at 23,200 ft, 70 inHg | S23 | medium | D-40. War Thunder D-30: 714 km/h at 7,071 m (S41), the same figure at the same height, so the game appears to use this published value |
| Max speed, without water injection | 192.2 m/s at 7742 m | 430 mph at 25,400 ft, 65 inHg | S23 | medium | D-40 |
| Service ceiling | 12802 m | 42,000 ft | S23 | medium | D-40. War Thunder "max altitude" 12,500 m (S41, cross-check) |
| Guns | 8 × .50 AN/M2, four in each wing | "eight .50-caliber … Browning AN/M2 machine guns, four in each wing" | S23, S41 | medium | 350 rounds per box is the XP-47B design figure |
| Ammunition (D-30) | 3,400 rounds in total, 425 per gun | 3,400 rounds | S41 | estimate | Game website (D13); value may be tuned for gameplay. Realistic mode, fully upgraded ("reference"). 425 per gun is total ÷ 8 |
| Rate of climb (D-30) | 15.6 m/s | 15.6 m/s | S41 | estimate | Game website (D13); value may be tuned for gameplay. Realistic mode, fully upgraded ("reference"). Height and weight not stated (probably sea level) |
| Turn time (D-30) | 23 s | 23 s | S41 | estimate | Game website (D13); value may be tuned for gameplay. Realistic mode, fully upgraded ("reference"). A full 360° turn, conditions not stated. Useful only as a rough handling check |
| Take-off run (D-30) | 700 m | 700 m | S41 | estimate | Game website (D13); value may be tuned for gameplay. Realistic mode, fully upgraded ("reference"). Weight and runway not stated |
| Base weight (D-30) | 5300 kg | 5.3 t | S41 | estimate | Game website (D13); value may be tuned for gameplay. Realistic mode, fully upgraded ("reference"). The game's definition of base weight is not stated: above Wikipedia's empty 4536 kg, below gross 6001 kg |
| Fuel in main tanks (D-30) | 1030 kg (about 1430 l at 0.72 kg/l) | 1.03 t (1h 6m) | S41 | estimate | Game website (D13); value may be tuned for gameplay. Realistic mode, fully upgraded ("reference"). Litres converted by me, assuming avgas at 0.72 kg/l |
| Max IAS limit (D-30) | 245.8 m/s IAS | 885 km/h | S41 | estimate | Game website (D13); value may be tuned for gameplay. Realistic mode, fully upgraded ("reference"). Game structural speed limit, not a period placard. Period dive limits still to find |
| Mach number limit (D-30) | 0.9 | 0.9 M | S41 | estimate | Game website (D13); value may be tuned for gameplay. Realistic mode, fully upgraded ("reference"). Game structural limit, not the onset of compressibility effects |
| G limit, airframe structural (D-30) | about -5 / +12 g | ≈ -5/12 G | S41 | estimate | Game website (D13); value may be tuned for gameplay. Realistic mode, fully upgraded ("reference"). Used as the airframe structural (break-up) reference by the product owner's decision (D15). The pilot's own limits are separate: +4.7 g blackout, +5.4 g G-LOC, -3 g redout (D15, D44) |
| Flap speed limits (D-30) | landing 88.9 m/s, take-off 130.3 m/s IAS | 320 / 469 km/h (combat setting 498 km/h) | S41 | estimate | Game website (D13); value may be tuned for gameplay. Realistic mode, fully upgraded ("reference"). The game's "combat flap" setting has no real equivalent on the P-47 |
| Gear speed limit (D-30) | 125.0 m/s IAS | 450 km/h | S41 | estimate | Game website (D13); value may be tuned for gameplay. Realistic mode, fully upgraded ("reference") |
| External stores, maximum (D-30) | 1970 kg total; 935 kg per wing; 680 kg maximum left-right difference | 1,970 kg; 935 kg; 680 kg | S41 | estimate | Game website (D13); value may be tuned for gameplay. Realistic mode, fully upgraded ("reference") |
| Store types offered (D-30) | HVAR 62.8 kg; AN-M57 250 lb bomb 117.9 kg; AN-M64A1 500 lb 242.6 kg; AN-M65A1 1000 lb 500.8 kg | as listed | S41 | estimate | Game website (D13); value may be tuned for gameplay. Realistic mode, fully upgraded ("reference"). No M8 rockets in the game's list. HVARs reached only the last P-47Ds in 1944 (S23), probably after this game's period (see Historical problems) |
| Gun belts offered (D-30) | Default API-T/AP/AP/I; also ground-target, universal, tracer and stealth belts | as listed | S41 | estimate | Game website (D13); value may be tuned for gameplay. Realistic mode, fully upgraded ("reference"). Belt choices are a game feature; real unit belting practice still to find |
| Bubble canopy block | D-25 | "590 bubbletop P-47D-25s, designated Thunderbolt Mark IIs" | S23 | medium | |
| Stores | 500 lb and 1,000 lb bombs; M8 4.5 in rockets in M10 triple tubes; HVAR from the last D models in 1944 | "midproduction versions of the P-47D could carry 1000 lb bombs and M8 … rockets" | S23 | medium | Date the M8 reached P-47s in France not stated |
| Engine | Pratt & Whitney R-2800-59 | R-2800-59 | S17 | medium | D-30 |
| Propeller | Curtiss, 4 blades | Propeller (four blades) Curtiss | S17, S23 | high | |
| Dive-recovery flaps | fitted (D-30) | "incorporates an R-2800-59 engine, a dorsal fin, dive-recovery flaps, round-nose ailerons, and a bubble canopy" | S17 | medium | |
| Test gross weight range | 5384-5987 kg | 11,870 to 13,200 pounds | S17 | medium | Test aircraft, not a standard loading |

## Messerschmitt Me 262 A-1a

| Quantity | SI value | Original figure | Source | Confidence | Notes |
|---|---|---|---|---|---|
| Wing span | 12.5 m | 41 ft (handbook); 12.5 m (NASM) | S47, S19, S30 | high | Wikipedia: 12.6 m |
| Length | 10.59 m | overall length 34 ft 9 in | S47, S30 | high | The handbook agrees with Wikipedia's 10.6 m. NASM's 12.1 m (S19) is not used |
| Height (fin above ground) | 3.45 m | 11 ft 4 in | S47, S30 | high | Wikipedia 3.5 m. NASM 3.8 m (S19) |
| Wing area | 21.0 m² | 226 sq ft | S18, S30 | high | Wikipedia: 21.7 m² |
| Aspect ratio | 7.5 | 7.5 | S18 | medium | |
| Normal take-off gross weight | 6474 kg | 14,272 lb: 10,154 lb basic plus 4,118 lb fuel, pilot and ballast | S47, S30 | high | Wikipedia gross 6,473 kg. RAE flew 14,730 lb without ammunition (S18). NASM's 6,010 kg (S19) is not used |
| Basic (empty) weight | 4606 kg | 10,154 lb | S47 | medium | Wikipedia's empty 3,795 kg is lower; RAE "tanks empty" 11,120 lb includes more equipment |
| Weight with tanks empty | 5044 kg | 11,120 lbs | S18 | medium | NASM empty weight 4,419 kg (S19) |
| Engines | 2 × Junkers Jumo 004 B | Jumo 004B axial flow | S18, S19 | high | |
| Static thrust, each | 8.8 kN | RAE: 2000 lb nominal; Wikipedia: 1,980 lbf (Jumo 004B-1) | S18, S30, S33 | high | Jumo article: B-0 1,848 lbf at 8,700 rpm; B-1 1,984 lbf |
| Engine life | 10-25 hours | "life of only 10–25 hours, perhaps twice this in the hands of a careful pilot" | S33 | medium | |
| Throttle response | sluggish; moving the throttle too quickly overheats the turbine | "sluggish throttle response … too much fuel could be injected … by moving the throttle too quickly" | S33, S19 | high | Basis for the slow-throttle and flame-out model |
| Internal fuel | 2479 l | front main 240 gal, rear main 204 gal, front auxiliary 53 gal (200 l), rear auxiliary 158 gal (600 l); total 655 gal | S47 | medium | US gallons (the handbook pairs 53 gal with 200 l). Wikipedia gives 2,000 l (S30) |
| Endurance | 45-90 min | 45-50 min below 10,000-12,000 ft; 60-90 min above 12,000 ft | S47, S30 | high | |
| Weights (Wikipedia) | empty 3795 kg, gross 6473 kg, max 7130 kg | as printed | S30 | medium | RAE all-up weight 6681 kg without ammunition (S18) |
| Service ceiling | 11450 m | 11,450 m | S30 | medium | |
| Max engine speed | 8700 rpm | 8700 R.P.M. maximum | S18, S47 | high | Nozzle bullet moves above 8000 rpm or 300 mph ASI (S18) |
| Engine ratings | take-off 8700 ± 200 rpm, 5 min; military 8700 ± 200 rpm, 10 min; maximum continuous 8400 rpm (90%) | as printed | S47 | medium | Time limits for the game's engine timers |
| Exhaust temperature limit | 650 °C | 650 Degree Celsius | S47 | medium | |
| Throttle handling (handbook) | open very slowly to 7000 rpm; below 6000 rpm advance slowly to 7000 before opening wide; move throttles slowly in flight | "By opening throttles too fast up to 7000 rpm there is danger of causing cavitations in one of the compressor stages" | S47 | medium | Basis for the Phase 3 compressor-stall model |
| Flame-out causes | throttle pulled back beyond idle; fuel stoppage; insufficient injection pressure at high altitude | as printed | S47 | medium | Throttle stops prevent accidental full closing |
| Air restart limit | below 4 km, at 300 km/h | "Do not start above 4 km (13000 ft) because of fire hazard"; reduce airspeed to 300 km/h | S47 | medium | |
| Taxiing | 4000-6000 rpm; rudder ineffective, steer with brakes | as printed | S47 | medium | Phase 2 ground handling |
| Thrust lapse with height | proportional to air pressure / (air temperature)^n, n = 2 at top speed, 1.4 in the climb at 290 mph | "proportional to air pressure/(air temperature)^n" | S18 | medium | Corrected 29 Dec 2026 (Phase 3): an earlier entry wrote (p/T)^n |
| Profile drag coefficient | 0.0246 | 66 lb at 100 ft/s on 226 sq ft (Table II analysis 66.3 lb) | S18 | medium | Used directly as the model's zero-lift drag (not fitted) |
| Slats | deploy automatically below 300 km/h | as printed | S30 | medium | S47: 450 km/h in a climb or turn, 300 km/h in a glide |
| Usable Mach number | 0.82; severe control problems near 0.86 | as printed | S30 | medium | Basis for the critical Mach estimate 0.80 |
| Undercarriage | retractable tricycle | as printed | S30 | medium | Nosewheel castors: steer with the brakes (S47) |
| Profile drag at 100 ft/s | 295 N | 66 lb (66.3 estimated) | S18 | medium | Useful for drag calibration |
| Max level speed, sea level | about 218 m/s | about 488 mph (read from Fig. 1) | S18 | medium | Read from a graph, ±5 mph |
| Max level speed, best height | about 237 m/s at about 6700-7300 m | about 530 mph at 22,000-24,000 ft (Fig. 1) | S18 | medium | NASM: 870 km/h (540 mph), height not stated |
| Max level speed (handbook) | 230.6 m/s | 830 km/h (515 mph) | S47 | medium | Height not stated. 3% below RAE's 853 km/h |
| Cruising speed | 208.3 m/s | 750 km/h (465 mph) | S47 | medium | |
| Maximum allowable airspeed | 263.9 m/s IAS | 950 km/h (590 mph) | S47 | medium | Reached in a 20-30° dive |
| Compressibility | at 950-1000 km/h controls lose effect; some aircraft drop a wing and dive, others dive gradually | as printed | S47 | medium | Basis for the Phase 3 critical Mach number |
| Stall, full fuel, wheels and flaps down | 56.1 m/s | 202 km/h (125 mph) | S47 | medium | Stall range 180-202 km/h. Phase 3 validation target |
| Take-off speed, full load | 50.0-56.1 m/s | 180-202 km/h | S47 | medium | |
| Landing approach | 69.4 m/s | 250 km/h (155 mph) | S47 | medium | |
| Minimum single-engine speed | 72.2 m/s | 260 km/h (160 mph) | S47 | medium | Turn only towards the good engine below this |
| Speed on one engine | 125-139 m/s | 450-500 km/h; best above 3 km | S47 | medium | Phase 3 engine-out check |
| Best climbing speeds (true) | 125 / 139 / 153 / 167-181 m/s | 450 km/h to 4 km; 500 km/h 4-6 km; 550 km/h 6-8 km; 600-650 km/h 8-10 km | S47 | medium | The German airspeed indicator reads true airspeed above 400 km/h |
| Gear-down speed limit | 111.1 m/s | do not lower above 400 km/h (248 mph) | S47 | medium | The nose rises sharply as the gear starts down |
| Undercarriage drag | nose wheel down: 181-194 m/s; all gear down: 125-139 m/s | "405 to 435 mph … nose wheel is still down"; "280 to 310 mph … entire landing gear is still down" | S47 | medium | Speeds reached with the gear stuck down: usable to fit the gear drag |
| Flaps | Handley-Page type, 0-50°; 20° for take-off | as printed | S47 | medium | |
| Leading-edge slots | open automatically at 450 km/h in a climb or turn, 300 km/h in a glide | as printed | S47 | medium | Phase 3 |
| Trim | whole tailplane moved by an electric motor; normal setting 0 to +1°, +2 to +3° with the auxiliary tank full; rudder tab adjustable in flight; aileron tabs ground-adjustable | as printed | S47 | medium | A small movement has a large effect, so it is not to be used entering or pulling out of a dive |
| Centre of gravity limits | 18.5% to 30% of the mean chord; mean chord 76.06 in (1.932 m) | as printed | S47 | medium | Past 30% the aircraft becomes unstable in pitch and stalls in a turn |
| Take-off distance (concrete) | 1143-1326 m with 475 gal; 1326-1509 m with 528 gal | 3,750-4,350 ft; 4,350-4,950 ft | S47 | medium | Grass: 4,350-5,250 ft and 4,950-5,850 ft |
| Rate of climb, sea level | about 16.8 m/s | about 3,300 ft/min (Fig. 1) | S18 | medium | About 2,000 ft/min at 15,000 ft |
| Guns | 4 × 30 mm MK 108 | "four 30-mm cannons" | S19, S30 | high | |
| Ammunition, total | 360 rounds | 360 rounds | S48 | estimate | Game website (D13); value may be tuned for gameplay. The handbook's armament section reads "not applicable" because the captured aircraft were unarmed (S47) |
| Ammunition per gun | 100 rounds in each of the two upper (inner) guns, 80 in each of the two lower (outer) guns | 100 / 80 | ASSUMPTION | estimate | From a summary the product owner found (29 Dec 2026) whose sources are a forum, Facebook, YouTube and a fighter database, all excluded. Not in Wikipedia revision 1393581675. Used because it adds up to S48's 360 total. Replace when a period source is found |
| Rate of fire, all four guns | about 44 rounds/s | "at about 650 rounds/min this gave around 44 rounds per second from all four guns" | S30, S36 | high | S48 game value 600 rounds/min per gun |
| Variants (not modelled) | A-1a/U1: 2 × MG 151/20, 2 × MK 103, 2 × MK 108 (single prototype); A-1a/U5: 6 × MK 108 | as printed | S30 | medium | Recorded for completeness; the game models the standard A-1a |
| Top speed, game (cross-check only) | 240.3 m/s at 6000 m | 865 km/h at 6,000 m | S48 | estimate | Game website (D13); value may be tuned for gameplay. Between the handbook's 830 km/h (S47) and Wikipedia's 900 km/h (S30); close to RAE's 853 km/h (S18) |
| Max speed (Wikipedia) | 250 m/s | 900 km/h | S30 | medium | Height not stated. RAE measured about 530 mph (853 km/h) (S18) |
| KG 51 in France, 1944 | in France from 20 Jul 1944; Creil by 15 Aug; Juvincourt about 27 Aug; back in Germany 30 Aug | "sent to France as Einsatzkommando 51 on 20 July. It retreated to Creil by 15 August and twelve days later to Juvincourt" | S31 | medium | Fighter-bomber detachment. Supports the accepted deviation D9 |
| Throttle handling | Slow, careful throttle movement needed to avoid compressor stall | "as long as the pilot used care in moving the throttles to avoid an engine compressor stall" | S19, S47 | high | The handbook gives the same warning |
| Restrictions on the captured aircraft | no spins, no aerobatics, no high-speed dives; stalls good, with no tendency to spin | as printed | S47 | medium | US test restrictions for captured aircraft, not German service limits. The game models the physics and does not forbid these |

## Hawker Typhoon Mk Ib

| Quantity | SI value | Original figure | Source | Confidence | Notes |
|---|---|---|---|---|---|
| Wing span | 12.67 m | 41 ft 7 in | S24 | medium | |
| Length | 9.74 m | 31 ft 11.5 in | S24 | medium | Late aircraft with 4-blade propeller; early ones 1.5 in shorter |
| Height | 4.67 m | 15 ft 4 in | S24 | medium | Late production; early 14 ft 10 in |
| Wing area | 25.92 m² | 279 sq ft | S24 | medium | |
| Empty weight | 4010 kg | 8,840 lb | S24 | medium | |
| Gross weight | 5171 kg | 11,400 lb | S24 | medium | |
| Max take-off weight | 6010 kg | 13,250 lb with two 1,000 lb bombs | S24 | medium | |
| Engine | Napier Sabre IIA (IIB or IIC also used) | Sabre IIA, IIB or IIC | S24 | medium | H-24 sleeve-valve, liquid-cooled |
| Engine power | 1626 kW | 2,180 hp | S24 | medium | Sabre article: IIA 2,235 hp (1667 kW), maximum boost +9 lb (S32). 2.5% apart |
| Sabre IIA maximum boost | +62 kPa | +9 lb | S32 | medium | |
| Propeller | de Havilland or Rotol, 3 or 4 blades | as printed | S24 | medium | Diameter not given |
| Max speed | 188.6 m/s at 3810 m | 422 mph at 12,500 ft, Sabre IIA and 4-blade propeller | S24 | medium | |
| Speed loss from rocket rails / rails and rockets | 6.7 m/s / 17.0 m/s | about 15 mph / 38 mph | S24 | medium | The rails could not be jettisoned |
| Stall speed | 39.3 m/s | 88 mph | S24 | medium | Weight and configuration not stated |
| Service ceiling | 9693 m | 31,800 ft | S24 | medium | |
| Rate of climb | 13.9 m/s at 4359 m | 2,740 ft/min, F.S. supercharger, 3,700 rpm, 14,300 ft | S24 | medium | |
| Drop tanks | 2 × 205 l | two 45 imp gal | S24 | medium | |
| Main-wheel track | 4.13 m | 13 ft 6 3/4 in ("a wide track") | S24 | medium | |
| Guns | 4 × 20 mm Hispano Mk II, 140 rounds each | "four belt-fed 20 mm Hispano Mk II cannon, with 140 rounds per gun" | S24 | medium | Stated for prototype P5216, "the prototype of the Typhoon IB series" |
| Bombs | 2 × 500 lb or 2 × 1,000 lb | as printed | S24 | medium | |
| Rockets | 8 × RP-3 | as printed | S24 | medium | |
| Top speed, game (cross-check only) | 178.9 m/s at 6339 m | 644 km/h at 6,339 m (Sabre IIA) | S44 | estimate | Game website (D13); value may be tuned for gameplay. Realistic mode, fully upgraded. Disagrees with Wikipedia's 422 mph at 12,500 ft (S24), which is used |
| Rate of climb, game | 17.3 m/s | 17.3 m/s | S44 | estimate | Game website (D13); value may be tuned for gameplay. Realistic mode, fully upgraded. Height not stated |
| Structural g limit, game | about -6 / +11 g | ≈ -6/11 G | S44 | estimate | Game website (D13); value may be tuned for gameplay. Realistic mode, fully upgraded. Break-up reference (D15) |
| Speed limits, game | 234.7 m/s IAS; Mach 0.81; gear 88.9 m/s IAS; landing flaps 88.9 m/s IAS | 845 km/h; 0.81 M; gear 320 km/h; flaps 320 km/h | S44 | estimate | Game website (D13); value may be tuned for gameplay. Realistic mode, fully upgraded |
| Fuel in main tanks, game | 510 kg (about 710 l at 0.72 kg/l) | 0.51 t | S44 | estimate | Game website (D13); value may be tuned for gameplay. Realistic mode, fully upgraded. Litres converted by me |
| Ammunition, game | 576 rounds in total, 144 per gun; 600 rounds/min | 576 rounds; 600 shots/min | S44 | estimate | Game website (D13); value may be tuned for gameplay. Realistic mode, fully upgraded. Wikipedia gives 140 per gun for the prototype (S24) |
| Tail strengthening (Mod 286) | external fishplates on the rear fuselage joint | "Mod 286 … was only a partial remedy, and there were still failures right up to the end" | S24 | medium | Possible structural-failure risk to model |

## Weapons

| Quantity | SI value | Original figure | Source | Confidence | Notes |
|---|---|---|---|---|---|
| .50 M2 aircraft gun, rate of fire | 11.7-14.2 rounds/s | 700 to 850 rounds per minute | S20, S39 | high | Wikipedia: AN/M2 750-850 rpm, about 800 in use. War Thunder uses 750 (S41, cross-check) |
| 20 mm Hispano (HS.404 family), rate and velocity | 10-14 rounds/s; 840-880 m/s | 600-850 rounds per minute; 840-880 m/s depending on barrel | S34 | medium | British Mk V lighter with a higher rate. Exact Mk II figures still to pin down |
| MG 131, rate / velocity / mass | 15 rounds/s; 750 m/s; 16.6 kg | 900 round/min; 750 m/s; 16.6 kg | S35, S21 | high | Velocity agrees with the Rechlin table |
| MK 108, rate / velocity / mass | 10.8 rounds/s; 500 m/s; 58 kg | 650 rounds/min; 500 m/s; 58 kg | S36, S21 | high | Velocity agrees with the Rechlin table |
| MK 108 mine shell explosive | 0.085 kg in a 0.330 kg shell | "its 85g RDX-load (in a 330g shell)" | S36, S21 | high | Shell mass agrees with S21. Wikipedia: about four hits to down a heavy bomber, one for a fighter |
| RP-3, motor mass and speed with 60 lb head | 17.2-17.9 kg motor; 230 m/s | 35 lb (Mk 1 motor 17.9 kg, Mk 2-4 17.2 kg); 230 m/s with 60 lb warhead | S37 | medium | 380 m/s with the 25 lb head |
| M8 4.5 in rocket | 17.2 kg total; 1.95 kg filling; 268 m/s; 114 mm | 38 lb; 4.3 lb; 880 ft/s; 114 mm | S38 | medium | |
| US GP bombs, total mass | AN-M57 250 lb 117.9 kg; AN-M64A1 500 lb 242.6 kg; AN-M65A1 1000 lb 500.8 kg | as listed | S41 | estimate | Game website (D13); value may be tuned for gameplay. Realistic mode, fully upgraded ("reference"). Filling masses not given |
| HVAR 5 in rocket, mass | 62.8 kg | 62.8 kg | S41 | estimate | Game website (D13); value may be tuned for gameplay. Realistic mode, fully upgraded ("reference") |
| .50 M2 aircraft gun, mass (fixed) | 27.9 kg | 61.4 pounds | S20 | medium | |
| MG 151/20 mine shell (M-Gesch.), mass and muzzle velocity | 0.092 kg, 775-790 m/s | 92 g; 775 m/s, revised to 790 m/s (May 1943) | S21 | medium | 95 g / 770 m/s in the 1945 revision |
| MK 108 mine shell, mass and muzzle velocity | 0.330 kg, 500 m/s | 330 g; 500 m/s (Ausf. A) | S21 | medium | 20 Jul 1944 revision: 370 g, 485 m/s (its own note says 475 m/s) |
| 13 mm (MG 131) HE tracer, mass and muzzle velocity | 0.034 kg, 750 m/s | 34 g; 750 m/s | S21 | medium | Noisy OCR. AP tracer: 38.5 g, 710 m/s |
| SC 250 bomb, total / filling | 249 kg / 130 kg | 548 lb / 287 lb | S22 | medium | |
| SC 500 bomb, total / filling | 500 kg / 220 kg | 500 kg / 220 kg | S22 | medium | |
| Browning .50 M2: muzzle velocity, bullet | 884 m/s; 45.8 g | AP M2 2,900 ft/s (78 ft from muzzle); M33 ball 706.7 grain | S20, S39 | medium | TM 9-225's ballistic table is poorly legible; M33 is the post-war ball, used as the nearest weight |
| Browning .50 M2: AP penetration | 22.2 mm at 91 m; 19 mm at 500 m | 0.875 in hardened plate at 100 yd; 0.75 in at 547 yd | S39, S75 | medium | A requirement for the AP round. S75: 1 in of rolled armour at 220 yd |
| Hispano 20 mm: projectile, HE filling | HE/HEI 130 g, AP-T 168 g; 6-11 g filling | 130 g; 168 g; 6 to 11 g | S34 | medium | HS.404 family, not Mk II specifically. Penetration not found |
| Browning .303 Mk II: rate; Mk VII ball | 19.2 rounds/s; 11.28 g at 744 m/s | 1,150 rounds per minute; 174 gr, 2,440 ft/s | S68, S67 | medium | |
| MG 151/20: rate; AP penetration | 10-12.5 rounds/s; 10-12 mm at 300 m, 60° | 600-750 rpm; "10-12 mm of armor at 300 m (at 60 degrees)" | S66 | medium | |
| MG 151/20 M-Geschoss firing table (Rechlin) | v 574 / 415 / 309 / 234 m/s and t 0.300 / 0.712 / 1.276 / 2.834 s at 200 / 400 / 600 / 1,000 m; drop 28.44 m at 1,000 m | as printed | S21 | medium | 92 g, 775 m/s. Noisy OCR. Used to fit the drag (D55) |
| MG 151/20 Sprenggranate L'spur firing table | 117 g at 720 m/s; t 2.215 s and drop 18.68 m at 1,000 m | as printed | S21 | medium | Noisy OCR |
| MG 131 firing tables | HE-T 34 g at 750 m/s: t 2.56 s at 1,000 m; AP-T 38.5 g at 710 m/s: t 2.791 s, drop 27.74 m at 1,000 m | as printed | S21 | medium | Noisy OCR |
| MG 131 AP penetration | 10 / 14 / 17 mm at 60° / 75° / 90° impact, 100 m | "10-14-17 mm of armour at 60-75-90-degree impact, 100 m" | S35 | medium | |
| MK 108 M-Geschoss firing table | v 331 / 201 m/s and t 0.982 / 3.424 s at 400 / 1,000 m; drop 44 m at 1,000 m | as printed | S21 | medium | 330 g at 500 m/s |
| RP-3: motor burn, filling, penetration, firing | 1.6 s burn (15 °C); 60 lb SAP head 6.35 kg TNT or Amatol; 88 mm at 640 m; singly, in pairs or a salvo | 1.6 s; 14.0 lb; 3.5 in at 700 yd | S37 | medium | Which head the 88 mm applies to is not stated. Firing below 600 yd advised against |
| M8 rocket (TM 9-395) | 18.1 kg fuzed; 0.84 m long; 259 m/s maximum, reached 21 m from the launcher; 1.95 kg cast TNT; fuze M4 with 0.015 s delay | 40 lb; 33 in; 850 ft/s at 70 ft; 4.3 lb; SQ-0.015 sec. | S69 | high | "Large inherent dispersion" limits aimed fire to much shorter than the 4,600 yd maximum range. S38: about 1 in of armour |
| M10 rocket launcher | 3 plastic tubes 3.05 m long; 36 kg; jettisonable | 10 ft; 80 lb | S69 | high | M14 steel version 190 lb |
| US GP bombs (OP 1280) | AN-M57A1 119.5 kg, 57.6 kg TNT, 1.21 m × 0.274 m; AN-M64A1 247.5 kg, 119.7 kg TNT, 1.50 m × 0.360 m; AN-M65A1 482.6 kg, 251.7 kg TNT, 1.77 m × 0.478 m | 263.35 lb, 127 lb, 47.8 × 10.8 in; 545.7 lb, 264 lb, 59.16 × 14.18 in; 1,064 lb, 555 lb, 69.5 × 18.8 in | S70 | medium | Replaces the War Thunder masses (S41) in the game. Post-war manual of the wartime A1 bombs |
| US bomb nose-fuze delays | instantaneous, 0.01, 0.025 or 0.1 s | "The AN-M103A1 ... have a 0.1-second delay" | S76 | medium | Longer tail-fuze delays (4-15 s) not found |
| British M.C. bombs (TM 9-1985-1) | 500 lb: 226.3 kg, 95.3 kg Amatol, 1.47 m (short tail) × 0.328 m; 1,000 lb: 463.1 kg, 215.5 kg Amatol, 1.84 m × 0.451 m | 499 lb, 210 lb, 57.8 × 12.9 in; 1,021 lb, 475 lb, 72.6 × 17.75 in | S71 | medium | The short No. 28 tail "is used when the bombs are dropped from fighter-bomber aircraft". The 11 s tail delay for low-level attacks not found |
| SC 250 / SC 500 sizes | SC 250 1.64 m × 0.368 m; SC 500 2.03 m × 0.457 m | 64.5 × 14.5 in; 80 × 18 in | S22 | medium | |
| German bomb fuze delays | El.AZ 15: 0.05 s, 1 s or 8 s; (38): 0.05, 0.2 or 5 s | "3. 8-sec. delay"; "(a) 0.05-sec. delay (b) 0.2-sec. delay (c) 5.0-sec. delay" | S22 | medium | |
| Gun harmonisation, US fighters | 150-300 m, longer later in the war; P-47 1945: a pattern 3 m wide at 370 m, or a point at 340 m | 500, 750, 900 and 1,000 ft; 1,200 ft; 1,100 ft | S72 | medium | P-38 nose guns needed no left-right harmonisation. RAF 1944 and Luftwaffe practice not found |
| Gyro gunsights in mid-1944 | RAF Gyro Sight Mk II in production late 1943 (US K-14); EZ 42: first three delivered July 1944 | "production examples becoming available later in the same year" | S73 | medium | Fixed reflector sights used in the game (D55). Reticle sizes of the Revi 16B, GM.2 and N-3B not found |
| Mosquito FB VI ammunition | 150 rounds per 20 mm gun; 750 per .303 | 600 rounds (cannon); 3,000 rounds (machine guns) | S74 | estimate | Game website (D13). Totals ÷ 4. The Pilot's Notes (S57) give no figures. S57 para 29: the 20 mm on the forefinger trigger, the .303s on the thumb |
| Tiger I | 6.316 × 3.56 × 3.00 m; 57 t; armour front 100 mm, side 60 (hull) / 80 (superstructure, turret), turret rear 80, top and bottom 25 mm | as printed | S77 | medium | Hull rear and angles not stated |
| Panther | 6.87 × 3.27 × 2.99 m; 44.8 t; front 80 mm at 55°, side 40-50 mm, rear hull top 16 mm | as printed | S78 | medium | Rear 40 mm from a chart read only in summary |
| Panzer IV Ausf. H | 5.92 × 2.88 × 2.68 m; 25 t; front 80 mm, side 30, rear 20, roof 10 mm | as printed | S79 | medium | |
| Sd.Kfz. 251 | 5.80 × 2.10 × 1.75 m; 7.81 t; front 14.5 mm, sides 8 mm, open top | as printed | S80 | medium | |
| SNCF 140 C | locomotive 11.75 m over buffers, 19 m with tender; 73-77 t in service; 340 built; in service 1913-1975 | as printed | S81 | medium | Width, height not stated. Service in 1944 inferred from the dates |
| RP-3 and Typhoons against tanks | 60 lb SAP head "capable of knocking turrets off tanks"; 25 lb AP head ineffective against Tiger I; rocket hit rate about 4% (Normandy); Mortain: 9 of 46 tanks lost verified as Typhoon kills | as printed | S37, S24 | medium | Hits needed per kill, bomb near-miss distances, fragment radii and safe release heights not found |
| 2 cm Flak 38 / Flakvierling 38 | 450 / 1,800 rpm cyclic, 180 / 800 practical; 900 m/s; 120 g HE, 11-20 g filling; effective 2,200 m; HEF-T self-destructs after 5.5-6.5 s | as printed | S82 | medium | The Flak 38 rate conflicts within the article (infobox used) |
| 3.7 cm Flak 36/37 | 160 rpm cyclic, 120 practical; 770-840 m/s; 623-659 g; effective 4,200 m | as printed | S83 | medium | The Flak 43 reached service only in August 1944, so the Flak 36 is used. Filling and self-destruct not stated |
| 40 mm Bofors | 120-140 rpm, practical 80-100; 850-880 m/s; 0.9 kg HE; practical ceiling about 3,800 m | as printed | S84 | medium | Self-destruct not found |
| .50 M45 quad mount | 4 × 575 rpm; 890 m/s; effective 1.5 km (anti-aircraft) | as printed | S85 | medium | Crews fired the pairs in turn |
| Protection | P-47: armoured cockpit, self-sealing tanks under the cockpit, oil coolers in the cowling (S23); Typhoon: cooling system vulnerable to ground fire, about 350 kg of armour for the cockpit, engine and radiator bath (S24); P-38: self-sealing tanks and armour from the D (S25); Mosquito: radiators in the inner wing, armoured windscreen (S26) | as printed | S23, S24, S25, S26 | medium | Bf 109, Fw 190 and Me 262 protection read only in summary or not found; time an engine runs after losing coolant or oil not found (Bf 109: about 5 min with its radiators closed, summary only) |
| 21 cm spin-stabilised HE rocket (Wgr. 42 Spr., the WGr 21 round), total / filling | 109.5 kg / 10.2 kg | 241.3 lb / 22.4 lb | S22 | medium | Burn time and velocity not in that entry |

## Flight-model values: fitted and estimated (Phase 1)

Each number below is also in the aircraft data files with the same reason (src/aircraft/*.js, src/aircraft/common.js).
- **Fitted values** come from `npm run calibrate`. Each one is fitted to the single source figure named.
- **Shared estimates** apply to all four aircraft unless the aircraft file overrides them.
- Method: docs/DECISIONS.md D24-D28.

| Quantity | SI value | Original figure | Source | Confidence | Notes |
|---|---|---|---|---|---|
| Zero-lift drag coefficient, P-47D-30 | 0.01937 | fitted | S23 | estimate | Fitted to 430 mph at 25,400 ft, military power (calibration point) |
| Zero-lift drag coefficient, Typhoon Mk Ib | 0.01591 | fitted | S24 | estimate | Fitted to 422 mph at 12,500 ft (calibration point). Low for the type; it depends on the estimated Sabre power curve |
| Sabre IIA power at the F.S. full-throttle height | 1416 kW at 3350 m | fitted (1,899 hp) | S24 | estimate | Fitted to 2,740 ft/min at 14,300 ft (calibration point). The 3,350 m height is an estimate |
| Zero-lift drag coefficient, Bf 109 G-6 | 0.02579 | fitted | S6 | estimate | Fitted to 625 km/h at 6.5 km, climb-and-combat power (calibration point) |
| Bf 109 gondola-gun drag area | 0.022 m² | fitted | S10 | estimate | Fitted so two underwing guns cost 7 mph at top speed |
| Zero-lift drag coefficient, Fw 190 A-8 | 0.02326 | fitted | S3 | estimate | Fitted to 614 km/h at 5.8 km, climb-and-combat power (calibration point) |
| Span efficiency (all) | 0.67 | estimate | ASSUMPTION | estimate | Includes the profile drag that rises with lift. The wing alone is about 0.8. Chosen once for all aircraft, so the climb checks remain independent. Was 0.72 until D46 (trim solver now follows the downwash; lower static margin) |
| Power lapse above full-throttle height, gear-driven superchargers | density^1.15 | estimate | ASSUMPTION | estimate | The supercharger needs more work as the air thins. Chosen once for all three gear-driven engines; ceilings remain independent checks |
| Power lapse above critical height, P-47 turbocharger | density^1.0 | estimate | ASSUMPTION | estimate | Exhaust-driven turbocharger |
| Radiator / cowl flaps open in the climb | +0.004 drag coefficient | estimate | ASSUMPTION | estimate | The German climb data state the flap setting for the climb (S43). Used for every climb, time-to-height and ceiling check |
| Wing maximum lift, clean | 1.4 to 1.5 by type | estimate | ASSUMPTION | estimate | No sourced clean stall speed for any of the four. The P-47's 1.4 gives about 111 mph clean at 13,230 lb, accepted by the product owner (D30) |
| Touchdown margin over the stall | 1.15 | estimate | ASSUMPTION | estimate | Touchdown is normally 10-20% above the stall. Converts the German landing speeds (S2, S6) into stall targets (D29) |
| Landing-flap extra maximum lift | +0.6 | estimate | ASSUMPTION | estimate | Matches the Typhoon's 88 mph (taken as flaps down, D28) |
| Propeller profile efficiency | 0.85 | estimate | ASSUMPTION | estimate | Momentum theory plus blade and swirl losses |
| Ram recovery at the intake | 0.75 of dynamic pressure | estimate | ASSUMPTION | estimate | Moves the speed peak above the static full-throttle height, as in the sources |
| Moments of inertia | from mass and size | estimate | ASSUMPTION | estimate | Typical radii of gyration for single-engine propeller aircraft (Roskam, Airplane Design Part V). Not checked against a measured value |
| Tail sizes | tail volume coefficients 0.5 (tailplane) and 0.045 (fin) | estimate | ASSUMPTION | estimate | Typical of WWII single-engine fighters; not from drawings |
| Undercarriage geometry | centre of gravity 1.6 m above the main-wheel contact (P-47 2.0, Typhoon 1.8, Bf 109 1.5); main wheels 17° ahead; tailwheel at 43% of length behind; tail-down attitude 12°; track 3.5 m (P-47 4.7, Bf 109 2.0) | estimate | ASSUMPTION | estimate | Not found except the Typhoon's track (S24). The Bf 109's narrow and the Fw 190's wide track are described but not measured (S27, S29) |
| Undercarriage legs and tyres | static compression 0.12 m; damping 0.5 of critical; side grip 0.7, full at 6° slip angle; brakes 0.3; rolling 0.025 concrete, 0.06 grass | estimate | ASSUMPTION | estimate | Typical values; brakes set so full brakes at taxi speed do not tip the aircraft onto its nose |
| Undercarriage retraction time | 8 s | estimate | ASSUMPTION | estimate | Not found in the sources; a typical hydraulic or electric retraction |
| Touchdown sink-rate limit | 3 m/s (Fw 190 4.5 m/s, S29) | estimate | ASSUMPTION | estimate | S29 says the Fw 190's 4.5 m/s was double the usual requirement |
| Propeller efficiency at rest | 0.75, rising to the cruise 0.85 by 60 m/s | estimate | ASSUMPTION | estimate | Typical static figure of merit. Not fitted (D36) |
| Rudder trim range | ±25% of full rudder | estimate | ASSUMPTION | estimate | Pilot-adjustable rudder trim, assumed on all four except the Bf 109 (S11) |
| Manifold pressure at idle (boost gauge) | 0.6 ata | estimate | ASSUMPTION | estimate | Display only |
| Fixed aileron tab (rigging) | cancels the torque at 50% of sea-level combat power at 350 km/h IAS | estimate | ASSUMPTION | estimate | The aircraft flies straight at cruise; torque shows at full power and low speed (D27) |
| Pitch rigging (tailplane setting) | P-47 +0.93°, Typhoon +0.85°, Bf 109 +0.88°, Fw 190 +0.73°, P-38 +0.25°, Mosquito +0.72°, Me 262 +1.50° | fitted | ASSUMPTION, S47 | estimate | Fitted by `npm run calibrate` so level flight needs no elevator trim at cruise: 350 km/h indicated at 3,000 m (propeller aircraft); 8,400 rpm, S47's maximum continuous, at 3,000 m (Me 262, about 748 km/h true against S47's 750 km/h cruising speed) (D46) |
| Fuselage and nacelle pitching moment | +0.75 per radian of angle of attack (on wing area and mean chord), not growing beyond 20° | estimate | ASSUMPTION | estimate | Destabilising body moment, not otherwise modelled; brings the stick-fixed static margin to 8-13% of the chord (typical WWII fighters). The NACA P-47D-30 tests (S17) found it close to neutral with power on at 26-29% MAC (D46) |
| Elevator power | full elevator = 9° of tailplane angle | estimate | ASSUMPTION | estimate | About 20° deflection × 0.45 effectiveness; full back stick reaches just past the stall. Was 13° until the static margin was lowered (D46) |
| Flap overspeed damage | 5% margin; full damage in 2 s at 10% over (faster further over); flaps jam at 40% damage; torn flap +0.01 drag coefficient | estimate | ASSUMPTION | estimate | Product owner's choices for the margin and the jam-then-tear sequence (D47); the times and drag are estimates |
| Elevator trim range | ±43% of full elevator (±3.9° of tailplane angle) | estimate | ASSUMPTION | estimate | Shown in the cockpit as degrees of tailplane angle, + nose up (D46). Covers S47's Me 262 stabiliser settings for take-off (0° to +3°) |

### Phase 3: twins and jet (D38)

| Quantity | SI value | Original figure | Source | Confidence | Notes |
|---|---|---|---|---|---|
| Zero-lift drag coefficient, P-38J-25 | 0.03077 | fitted | S49 | estimate | Fitted to 421.5 mph at 25,800 ft, 60 in Hg (calibration point). Wikipedia gives 0.0268 for the P-38L (S25); the fit includes the slipstream over the wing |
| Zero-lift drag coefficient, Mosquito FB VI | 0.02058 | fitted | S13 | estimate | Fitted to 368 mph at 12,000 ft, F.S. gear, +18 lb, drop tanks off |
| Mosquito drop tanks, drag area | 0.0322 m² | fitted | S13 | estimate | Fitted to 363 mph with tanks against 368 without |
| Me 262 jet thrust loss with speed | F/F0 = 1 - 0.507 M + 0.507 M² | fitted | S18 | estimate | Fitted to 488 mph at sea level, with the sourced drag (0.0246) |
| Merlin 25 power at +9 lb, 2,850 rpm | 0.72 × the +18 lb power where boost is held; 0.95 × the full-throttle lines | estimate | ASSUMPTION | estimate | Not on the chart (S53); the climb checks use this rating |
| Engine positions | P-38 hubs ±2.4 m, 2.0 m ahead; Mosquito ±2.6 m, 1.6 m ahead; Me 262 ±2.0 m, 0.3 m ahead, 0.5 m below | estimate | ASSUMPTION | estimate | No scaled drawings found |
| Propeller diameters | P-38 11 ft 6 in; Mosquito 12 ft 6 in | estimate | ASSUMPTION | estimate | Not in the sources read |
| Mosquito propeller rotation | both clockwise from behind | estimate | ASSUMPTION | estimate | Handed Merlins not found for the Mosquito |
| Fin size, twins and jet | vertical tail volume 0.07 | estimate | ASSUMPTION | estimate | Typical of twin-engine aircraft and jet fighters (Raymer, Aircraft Design); 0.04-0.045 for single-engine types |
| Fuselage side area | P-38 14 m², Mosquito 12 m², Me 262 11 m² | estimate | ASSUMPTION | estimate | Sideways force in sideslip; needed for single-engine control (D38) |
| Slipstream over the wing (twins) | 30% of each half-wing | estimate | ASSUMPTION | estimate | P-38 fins in the propeller slipstreams (90%) |
| Windmilling / feathered propeller drag | 0.1 / 0.008 × disc area | estimate | ASSUMPTION | estimate | Typical values |
| Radii of gyration, twins | roll 0.32, pitch 0.32, yaw 0.42 | estimate | ASSUMPTION | estimate | Roskam, twin-engine propeller aircraft |
| Wing maximum lift | P-38 1.55 (Fowler flaps +1.0); Mosquito 1.3; Me 262 1.1 (slats +0.3, flaps +0.3) | estimate | ASSUMPTION | estimate | Checked against the sourced stall speeds where trustworthy |
| Jumo 004 handling | idle 3,000 rpm; idle to full about 13 s; compressor stall when the throttle leads the engine by 1,500 rpm below 7,000 rpm; lowest stable rpm 1,800 at sea level to 6,000 at 11 km; turbine burns out after 3 s above 750 °C | estimate | ASSUMPTION | estimate | Shaped on S47's rules (7,000 rpm, 4 km relight, 650 °C limit); the numbers are estimates |
| Jumo 004 fuel use | 1.5 lb per lb of thrust per hour | estimate | ASSUMPTION | estimate | From S47's 45-50 minutes low down on full tanks |

### Flap angles (D46)

The flap lever has three stops: up, the aircraft's take-off angle, and fully down. Flap lift scales with the share of full travel.

| Aircraft | Fully down | Take-off | Source | Confidence | Notes |
|---|---|---|---|---|---|
| P-47D-30 | 40° | 20° | S17 (fully down, read from Fig. 18); take-off estimate | medium / estimate | Blow-up flaps: they close as speed rises above about 145 mph (S17). Take-off setting not found; half travel |
| Typhoon Mk Ib | 60° | 20° | ASSUMPTION | estimate | No figure found in an allowed source; typical split flap |
| P-38J-25 | 50° | 25° | S15 (positions only); ASSUMPTION | estimate | S15 names the "maneuver" position, about half flaps, used for take-off with drop tanks; no angles given |
| Mosquito FB VI | 45° | 15° | S57 | medium | "The maximum flap angle is 45° although the gauge is marked up to 70°"; take-off "flaps up or 15° down" |
| Bf 109 G-6 | 40° | 20° | ASSUMPTION | estimate | Not found in an allowed source; S11 says only that the position is shown by lines painted on the flap |
| Fw 190 A-8 | 60° | 10° | ASSUMPTION | estimate | Not found in an allowed source; electrically set to three positions |
| Me 262 A-1a | 50° | 20° | S47 | medium | Gradations 0-50° marked on the flap; 20° for take-off |

### Flap limit speeds (D47)

Indicated airspeed; between the two points the limit falls in proportion to the flap angle. Above the limit (after a 5% margin) the flaps are damaged.

| Aircraft | Take-off position | Fully down | Source | Confidence | Notes |
|---|---|---|---|---|---|
| P-47D-30 | 469 km/h (20°) | 320 km/h (40°) | S41 | estimate | Game website (D13). Blow-up flaps (S17): fully down to 145 mph, about 28° at 175 mph, closing further at the same rate, so the airflow keeps them inside the limit |
| Typhoon Mk Ib | 450 km/h (20°) | 320 km/h (60°) | S44; ASSUMPTION | estimate | Landing figure from the game website (D13); take-off figure estimated |
| P-38J-25 | 250 mph (25°) | 150 mph (50°) | S15 | medium | "Don't lower full flaps at airspeeds over 150 mph IAS, or maneuver flaps over 250 mph IAS"; angles estimated |
| Mosquito FB VI | 175 kt (up to 25°) | 130 kt (45°) | S57 | medium | Pilot's Notes limitations |
| Bf 109 G-6 | 409 km/h (20°) | 260 km/h (40°) | S45 | estimate | Game website (D13) |
| Fw 190 A-8 | 450 km/h (10°) | 310 km/h (60°) | S46; ASSUMPTION | estimate | Landing figure from the game website (D13). Its 700 km/h take-off figure is above the top speed; capped at an estimated 450 km/h |
| Me 262 A-1a | 529 km/h (20°) | 380 km/h (50°) | S48 | estimate | Game website (D13). S47 gives no flap limit (undercarriage 400 km/h) |

## Open research gaps

Since D12 (Wikipedia allowed where other sources are lacking), every aircraft has the figures Phase 1 and Phase 3 need to start validation. The remaining gaps:

**Flap angles (D46):** period figures still needed for the Typhoon, P-38J, Bf 109 G and Fw 190 A (fully down and take-off), and the P-47's take-off setting. Leads: the Bf 109 G-2/G-4/G-6 Bedienungsvorschrift (June 1943) and the US evaluation of the Fw 190 A-4 (PTR-1107), both on wwiiaircraftperformance.org; the Typhoon pilot's notes (A.P. 2804).

**Weapons (Phase 5 part A, D55):**
- gunsight reticle sizes (Revi 16B, GM.2, N-3B) and which sight each aircraft had in mid-1944;
- RAF and Luftwaffe harmonisation ranges in 1944;
- gun positions on each aircraft;
- .50 M2 and Hispano Mk II firing tables (drag estimated from the German rounds);
- Hispano and MG 151/20 explosive fillings; Hispano penetration;
- RP-3 head diameter and launching-rail length; M8 burn time (derived from S69);
- fuze delays: US tail-fuze delays of seconds, every British delay (the 11 s tail delay);
- Mosquito FB VI rounds per gun from a period source (S74 is a game website);
- the Fw 190 A-8's ETC 501 bomb load;
- belt make-up (tracer share) and gun dispersion.

**Ground targets (Phase 5 part B, D58):**
- how close a bomb must burst to destroy or damage a tank, a vehicle, a bridge; fragment radii and safe release heights;
- hits needed per kill (any weapon, any target); locomotive boiler resistance;
- Opel Blitz and two-axle covered wagon sizes; Panther hull rear armour (chart read only in summary); Tiger hull rear.

**Aircraft damage and flak (Phase 5 part C, D62):**
- how fast coolant and oil run out after a hit, and how long an engine then runs; chance of fire; pilot armour thicknesses;
- self-sealing tanks of the Typhoon, Mosquito, Bf 109, Fw 190 and Me 262;
- 3.7 cm and 40 mm HE fillings and self-destruct times; flak crews' accuracy and reaction times.

**Me 262 stabiliser trim range:** S47 gives settings (0° to +3° for take-off) but not the full range.

**Typhoon Mk Ib:**
- the Sabre IIA power against height, needed to replace the fitted and estimated curve;
- weights by loading;
- climb rate and speed against height (Wikipedia gives one point);
- dive limit and g limit;
- internal fuel;
- propeller diameter;
- production rounds per gun (140 is the prototype figure).
- Period documents to retry: the Typhoon IB Aircraft Data Sheet and the A&AEE reports.

**P-47D:**
- a stall speed (none found anywhere; the estimate of about 111 mph clean is accepted, D30);
- period sources for the figures that are now only War Thunder estimates (rounds per gun, climb, fuel, speed limits);
- dive limits and g limit from a period source (the game's -5/+12 g is not usable as a pilot limit);
- stall speed;
- climb against height;
- the date the D-30 and the M8 rockets reached France.

**P-38J:**
- V-1710-89/91 military rating (the model uses S25's P-38L 1,425 hp at 54 in Hg);
- a trustworthy stall speed (the manual's indicated speeds imply impossible lift: D38);
- 1944 bomb loads;
- propeller diameter, boom spacing.

**Mosquito FB VI:**
- tare weight (B Mk XVI figure used);
- single-engine safety speed and propeller rotation;
- power at +9 lb against height (estimated from the +18 lb curve);
- dive limit; rounds per gun; propeller diameter.

**Bf 109 G-6:**
- a true stall speed (the data sheet gives a landing speed; compared with a touchdown margin, D29);
- MW 50 boost pressure (ata), and power and speed against height with MW 50;
- the 1.42 ata clearance date;
- the propeller rotation direction.

**Fw 190 A-8:**
- bomb load on the ETC 501;
- a true stall speed (the data sheet gives a landing speed; compared with a touchdown margin, D29);
- the full-throttle height and power at emergency and increased boost (estimated).

**Me 262 A-1a:**
- a period source for the rounds per MK 108 (360 in total from War Thunder; the 100/80 split is an assumption);
- whether the guns fire in pairs or all four together (the trigger arrangement);
- the exact critical Mach number (the handbook gives the effects at 950-1000 km/h);
- the height of the 830 km/h maximum speed;
- the Jumo 004 B's acceleration time from idle to full speed, idle rpm and fuel consumption (estimated, D38);
- the height and weight for S47's 450-500 km/h on one engine.

**Weapons:**
- .303 Browning (the Wikipedia article could not be fetched; Wikipedia's rate limit was hit);
- exact Hispano Mk II figures;
- MG 151/20 rate of fire;
- US 500 lb and 1,000 lb GP bombs;
- British 500 lb and 1,000 lb MC bombs.

## Historical problems found so far

1. **Me 262 role.** The KG 51 detachment (Einsatzkommando 51) flew fighter-bomber sorties from France between 20 July and about 30 August 1944, ending at Creil and Juvincourt (S31). NASM says about 30% of airframes were completed as A-2a fighter-bombers (S19). The game flies the A-1a as an interceptor: accepted deviation D9.
2. **P-38J dive flaps.** Only the final 210 J models (J-25) had factory dive flaps. In March 1944, 200 dive-flap kits meant for P-38Js in Europe were lost when their transport was shot down in error (S25). Many P-38Js over France in mid-1944 probably lacked dive flaps. Modelling the J-25 gives them dive flaps: to be flagged as typical-or-not.
3. **P-38J rockets.** All rocket evidence is for the P-38L in 1945 (S15, S25). The game gives the P-38J-25 M8 rockets in M10 triple tubes by the product owner's decision: an accepted deviation, D17.
4. **Bf 109 G-6 emergency power.** 1.42 ata was restricted because of engine problems (S40) and "temporarily barred" in April 1943 (S7). MW 50 came into service in 1944 (S28), and the August 1944 RLM sheet lists the G-6 with MW 50 (S6). The game models the G-6 with MW 50 (D16). Not every G-6 over France in mid-1944 had MW 50; the G-14, the standardised G-6 with MW 50, "arrived in July 1944 at the invasion front over France" (S28).
5. **Fw 190 A-8 boost.** In March 1944 the fighter boost increase was "not yet approved by Rechlin" (S5). The October 1944 Focke-Wulf table quotes it (S3). Whether it was in service by June-August 1944 still needs confirming.
6. **WGr 21 rockets** were an anti-bomber weapon (S27). Left out of the game (D18).
7. **P-47D-30 dive flaps** (S17). The D-25 bubble-top had none. The game models the D-30 (D14). When the D-30 first reached France in 1944 is not yet sourced; if it was after August, this is a deviation to record.
8. **Typhoon tail failures** continued despite Mod 286 "right up to the end" (S24). A rare structural-failure risk could be modelled, or left out.
9. **Wikipedia specifications are sometimes for a neighbouring variant:** P-47D-40, P-38L and Mosquito B Mk XVI. Only figures that carry over (wing, dimensions, guns) are used from those, each marked as a close variant.
10. **HVAR rockets on the P-47D.** The War Thunder D-30 offers HVARs and no M8s. Wikipedia says HVARs came "from the last version of the P-47D in 1944" and that the M8 came earlier (S23). For June-August 1944 the M8 is the period choice; HVARs would be a deviation.
