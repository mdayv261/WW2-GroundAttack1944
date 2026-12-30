# Map Data

Research record for the France 1944 map. Phase 0 first pass, 29 Dec 2026; Phase 4 part A built 29 Dec 2026
(downloads approved, D22).

## As built (Phase 4 part B)

- **Churches:** 13,210 from OSM (rule 9, A9); **stations:** 866 (rule 10, A14); published map 19.5 MB of tiles (was 19.4 MB).
- **Landmarks:** seven cathedrals and the Eiffel Tower (S58, A13).
- **Countryside:** forests thinned to 70% (S59, A3), trees near the aircraft, the bocage as small shaded fields with field-edge trees (S60, A10; hedges removed in D52), field strips (A11), minor roads near the aircraft.
- **Towns:** houses with pitched roofs within 5 km of the aircraft, blocks beyond.
- **Airfields:** hangars, control buildings, pens, tents and windsocks (A12).
- **Sky:** pale hazy horizon; land fades into it from 4 km to 38 km.

## As built (Phase 4 part A)
- **Pipeline:** `npm run map` (downloads skipped once present):
  1. `scripts/map/download.mjs`: the nine extracts (1,813 MB) and 24 GLO-90 tiles (103 MB) into `data/raw/` (git-ignored).
  2. `scripts/map/extract.sh` (osmium 1.19.1): clip, filter and export to GeoJSON; under a minute, 1.0 GB of features.
  3. `scripts/map/build.mjs`: with GDAL 3.13.4 for the elevation. About 15 seconds.
- **Published, in `public/map/`:**

  | Item | Size |
  |---|---|
  | 1,476 tiles of 10 × 10 km (41 × 36), deflate-compressed: 100 m elevation, 100 m land cover, roads, railways, rivers, place names | 19.4 MB |
  | `overview.bin`: 250 m elevation for the horizon and the 2D map | 2.1 MB |
  | `overview.json`: 2D map lines and names | 5.9 MB |
  | **Total** | **about 30 MB**, half the 60 MB budget |

- **Projection:** equirectangular about 48.6° N, 1.75° E (`src/world/geo.js`); GDAL uses the same as a PROJ string.
- **Checks:**
  - **Heights:** Paris (Seine) 36 m, Chartres 157 m, Reims 91 m, the Channel 0 m.
  - **Positions:** Dreux's modern runway 03/21 lines up with the sourced wartime 02/20; the modern Étampes runway lies 125 m from its estimated position.
- **Licences:** the processed map is offered under the ODbL (`public/map/LICENSE.txt`). Copernicus notice, as its licence requires for adapted data: "produced using Copernicus WorldDEM-90 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved".

## Area and coordinates
- **Full area:** latitude 47.0 to 50.2 N, longitude 1.0 W to 4.5 E. That is about 355 km north to south and 400 km east to west at 48.6 N.
- **2D map:** the briefing map and the in-flight map (key M) cover the full area.
- **3D world:** only the chosen sector (about 60 × 60 km) is loaded, with distant detail reduced.
- **Game axes:** local metres per sector, +X east, +Y up, +Z south, with the origin at the sector centre. The sector's latitude and longitude are converted with a local flat projection; the error is under 0.1% over 60 km.

## Data sets

