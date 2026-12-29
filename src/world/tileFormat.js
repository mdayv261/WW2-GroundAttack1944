// The streamed world's tile file (D43): one file per 10 × 10 km tile, deflate-compressed, holding
//   - a header: format version, tile column and row;
//   - the features (roads, railways, rivers, towns) as JSON, points relative to the tile's
//     north-west corner in whole metres;
//   - elevation: ELEV_N × ELEV_N heights (m, Int16) at ELEV_STEP spacing, edges shared with neighbours;
//   - land cover: COVER_N × COVER_N cells (Uint8, COVER codes) of COVER_STEP metres.
// encodeTile (map pipeline, Node) and decodeTile (game, browser) work on the uncompressed bytes.

import { TILE_SIZE } from './geo.js';

export const FORMAT_VERSION = 1;
export const ELEV_STEP = 100; // m
export const ELEV_N = TILE_SIZE / ELEV_STEP + 1; // 101 posts, edges shared
export const COVER_STEP = 100; // m
export const COVER_N = TILE_SIZE / COVER_STEP; // 100 cells
/** Land-cover codes. */
export const COVER = Object.freeze({ FIELD: 0, FOREST: 1, WATER: 2, TOWN: 3, SEA: 4 });

const HEADER_BYTES = 12; // version, i, j (Uint16 each, padded) and JSON length (Uint32)

/** Bytes for a tile. features: plain object; elevation: Int16Array(ELEV_N²); cover: Uint8Array(COVER_N²). */
export function encodeTile(i, j, features, elevation, cover) {
  const json = new TextEncoder().encode(JSON.stringify(features));
  const pad = (4 - (json.length % 4)) % 4; // keep the Int16 grid aligned
  const size = HEADER_BYTES + json.length + pad + elevation.byteLength + cover.byteLength;
  const buf = new ArrayBuffer(size);
  const view = new DataView(buf);
  view.setUint16(0, FORMAT_VERSION, true);
  view.setUint16(2, i, true);
  view.setUint16(4, j, true);
  view.setUint32(8, json.length + pad, true);
  new Uint8Array(buf, HEADER_BYTES, json.length).set(json);
  const e0 = HEADER_BYTES + json.length + pad;
  new Int16Array(buf, e0, elevation.length).set(elevation);
  new Uint8Array(buf, e0 + elevation.byteLength, cover.length).set(cover);
  return new Uint8Array(buf);
}

/** Read a tile's (uncompressed) bytes. Returns { i, j, features, elevation, cover }. */
export function decodeTile(bytes) {
  const buf = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  const view = new DataView(buf);
  if (view.getUint16(0, true) !== FORMAT_VERSION) throw new Error('unknown tile format');
  const jsonBytes = view.getUint32(8, true);
  const text = new TextDecoder().decode(new Uint8Array(buf, HEADER_BYTES, jsonBytes)).replace(/\0+$/, '').trimEnd();
  const e0 = HEADER_BYTES + jsonBytes;
  return {
    i: view.getUint16(2, true),
    j: view.getUint16(4, true),
    features: JSON.parse(text),
    elevation: new Int16Array(buf, e0, ELEV_N * ELEV_N),
    cover: new Uint8Array(buf, e0 + ELEV_N * ELEV_N * 2, COVER_N * COVER_N),
  };
}

/** Published file name of tile (i, j). */
export const tileFile = (i, j) => `tiles/${i}_${j}.bin`;
