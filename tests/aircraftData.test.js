// Checks the research record docs/AIRCRAFT_DATA.md: every data row cites a source that exists in
// the source table (or is marked ASSUMPTION), has a valid confidence level, and every estimate
// explains itself. This enforces the Phase 0 exit check "every figure sourced".

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const DOC = fileURLToPath(new URL('../docs/AIRCRAFT_DATA.md', import.meta.url));
const CONFIDENCE_LEVELS = ['high', 'medium', 'estimate'];

/** Split one markdown table row into trimmed cells. */
function cells(line) {
  return line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
}

/** Find every table whose header starts with the given first-column title. */
function tables(text, firstColumn) {
  const found = [];
  const lines = text.split('\n');
  for (let i = 0; i < lines.length; i += 1) {
    if (!lines[i].startsWith('|') || cells(lines[i])[0] !== firstColumn) continue;
    const header = cells(lines[i]);
    const rows = [];
    let j = i + 2; // skip the |---| separator
    while (j < lines.length && lines[j].startsWith('|')) {
      rows.push({ lineNo: j + 1, cols: cells(lines[j]) });
      j += 1;
    }
    found.push({ header, rows });
    i = j;
  }
  return found;
}

const text = readFileSync(DOC, 'utf8');
const sourceIds = new Set(
  tables(text, 'ID').flatMap((t) => t.rows.map((r) => r.cols[0])),
);
const dataTables = tables(text, 'Quantity');
const dataRows = dataTables.flatMap((t) =>
  t.rows.map((r) => ({
    lineNo: r.lineNo,
    quantity: r.cols[t.header.indexOf('Quantity')],
    value: r.cols[t.header.indexOf('SI value')],
    source: r.cols[t.header.indexOf('Source')],
    confidence: r.cols[t.header.indexOf('Confidence')],
    notes: r.cols[t.header.indexOf('Notes')] ?? '',
  })),
);

describe('docs/AIRCRAFT_DATA.md', () => {
  it('has a source table and data tables with the required columns', () => {
    expect(sourceIds.size).toBeGreaterThan(0);
    expect(dataTables.length).toBeGreaterThan(0);
    for (const t of dataTables) {
      for (const col of ['Quantity', 'SI value', 'Original figure', 'Source', 'Confidence', 'Notes']) {
        expect(t.header).toContain(col);
      }
    }
  });

  it('source IDs are unique and numbered S1, S2 …', () => {
    const ids = tables(text, 'ID').flatMap((t) => t.rows.map((r) => r.cols[0]));
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^S\d+$/);
  });

  it.each(dataRows.map((r) => [`line ${r.lineNo}: ${r.quantity}`, r]))('%s is sourced', (_, row) => {
    expect(row.value, 'SI value is empty').not.toBe('');
    expect(CONFIDENCE_LEVELS).toContain(row.confidence);

    const cited = row.source.split(',').map((s) => s.trim()).filter(Boolean);
    expect(cited.length, 'no source given').toBeGreaterThan(0);
    for (const id of cited) {
      if (id === 'ASSUMPTION') continue;
      expect(sourceIds.has(id), `unknown source ${id}`).toBe(true);
    }

    const isEstimate = row.confidence === 'estimate' || cited.includes('ASSUMPTION');
    if (isEstimate) expect(row.notes.length, 'an estimate must give its reason').toBeGreaterThan(10);
    // "high" needs two sources or an original-aircraft museum record, so it may never rest on an assumption.
    if (row.confidence === 'high') expect(cited).not.toContain('ASSUMPTION');
  });
});