| Layer | Data set | Licence | Attribution required | Download size (measured 29 Dec 2026) |
|---|---|---|---|---|
| Roads, railways, rivers, towns, forests, coastline, disused railways | OpenStreetMap regional extracts, Geofabrik (download.geofabrik.de/europe/france/) | ODbL 1.0 (opendatacommons.org/licenses/odbl/1-0/) | "© OpenStreetMap contributors", with a link to openstreetmap.org/copyright. Derived databases must be offered under ODbL | See the table below: about 1.8 GB in total |
| Elevation (proposed) | Copernicus DEM GLO-90 (90 m grid), from the AWS open data bucket `copernicus-dem-90m`. No account needed | Copernicus DEM licence: free for the general public (registry.opendata.aws/copernicus-dem) | The exact credit wording is to be copied from the licence document in Phase 4 | 24 one-degree tiles, about 5.4 MB each (N48 E002 measured): about 130 MB |
| Elevation (alternative) | Copernicus DEM GLO-30 (30 m grid) | Same as above | Same as above | About 46 MB per tile (N48 E002 measured): about 1.1 GB |
| Cross-check (optional) | IGN BD CARTO / BD TOPO / BD ALTI | Licence Ouverte 2.0 (Etalab) | "IGN, [data set], [date]" | Not measured: department-sized archives of hundreds of MB each |
| Coastline (not recommended) | osmdata.openstreetmap.de water polygons | ODbL | as OSM | 871 MB, the whole world. Not needed: coastline ways can come from the regional extracts |

**Elevation recommendation:**
- **Use Copernicus GLO-90.** It needs no account and is about 130 MB.
- **SRTM is not recommended,** because it needs a NASA Earthdata account.
- **GLO-30 can be added later** for single sectors if 90 m looks too coarse at low level.

### OpenStreetMap regional extracts (Geofabrik, old French regions)

| Extract | Size | Part of the area it covers |
|---|---|---|
| basse-normandie | 138 MB | Calvados, Orne, east Manche (to 1.0 W) |
| haute-normandie | 103 MB | Seine valley, Rouen, Pays de Caux |
| picardie | 128 MB | Somme, Oise, Aisne |
| ile-de-france | 326 MB | Paris region |
| centre | 236 MB | Chartres, Orléans, Tours, Châteaudun |
| champagne-ardenne | 102 MB | Reims, Troyes, Châlons |
| pays-de-la-loire | 358 MB | Le Mans, Angers (east of 1.0 W only) |
| bourgogne | 193 MB | Yonne (north part only) |
| nord-pas-de-calais | 232 MB | the strip south of 50.2 N only |
| **Total** | **about 1,816 MB** | The whole of France would be 4,905 MB |

Raw downloads go to `data/raw/` (git-ignored) and are never committed.

## Published size budget (proposal)

| Item | Estimate |
|---|---|
| Full-area 2D map: simplified roads, rail, rivers, towns, coast, as compact vector data | 3-6 MB |
| Full-area elevation at a 250 m grid (16-bit, for the 2D map and distant 3D terrain) | about 3 MB |
| Per-sector 3D detail (elevation at 60-90 m, plus features), 1-3 MB per sector, 12-20 sectors | 20-50 MB |
| **Total map data** | **under 60 MB** |

GitHub Pages limits a site to 1 GB and recommends files under 100 MB, so this budget is well inside both.

## Sources for the 1944 map (Phase 4)

Source IDs continue the aircraft list in docs/AIRCRAFT_DATA.md.

