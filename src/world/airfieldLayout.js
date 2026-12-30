// Buildings and equipment at each airfield (Phase 4 part B). The layouts are illustrative, not the
// historical plans (docs/MAP_DATA.md A12): a Luftwaffe field has hangars, a control building and
// earth-walled dispersal pens beside its concrete runway; an Allied landing ground has rows of tents
// beside its track. Both have a windsock. Everything stands on the airfield's level ground
// (airfieldFlats.js), clear of the runway. Positions are runway-local: `along` the runway from its
// centre and `across` it (m, + to the right looking along the runway heading).
// A Luftwaffe field also has concrete taxiways and aprons (concretePads, D54, S64: "Concrete
// taxi-tracks connect the runways with the dispersal areas", aprons at the runway ends): a taxiway
// parallel to the runway on the pens' side, joined to the runway near each end, a short track into
// each pen, an apron near each end and one in front of the hangars. Sizes are illustrative.

import { FLAT } from './airfieldFlats.js';

/** Layout choices (illustrative, not historical data). */
export const LAYOUT = Object.freeze({
  clearance: 40, // m between the runway edge and the nearest building
  hangar: { width: 40, depth: 30, height: 14, count: 3, spacing: 90 },
  control: { width: 16, depth: 10, height: 9 },
  pen: { width: 22, depth: 18, wall: 3, count: 8, spacing: 120 }, // U-shaped earth walls, open to the runway
  tent: { size: 5, rows: 3, perRow: 10, spacing: 9 },
  windsock: { height: 8, inFromEnd: 150 },
  taxiway: { width: 14, gap: 12, inFromEnd: 20 }, // gap: between the runway edge and the taxiway
  endApron: { length: 60, width: 50, inFromEnd: 60 }, // assembly area for about six aircraft (S64)
  hangarApron: { length: 240 },
});

/**
 * The concrete taxiways and aprons of airfield `g` as runway-local rectangles
 * [{ type: 'pad', along, across, length (along the runway), width (across it) }]; none at a landing
 * ground. Their surface is paved for the wheels (airfieldFlats.js).
 */
export function concretePads(g) {
  if (g.side !== 'German') return [];
  const L = LAYOUT;
  const T = L.taxiway;
  const halfW = g.width / 2;
  const near = halfW + L.clearance;
  const side = -1; // the pens' side
  const inner = halfW + T.gap; // inner edge of the parallel taxiway
  const outer = inner + T.width;
  const pads = [];
  const pad = (along, a0, a1, length) => pads.push({ type: 'pad', along, across: side * (a0 + a1) / 2, length, width: a1 - a0 });
  pad(0, inner, outer, g.length - 2 * T.inFromEnd); // the parallel taxiway
  for (const end of [-1, 1]) {
    pad(end * (g.length / 2 - T.inFromEnd - T.width / 2), halfW, inner, T.width); // joins the runway
    const A = L.endApron;
    pad(end * (g.length / 2 - A.inFromEnd), outer, outer + A.width, A.length);
  }
  const p = L.pen;
  for (let k = 0; k < p.count; k += 1) {
    const along = (k - (p.count - 1) / 2) * p.spacing;
    pad(along, outer, near, p.width - 2 * p.wall); // into the pen
    pad(along, near, near + p.depth - p.wall, p.width - 2 * p.wall); // the pen's floor
  }
  // In front of the hangars, on the other side, joined to the runway.
  pads.push({ type: 'pad', along: 0, across: -side * (halfW + near) / 2, length: L.hangarApron.length, width: near - halfW });
  return pads;
}

/** The items at airfield `g` (airfieldFlats.AIRFIELDS entry): [{ type, along, across, ...size }]. */
export function airfieldLayout(g) {
  const L = LAYOUT;
  const halfW = g.width / 2;
  const side = 1; // buildings on the right of the runway heading, pens on the left
  const near = halfW + L.clearance;
  const items = [];
  if (g.side === 'German') {
    const h = L.hangar;
    for (let k = 0; k < h.count; k += 1) {
      const along = (k - (h.count - 1) / 2) * h.spacing;
      items.push({ type: 'hangar', along, across: side * (near + h.depth / 2), width: h.width, depth: h.depth, height: h.height });
    }
    const c = L.control;
    items.push({ type: 'control', along: (h.count / 2) * h.spacing + c.width, across: side * (near + c.depth / 2), width: c.width, depth: c.depth, height: c.height });
    const p = L.pen;
    for (let k = 0; k < p.count; k += 1) {
      const along = (k - (p.count - 1) / 2) * p.spacing;
      items.push({ type: 'pen', along, across: -side * (near + p.depth / 2), width: p.width, depth: p.depth, wall: p.wall });
    }
  } else {
    const t = L.tent;
    for (let r = 0; r < t.rows; r += 1) {
      for (let k = 0; k < t.perRow; k += 1) {
        items.push({ type: 'tent', along: (k - (t.perRow - 1) / 2) * t.spacing, across: side * (near + t.size / 2 + r * t.spacing), size: t.size });
      }
    }
  }
  const w = L.windsock;
  items.push({ type: 'windsock', along: -(g.length / 2 - w.inFromEnd), across: -side * (halfW + L.clearance), height: w.height });
  return items;
}

/** Half the footprint of an item across and along the runway (m), for checks. */
export function footprint(item) {
  if (item.type === 'tent') return { across: item.size / 2, along: item.size / 2 };
  if (item.type === 'windsock') return { across: 1, along: 1 };
  if (item.type === 'pad') return { across: item.width / 2, along: item.length / 2 };
  return { across: item.depth / 2, along: item.width / 2 };
}

/** True if the item stands on the level ground and off the runway (a pad may touch its edge). */
export function itemFits(g, item) {
  const f = footprint(item);
  const halfW = g.width / 2;
  const offRunway = Math.abs(item.across) - f.across > halfW - (item.type === 'pad' ? 1e-6 : 0);
  const onFlat = Math.abs(item.across) + f.across <= halfW + FLAT.sideMargin
    && Math.abs(item.along) + f.along <= g.length / 2 + FLAT.endMargin;
  return offRunway && onFlat;
}
