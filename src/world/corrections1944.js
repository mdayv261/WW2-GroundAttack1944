// Turning modern OpenStreetMap features into the 1944 map (docs/MAP_DATA.md, "1944 correction rules").
// classify() decides, from a feature's OSM tags, which game layer it belongs to, or null if it is
// left out: either not needed, or built after 1944. Pure functions, used by the map pipeline
// (scripts/map/build.mjs) and tested on sample features (tests/world/corrections1944.test.js).
//
// Rules:
//   1. motorways and their slip roads are removed (all built after the war in this area);
//   2. high-speed lines (LGV) are removed;
//   3. modern airports are not taken from OSM; the 1944 airfields come from src/world/airfields1944.js;
//   4. post-war ring roads and expressways are removed by name (POST_WAR_ROADS);
//   5. post-war reservoirs are removed by name (POST_WAR_WATER);
//   6. closed railways are restored only where a source shows them in 1944 (RESTORED_RAILWAYS);
//   7. towns are drawn at their 1944 size (src/world/towns1944.js);
//   8. forests come from OSM, thinned when trees are placed (assumption A3);
//   9. churches: Christian places of worship and church or cathedral buildings, which give the
//      villages their spires; chapels are left out (assumption A9: almost all parish churches in
//      the area predate 1944);
//  10. railway stations and halts, except metro, tram, RER-only and high-speed (TGV) stations, all
//      built after the war (assumption A14).

/** Ring roads and expressways built after 1944, matched against the road's name (lower case). */
export const POST_WAR_ROADS = [
  'boulevard périphérique', 'francilienne', 'rocade', 'autoroute', 'a86', 'voie rapide',
];

/** Reservoirs and lakes made after 1944, matched against the name (lower case). */
export const POST_WAR_WATER = [
  "lac d'orient", 'lac du der', 'lac du temple', 'lac amance', 'lac de la forêt d\'orient',
];

/** Closed railways a source shows open in 1944: OSM way names (lower case). Empty until sourced. */
export const RESTORED_RAILWAYS = [];

/** Game road classes, from OSM highway values. */
const ROAD_CLASS = { trunk: 'main', primary: 'main', secondary: 'secondary', tertiary: 'minor' };

const lower = (s) => (s ?? '').toLowerCase();
const named = (tags, list) => {
  const text = `${lower(tags.name)} ${lower(tags.ref)} ${lower(tags.official_name)}`;
  return list.some((n) => text.includes(n));
};

/** Station names that mark post-war high-speed, airport or new-town stations (lower case). */
export const POST_WAR_STATIONS = ['tgv', 'aéroport', 'marne-la-vallée', 'chessy'];

/** 'station', 'halt', or null for stations built after 1944 (rule 10). */
function stationKind(t) {
  if (['subway', 'light_rail', 'monorail', 'funicular', 'tram'].includes(t.station)) return null;
  if (t.highspeed === 'yes' || named(t, POST_WAR_STATIONS)) return null;
  if (/\brer\b/.test(lower(t.network)) && !/sncf|ter|transilien/.test(lower(t.network))) return null;
  return t.railway === 'halt' ? 'halt' : 'station';
}

/** 'cathedral', 'church', or null: Christian churches and cathedrals, not chapels (rule 9). */
function churchKind(t) {
  const name = lower(t.name);
  if (t.building === 'chapel' || /^chapelle\b/.test(name)) return null;
  const worship = t.amenity === 'place_of_worship' && (!t.religion || t.religion === 'christian');
  if (!worship && !['church', 'cathedral'].includes(t.building)) return null;
  return t.building === 'cathedral' || /^(basilique|cathédrale)\b/.test(name) ? 'cathedral' : 'church';
}

/**
 * Game layer for a feature, or null. geometry: 'line' | 'area' | 'point'.
 * Returns { layer, kind } where layer is road | rail | river | water | forest | town | place | coast | church | station.
 */
export function classify(tags, geometry) {
  const t = tags ?? {};
  const church = churchKind(t); // rule 9
  if (church) return { layer: 'church', kind: church };
  if (geometry === 'point') {
    if (t.railway === 'station' || t.railway === 'halt') { // rule 10
      const kind = stationKind(t);
      return kind ? { layer: 'station', kind } : null;
    }
    if (['city', 'town', 'village'].includes(t.place) && t.name) return { layer: 'place', kind: t.place };
    return null;
  }
  if (t.natural === 'coastline') return { layer: 'coast', kind: 'coast' };
  if (t.highway) {
    if (t.highway.startsWith('motorway')) return null; // rule 1
    const cls = ROAD_CLASS[t.highway];
    if (!cls || geometry !== 'line') return null;
    if (named(t, POST_WAR_ROADS)) return null; // rule 4
    return { layer: 'road', kind: cls };
  }
  if (t.railway) {
    if (t.railway === 'rail') {
      if (t.highspeed === 'yes' || /\blgv\b/.test(lower(t.name))) return null; // rule 2
      if (t.service) return { layer: 'rail', kind: 'siding' }; // yards and sidings (Phase 5 targets)
      return { layer: 'rail', kind: 'main' };
    }
    if (['abandoned', 'disused', 'razed'].includes(t.railway) && named(t, RESTORED_RAILWAYS)) return { layer: 'rail', kind: 'main' }; // rule 6
    return null;
  }
  if (geometry === 'line' && ['river', 'canal'].includes(t.waterway)) return { layer: 'river', kind: t.waterway };
  if (geometry === 'area') {
    if (t.natural === 'water' || t.waterway === 'riverbank' || t.landuse === 'reservoir') {
      if (named(t, POST_WAR_WATER)) return null; // rule 5
      return { layer: 'water', kind: t.water ?? 'lake' };
    }
    if (t.landuse === 'forest' || t.natural === 'wood') return { layer: 'forest', kind: 'forest' };
    if (t.landuse === 'residential' || t.landuse === 'industrial' || t.landuse === 'commercial') return { layer: 'town', kind: t.landuse };
  }
  return null;
}