| ID | Source | URL | Type |
|---|---|---|---|
| S54 | Wikipedia, "Advanced landing ground": coordinates of the USAAF A- and RAF B-series airfields in France; US standard runway sizes; revision 1378388568 | https://en.wikipedia.org/w/index.php?oldid=1378388568 | Wikipedia (D12) |
| S55 | Wikipedia airfield articles, one per airfield, for the German use of each field and its coordinates; revisions listed in the table below | see below | Wikipedia (D12) |
| S58 | English Wikipedia articles of the landmark buildings (coordinates, heights, 1944 condition); revisions listed in the table below | see below | Wikipedia (D12) |
| S59 | French Wikipedia, "Forêt en France": forest area 17.5 million ha (32%) in 2023 (IGN); "la surface forestière a regagné 60 000 km² de 1912 à 2012"; revision 242081587 | https://fr.wikipedia.org/w/index.php?oldid=242081587 | Wikipedia (D12), citing IGN |
| S60 | English Wikipedia, "Bocage" (1944 bocage on the Cotentin and around Saint-Lô; hedge barriers up to 16 ft; "hundreds of irregular hedged enclosures" per square mile), revision 1373384846; and "Hedge" (Blumenson: banks 3-12 ft high topped by a hedge), revision 1385752473 | https://en.wikipedia.org/w/index.php?oldid=1373384846 | Wikipedia (D12) |
| S61 | English Wikipedia, "Standard-gauge railway", lead: standard gauge 1,435 mm (4 ft 8½ in); revision 1389485563 | https://en.wikipedia.org/w/index.php?oldid=1389485563 | Wikipedia (D12), medium |
| S62 | English Wikipedia, "Railroad tie", "Dimensions and spacing": UK sleepers 8 ft 6 in (2.59 m) long, 10 in (0.25 m) wide, mostly 2 ft 7 in (0.79 m) apart (historical); North American main-line wood ties 48-50 cm apart; revision 1392237358 | https://en.wikipedia.org/w/index.php?oldid=1392237358 | Wikipedia (D12), medium |
| S64 | US War Department, *Tactical and Technical Trends* No. 15, 31 Dec 1942, "German Airdromes in Western Europe": bomber runways flanked by levelled strips "probably prepared with a bituminous dressing"; "Concrete taxi-tracks connect the runways with the dispersal areas"; apron assembly areas at the runway ends for about six aircraft; dispersal areas per Staffel; simulated farms, artificial trees, disruptive painting; no runway markings mentioned | https://lonesentry.com/articles/ttt08/german-airdromes-western-europe.html | Period intelligence report, transcribed on an archive site (Lone Sentry), medium |
| S65 | US War Department, *Tactical and Technical Trends* No. 7, 10 Sep 1942, "German Methods of Camouflage": brown, light green and yellow substances sprayed over landing grounds; airdromes made to show "hedges, ditches, and cultivation patches" from the air; dummy farms around airdromes | https://lonesentry.com/articles/ttt08/methods-camouflage.html | Period intelligence report, transcribed on an archive site (Lone Sentry), medium |
| S63 | French Wikipedia, "Déclinaison magnétique terrestre", "Description": IGRF declination at 45° N 0° E, -8.15° on 1 January 1950, changing +0.12° a year; revision 241996077 | https://fr.wikipedia.org/w/index.php?oldid=241996077 | Wikipedia (D12), medium; used as an estimate for northern France in 1944 |
| S56 | French Wikipedia commune population data ("Modèle:Données/<commune>/évolution population"), which cite the EHESS "Cassini" historical census database and INSEE; revisions listed in the census table | https://fr.wikipedia.org | Wikipedia (D12), citing the official census |

### S58: landmark articles

| Landmark | Revision | Figures used | 1944 condition |
|---|---|---|---|
| Chartres Cathedral | 1391897620 | 48.4478 N 1.4878 E; length 130 m; nave 37 m; north spire 113 m, south spire 105 m | Saved from destruction on 16 August 1944 |
| Rouen Cathedral | 1383117653 | 49.4402 N 1.0950 E; exterior length 144 m; nave vault 28 m; Saint-Romain tower 82 m, Butter Tower 75 m; spire 151 m (completed 1882) | Bombed April and June 1944 (south aisle, Saint-Romain tower burnt); the spire stood |
| Reims Cathedral | 1393404779 | 49.25389 N 4.03417 E; length 149.17 m; towers 81 m (spires never built) | Damage from 1914-1919; 1944 not mentioned |
| Amiens Cathedral | 1391420420 | 49.89500 N 2.30222 E; length 145 m; height 42.30 m; flèche 112.70 m | Minor damage in the wars |
| Beauvais Cathedral | 1392198140 | 49.4326 N 2.0814 E; length 72.5 m; choir 48.5 m under the vault; tower fell in 1573 | Spared serious damage though the town was almost destroyed |
| Évreux Cathedral | 1393710338 | 49.02417 N 1.15083 E; no heights given | Spire burnt in the June 1940 bombing, rebuilt 1953: no spire in 1944 |
| Orléans Cathedral | 1391425643 | 47.90111 N 1.91056 E; towers 88 m; bell tower (crossing spire) 114 m | Severe damage in the war (dates not given) |
| Eiffel Tower | 1393792881 | 48.858222 N 2.294500 E; architectural height 300 m; aerial added 1957 | Standing (ordered destroyed in August 1944; not done) |

