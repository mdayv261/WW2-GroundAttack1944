# Map Data

Research record for the France 1944 map. Phase 0 first pass, 29 Dec 2026. Nothing is downloaded until
Mike approves the sizes below (Phase 4).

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

## 1944 correction rules
1. **Remove motorways and their slip roads** (`highway=motorway`, `motorway_link`): for example the A1, A4, A5, A6, A10, A11, A13, A16, A26, A28 and A29.
2. **Remove the high-speed lines** (`railway=rail` with `highspeed=yes`): LGV Atlantique, LGV Nord, LGV Est and the Interconnexion Est.
3. **Remove modern airports and aerodromes** (`aeroway=*`), then place 1944 airfields from historical sources (below). Several modern airports stand on wartime sites, for example Beauvais-Tillé, Évreux, Orly and Le Bourget. Their 1944 layout replaces the modern one.
4. **Remove ring roads and expressways** built after 1944: the Boulevard Périphérique, the Francilienne and the urban rocades. Identification is by name list, so the list will be recorded here in Phase 4.
5. **Remove modern reservoirs:** for example Lac d'Orient, Lac du Der-Chantecoq, and Lac du Temple and Lac Amance in Champagne. Dates are to be sourced in Phase 4.
6. **Restore closed railways:** OSM `railway=abandoned`, `disused` and `razed` ways are restored only where a period map shows the line in 1944.
7. **Shrink towns** to their approximate 1944 size. The method is to be decided (see assumptions).
8. **Forests:** modern forest cover is larger than in 1944. Proposal: use OSM forests, thinned. This is an assumption, A3.

## Candidate 1944 airfields (not yet sourced)
**Luftwaffe airfields (German start points and Allied targets):**
- Châteaudun, Étampes-Mondésir, Creil and Juvincourt, as named in the brief;
- Chartres, Dreux, Évreux, Beauvais-Tillé, Cormeilles-en-Vexin, Villacoublay, Le Bourget, Orly, Melun-Villaroche, Orléans-Bricy, Laon-Athies and Laon-Couvron.

**Allied advanced landing grounds in Normandy** (RAF B-series, USAAF A-series; Allied runway starts) inside the area east of 1.0 W.

Positions and layouts come from historical sources in Phase 4. Possible sources:
- wartime Allied target dossiers and maps (public-domain US Army Map Service and GSGS sheets, held by university map libraries);
- official histories;
- recognised airfield reference books.

## Assumptions (to be confirmed or replaced in Phase 4)
| ID | Assumption | Reason |
|---|---|---|
| A1 | Rivers, coastline and relief are taken as unchanged since 1944, apart from listed reservoirs and canals | Natural features changed little; modern data is far more accurate than period maps |
| A2 | Secondary roads in OSM (`primary`, `secondary`, `tertiary`) follow 1944 routes, except named bypasses | Most French routes nationales and departmental roads predate 1944 |
| A3 | Forests come from OSM, thinned by an amount to be set in Phase 4 | French forest cover grew a lot after 1944. There is no complete open 1944 forest layer |
| A4 | Towns are reduced by a rule (population-based or built-up area), to be chosen in Phase 4 | A historical census source (INSEE or EHESS "Cassini" commune populations) needs its licence checked |

## Open questions
1. **Exact Copernicus credit wording** is to be copied from the licence document.
2. **Processing tools.** GDAL and osmium are not installed on this Mac. Phase 4 needs either a Node-only pipeline (slower, nothing to install) or a Homebrew install of `osmium-tool` and `gdal` (Mike's approval needed).
3. **Download choice:** the nine regional extracts (about 1.8 GB) or the whole of France (4.9 GB). Recommendation: the regional extracts.
4. **Source for 1944 railways.** Preferred: public-domain wartime maps (US Army Map Service and GSGS series) held by university map libraries. IGN "Remonter le temps" historical maps are viewable but may not be licensed for reuse.
