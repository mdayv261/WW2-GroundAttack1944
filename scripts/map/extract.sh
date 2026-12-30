#!/bin/sh
# Map pipeline step 2: clip each OpenStreetMap extract to the game area, keep only the features the
# game uses, merge them and export GeoJSON (one feature per line) for scripts/map/build.mjs.
# Needs osmium-tool (Homebrew, D22). Reads data/raw/osm/, writes data/raw/work/ (both git-ignored).
# Motorways, high-speed lines and post-war roads are kept here and removed by the 1944 rules in
# src/world/corrections1944.js, so the rules stay visible and tested. Runways are kept only to read
# the modern runway headings at the wartime airfields (docs/MAP_DATA.md); they are not drawn.
# Churches (places of worship and church buildings) give the villages their spires, and railway
# stations and halts their station buildings (Phase 4 part B).
set -eu
cd "$(dirname "$0")/../.."
RAW=data/raw
OUT=$RAW/work
BBOX=-1.0,47.0,4.5,50.2
mkdir -p "$OUT"

# Clipping and merging take a while; set SKIP_CLIP=1 to reuse data/raw/work/area.osm.pbf.
if [ -z "${SKIP_CLIP:-}" ] || [ ! -f "$OUT/area.osm.pbf" ]; then
for f in "$RAW"/osm/*.osm.pbf; do
  name=$(basename "$f" .osm.pbf)
  echo "clip $name"
  osmium extract --bbox "$BBOX" --strategy=complete_ways --overwrite -o "$OUT/$name-area.osm.pbf" "$f"
done

echo "merge"
osmium merge --overwrite -o "$OUT/area.osm.pbf" "$OUT"/*-area.osm.pbf
fi

echo "filter"
osmium tags-filter --overwrite -o "$OUT/filtered.osm.pbf" "$OUT/area.osm.pbf" \
  w/highway=motorway,motorway_link,trunk,primary,secondary,tertiary \
  w/railway=rail,abandoned,disused,razed \
  w/waterway=river,canal,riverbank \
  nwr/natural=water,coastline,wood \
  nwr/landuse=forest,residential,industrial,commercial,reservoir \
  n/place=city,town,village \
  nwr/amenity=place_of_worship \
  nwr/building=church,cathedral \
  n/railway=station,halt \
  w/aeroway=runway

echo "export"
osmium export --overwrite -f geojsonseq -o "$OUT/features.geojsonseq" "$OUT/filtered.osm.pbf"
ls -l "$OUT/features.geojsonseq"