### S55: airfield articles

| Airfield | Article | Revision | What it gives |
|---|---|---|---|
| Châteaudun | Châteaudun Air Base | 1371413688 | Coordinates; seized June 1940 and used by the Luftwaffe; "wartime patching with asphalt" on the old runway (a hard runway, D53) |
| Juvincourt | Juvincourt Airfield | 1373639895 | Coordinates; the largest German airfield in France, over 300 aircraft; three Luftwaffe concrete runways: 17/35 5,300 ft (1,610 m), 09/27 5,280 ft, 05/23 6,500 ft (D53) |
| Chartres | Chartres – Champhol Aerodrome | 1391075936 | Coordinates; Luftwaffe airfield during the occupation; at liberation a concrete runway 5,500 ft long aligned 08/26, repaired with pierced steel planking (D53) |
| Dreux | Vernouillet Airport | 1363085409 | Coordinates; two concrete runways from the 1930s: 02/20 of 1,692 m and 12/30 of 1,354 m |
| Évreux | Évreux-Fauville Air Base | 1364988903 | Coordinates; concrete runways built in the 1930s; Luftwaffe from 1940 |
| Beauvais-Tillé | Beauvais–Tillé Airport | 1383930364 | Coordinates; Luftwaffe airfield |
| Cormeilles-en-Vexin | Pontoise–Cormeilles Aerodrome | 1386463923 | Coordinates; Luftwaffe airfield; the Luftwaffe built two concrete all-weather runways (D53) |
| Villacoublay | Vélizy-Villacoublay Air Base | 1377659487 | Coordinates; Luftwaffe airfield; prewar/wartime runway 11/29, 1,212 m, since closed; August 1944 craters patched with asphalt (D53) |
| Le Bourget | Paris–Le Bourget Airport | 1393570399 | Coordinates |
| Orly | Paris Orly Airport | 1393570174 | Coordinates; Luftwaffe combat airfield, runways bombed by the RAF and USAAF |
| Melun-Villaroche | Melun Villaroche Aerodrome | 1393067932 | Coordinates; Luftwaffe airfield; wartime concrete taxiways; a new 5,000 ft asphalt secondary runway laid after liberation (1944 runway surface not stated) |
| Orléans-Bricy | Orléans – Bricy Air Base | 1363068827 | Coordinates; major Luftwaffe airfield |
| Laon-Athies | Laon-Athies Air Base | 1365008689 | Coordinates; developed by the Luftwaffe into a major airfield; two 1,600 m concrete runways, 17/35 and 08/26 (D53) |
| Laon-Couvron | Quartier Mangin | 1365035083 | Coordinates; Luftwaffe bomber base; two 1,600 m concrete runways, 02/20 and 10/28 (D53) |
| B-3 Sainte-Croix-sur-Mer | Sainte-Croix-sur-Mer Airfield | 1365036636 | A 3,600 ft runway of square mesh track |
| B-2 Bazenville | Bazenville Airfield | 1365022125 | A 5,000 ft square-mesh track runway aligned 07/25 (D53) |
| A-1 Saint-Pierre-du-Mont | Saint-Pierre-du-Mont Airfield | 1365018723 | A single 5,000 ft square-mesh track runway, 10/28 (infobox: SMT/PSP) (D53) |
| A-9 Le Molay | Le Molay Airfield | 1365018504 | A single square-mesh track runway, 4,000 ft (1,220 m), 04/22 (D53) |
| A-12 Lignerolles | Lignerolles Airfield | 1365018523 | A single prefabricated hessian surfacing runway, 5,000 ft, 07/25 (body text; infobox runway row says SMT/PSP) (D53) |
| A-13 Tour-en-Bessin | Tour-en-Bessin Airfield | 1365018727 | Main 5,000 ft pierced steel planking runway 12/30, a second 01/19 (body text; infobox mixed) (D53) |

Problems found:
- **A-52 Étampes:** S54's coordinates (48°02' N 3°25' E) put it near Sens, about 100 km from Étampes. They are not used; the modern Étampes-Mondésir aerodrome's position is used as an estimate.
- **Creil:** the S55 search did not find an article; S54's A-81 coordinates are used.
- **No surface found (D53):** Beauvais, Le Bourget, Orly, Orléans-Bricy, Creil and Étampes: concrete kept as an estimate. B-5, B-6, B-7, B-8, B-10 and B-11 have no article: square mesh track (the RAF standard) as an estimate.
- **Runway numbers (D53):** taken as 1944 magnetic headings ÷ 10 and turned to true with the 1944 declination (S63, about 9° W). Where an article gives several runways, the first listed is used.

### S56: census figures (1936 and the latest census on the data page)

| Town | INSEE code | 1936 | Latest | Year | Revision |
|---|---|---|---|---|---|
| Paris | 75056 | 2,829,746 | 2,190,327 | 2016 | 155470874 |
| Rouen | 76540 | 122,832 | 110,618 | 2014 | 133371452 |
| Le Havre | 76351 | 164,083 | 172,807 | 2014 | 133370854 |
| Caen | 14118 | 61,334 | 106,538 | 2014 | 133263301 |
| Amiens | 80021 | 93,773 | 132,479 | 2014 | 133381188 |
| Reims | 51454 | 116,687 | 183,042 | 2014 | 133323969 |
| Orléans | 45234 | 73,155 | 114,977 | 2014 | 137321452 |
| Tours | 37261 | 83,753 | 136,125 | 2014 | 133298184 |
| Le Mans | 72181 | 84,525 | 143,813 | 2014 | 133367447 |
| Chartres | 28085 | 27,077 | 38,728 | 2014 | 133282420 |
| Évreux | 27229 | 20,116 | 49,461 | 2014 | 133280617 |
| Beauvais | 60057 | 18,869 | 54,738 | 2014 | 133341041 |
| Compiègne | 60159 | 18,885 | 40,732 | 2014 | 133345457 |
| Soissons | 02722 | 20,090 | 28,290 | 2014 | 133244956 |
| Laon | 02408 | 20,254 | 25,282 | 2014 | 133242528 |
| Saint-Quentin | 02691 | 49,028 | 55,878 | 2014 | 133244810 |
| Châlons-en-Champagne | 51108 | 35,530 | 45,002 | 2014 | 133322820 |
| Troyes | 10387 | 57,961 | 60,750 | 2014 | 133259987 |
| Épernay | 51230 | 20,406 | 23,176 | 2014 | 133323197 |
| Meaux | 77284 | 14,429 | 53,526 | 2014 | 133373121 |
| Melun | 77288 | 17,499 | 40,011 | 2014 | 133373136 |
| Fontainebleau | 77186 | 17,724 | 14,637 | 2014 | 133372796 |
| Étampes | 91223 | 10,610 | 24,503 | 2014 | 133396574 |
| Dreux | 28134 | 13,361 | 31,191 | 2014 | 133282599 |
| Alençon | 61001 | 17,731 | 26,028 | 2014 | 133346663 |
| Lisieux | 14366 | 16,032 | 20,881 | 2014 | 133263813 |
| Bayeux | 14047 | 7,637 | 13,917 | 2014 | 133263164 |
| Argentan | 61006 | 7,204 | 13,968 | 2014 | 133346673 |
| Mantes-la-Jolie | 78361 | 13,978 | 44,985 | 2014 | 133374394 |
| Pontoise | 95500 | 12,183 | 29,766 | 2014 | 133400170 |
| Creil | 60175 | 10,899 | 34,922 | 2014 | 133345496 |
| Abbeville | 80001 | 19,345 | 23,559 | 2014 | 133381157 |
| Fécamp | 76259 | 17,708 | 19,344 | 2014 | 133370588 |
| Château-Thierry | 02168 | 7,928 | 14,546 | 2014 | 133241312 |
| Montargis | 45208 | 13,885 | 13,997 | 2014 | 133310246 |
| Châteaudun | 28088 | 7,057 | 13,264 | 2014 | 133282430 |
| Vendôme | 41269 | 9,344 | 16,879 | 2014 | 133304296 |
| Blois | 41018 | 26,025 | 46,351 | 2014 | 133303627 |
| Nogent-le-Rotrou | 28280 | 7,326 | 10,130 | 2014 | 133284845 |
| Angers | 49007 | 87,988 | 151,056 | 2014 | 133319434 |
| Saumur | 49328 | 17,158 | 27,301 | 2014 | 133320383 |
| Elbeuf | 76231 | 17,506 | 16,680 | 2014 | 133370517 |
| Louviers | 27375 | 10,239 | 18,916 | 2014 | 143881367 |
| Gisors | 27284 | 5,867 | 11,369 | 2014 | 133280779 |
| Rambouillet | 78517 | 7,267 | 25,755 | 2014 | 133374620 |
| Versailles | 78646 | 73,839 | 85,461 | 2014 | 133374799 |
| Provins | 77379 | 9,226 | 11,736 | 2014 | 133373467 |
| Noyon | 60471 | 6,335 | 13,808 | 2014 | 133346135 |
| Vitry-le-François | 51649 | 9,061 | 13,144 | 2014 | 133324741 |
| Nemours | 77333 | 5,154 | 13,052 | 2014 | 133373280 |
| Pithiviers | 45252 | 6,661 | 9,054 | 2014 | 133310339 |
| Gien | 45155 | 8,421 | 14,617 | 2014 | 133310134 |
| Honfleur | 14333 | 7,861 | 7,440 | 2014 | 133263748 |
| Mortagne-au-Perche | 61293 | 3,508 | 3,994 | 2014 | 133348316 |
| L'Aigle | 61214 | 6,007 | 8,018 | 2014 | 133347378 |
| Vire | 14762 | 5,917 | 10,918 | 2023 | 233653935 |

Not found under their plain names (handled by the general town rule): Falaise, Vernon, Senlis, Dieppe, Sens, Laval, Péronne, Coulommiers, Bernay, Flers.

## 1944 correction rules
1. **Remove motorways and their slip roads** (`highway=motorway`, `motorway_link`): for example the A1, A4, A5, A6, A10, A11, A13, A16, A26, A28 and A29.
2. **Remove the high-speed lines** (`railway=rail` with `highspeed=yes`): LGV Atlantique, LGV Nord, LGV Est and the Interconnexion Est.
3. **Remove modern airports and aerodromes** (`aeroway=*`), then place 1944 airfields from historical sources (below). Several modern airports stand on wartime sites, for example Beauvais-Tillé, Évreux, Orly and Le Bourget. Their 1944 layout replaces the modern one.
4. **Remove ring roads and expressways** built after 1944: the Boulevard Périphérique, the Francilienne and the urban rocades. Identification is by name list, so the list will be recorded here in Phase 4.
5. **Remove modern reservoirs:** for example Lac d'Orient, Lac du Der-Chantecoq, and Lac du Temple and Lac Amance in Champagne. Dates are to be sourced in Phase 4.
6. **Restore closed railways:** OSM `railway=abandoned`, `disused` and `razed` ways are restored only where a period map shows the line in 1944.
7. **Shrink towns** to their approximate 1944 size. The method is to be decided (see assumptions).
8. **Forests:** modern forest cover is larger than in 1944. OSM forests are thinned to about 70% (A3).
9. **Churches:** Christian places of worship and church or cathedral buildings give each village its spire; chapels are left out (A9).
10. **Railway stations:** OSM stations and halts, except metro, tram, RER-only and high-speed (TGV), airport and new-town stations (A14).

## Candidate 1944 airfields (not yet sourced)
**Luftwaffe airfields (German start points and Allied targets):**
- Châteaudun, Étampes-Mondésir, Creil and Juvincourt, as named in the brief;
- Chartres, Dreux, Évreux, Beauvais-Tillé, Cormeilles-en-Vexin, Villacoublay, Le Bourget, Orly, Melun-Villaroche, Orléans-Bricy, Laon-Athies and Laon-Couvron.

**Allied advanced landing grounds in Normandy** (RAF B-series, USAAF A-series; Allied runway starts) inside the area east of 1.0 W.

Positions and layouts come from historical sources in Phase 4. Possible sources:
- wartime Allied target dossiers and maps (public-domain US Army Map Service and GSGS sheets, held by university map libraries);
- official histories;
- recognised airfield reference books.

## Assumptions and estimates as used (Phase 4 part A)
| ID | What | Value | Reason |
|---|---|---|---|
| A1 | Rivers, coastline and relief unchanged since 1944, apart from listed reservoirs | as modern | Natural features changed little |
| A2 | Main, secondary and minor roads follow 1944 routes, except post-war ring roads and expressways removed by name (`POST_WAR_ROADS`: Boulevard Périphérique, Francilienne, rocades, voies rapides) | | Most routes nationales and departmental roads predate 1944 |
| A3 | Forests from OSM, thinned to 70% of today's area (S59: a steady regain of 60,000 km² from 1912 to 2012 puts 1944 at about 70% of the 2023 area; national figure). Cells deep inside large forests are always kept; edges and small woods are dropped first. Thinned cells are drawn as farmland; the 2D map still shows today's forests | `src/world/countryside1944.js` | Forest cover grew after 1944 |
| A4 | Towns: 54 main towns keep the share of today's built-up area given by 1936 ÷ latest population (S56), nearest the centre; other towns keep 60%; villages keep 300 m around the centre; built-up land more than 4 km from any town or village is cleared (2,920 cells, 29 km²) | `scripts/map/towns.mjs` | Towns were denser in 1944, so the census share errs small |
| A5 | Post-war reservoirs removed by name: Lac d'Orient, Lac du Der, Lac du Temple, Lac Amance | | Built 1966-1990 (dates to be sourced) |
| A6 | Airfields: level areas 250 m beyond the runway ends and 150 m either side; runway headings from the wartime runway numbers where an article gives them (7 Luftwaffe fields, 5 landing grounds; D53), otherwise from the modern runway on the site (9 Luftwaffe fields; Étampes, Creil, Beauvais, Le Bourget, Orly, Melun, Orléans, Châteaudun, Cormeilles) or east-west (7 RAF landing grounds); 1,600 m concrete where not sourced; landing grounds without an article: square mesh track | `src/world/airfields1944.js` | 1944 layouts not found for the rest |
| A7 | No closed railways restored yet: none checked against a 1944 source | | Open gap |
| A8 | Land below 0 m in the elevation is sea | | GLO-90 has no tiles over the sea, read as 0 m |
| A9 | Churches: every Christian place of worship and church or cathedral building in OSM (13,210 after merging duplicates within 40 m), chapels left out, drawn as a parish church with tower and spire (larger where OSM marks a cathedral) | rule 9, `scripts/map/build.mjs` | Almost all parish churches in the area predate 1944; post-war churches are not removed |
| A10 | Bocage: small fields (110 m, S60) shaded on the ground, with trees scattered along three quarters of the field edges (the hedges themselves no longer drawn, product owner, D52), in two boxes: west of the Caen plain (1.0° W-0.45° W, 48.6-49.35° N) and the Pays d'Auge (0.05° W-0.45° E, 48.85-49.3° N); rows staggered | `src/world/countryside1944.js` | S60 places the 1944 bocage fighting on the Cotentin and around Saint-Lô, just west of the area; boundaries estimated |
| A11 | Fields: strips about 60 × 250 m everywhere outside the bocage (before the post-war consolidation), turning direction from one square kilometre to the next; summer crop colours | `src/render/groundMaterial.js` | Display estimate; not sourced |
| A12 | Airfield buildings: illustrative layouts (Luftwaffe: three hangars, a control building, eight dispersal pens, a concrete taxiway parallel to the runway joined near each end, tracks into the pens, aprons near each end and before the hangars (S64; positions and sizes illustrative); landing grounds: three rows of tents; a windsock at each), not the historical plans. Concrete runways camouflaged moderately with sprayed brown, green and yellow patches and painted hedge lines (S65; amount a display choice, D54); no painted runway markings (none in S64; markings standardised post-war); no landing T (no source found) | `src/world/airfieldLayout.js`, `src/render/airfieldMeshes.js` | 1944 layouts not found |
| A14 | Railway stations: 866 OSM stations and halts kept after removing metro, tram, RER-only and TGV/airport/new-town stations by tag and name (`POST_WAR_STATIONS`); drawn only where a railway is drawn within 150 m (lines closed since have no station) | rule 10 | Most stations on the lines in the area predate 1944; other post-war halts are not removed |
| A15 | Avenues of trees: three rows (two on one side, one on the other) along main and secondary roads through open farmland, a tree every 18 m; not through towns, woods or water | `src/render/countrysideMeshes.js` | Product owner's request (D50); a display choice, not mapped trees |
| A16 | Railway track drawn at twice real size (product owner, D51): standard gauge (S61) and 2.6 × 0.25 m timber sleepers (S62) doubled, sleepers every 1.3 m drawn (0.65 m real, an estimate between S62's 0.79 m and 0.48-0.50 m; French 1944 spacing not found); rails drawn 0.3 m wide (real heads about 7 cm, not sourced) so they show from the air; light-brown sleepers, black rails, grey ballast. Every line drawn as single track (the tiles do not record double track) | `src/render/railTexture.js` | Display choice for visibility |
| A17 | No tree within 10 m of a railway's centre line (forest, field-edge and roadside trees): a cleared corridor about 20 m wide through woods | `src/render/countrysideMeshes.js` | Product owner's request (D52); railways through woods ran in cleared strips; width a display choice so no crown (13 m at most) reaches the track |
| A18 | No tree within 500 m of any point of a runway's centre line (forest, field-edge and roadside trees); forest ground there drawn as farmland | `src/world/airfieldFlats.js` | Product owner's request (D53) |
| A13 | Landmark models: cathedrals face due east; tower bodies half the spire top where not given; Reims nave 38 m, Amiens towers 62 m, Évreux and Orléans sizes estimated | `src/world/landmarks1944.js` | Shapes simplified; heights from S58 where given |

## Assumptions (Phase 0 first pass)
| ID | Assumption | Reason |
|---|---|---|
| A1 | Rivers, coastline and relief are taken as unchanged since 1944, apart from listed reservoirs and canals | Natural features changed little; modern data is far more accurate than period maps |
| A2 | Secondary roads in OSM (`primary`, `secondary`, `tertiary`) follow 1944 routes, except named bypasses | Most French routes nationales and departmental roads predate 1944 |
| A3 | Forests come from OSM, thinned by an amount to be set in Phase 4 | French forest cover grew a lot after 1944. There is no complete open 1944 forest layer |
| A4 | Towns are reduced by a rule (population-based or built-up area), to be chosen in Phase 4 | A historical census source (INSEE or EHESS "Cassini" commune populations) needs its licence checked |

## Open questions
1. **Exact Copernicus credit wording** is to be copied from the licence document.
2. **Processing tools.** Decided: install `osmium-tool` and `gdal` with Homebrew in Phase 4 (approved, D22).
3. **Download choice.** Decided: the nine regional extracts (about 1.8 GB) plus Copernicus GLO-90 (about 130 MB), approved for Phase 4 (D22).
4. **Source for 1944 railways.** Preferred: public-domain wartime maps (US Army Map Service and GSGS series) held by university map libraries. IGN "Remonter le temps" historical maps are viewable but may not be licensed for reuse.
