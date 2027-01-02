// Dry-run planner: never invent institutional identities or write operational data.
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === 'object')
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((k) => [k, canonical(value[k])]),
    );
  return value;
}
const hash = (value) =>
  createHash('sha256')
    .update(JSON.stringify(canonical(value)))
    .digest('hex');

export function planLegacyCrosswalk(rows, approvedMappings = new Map()) {
  const seen = new Set();
  const entries = rows.map(({ table, key, payload }) => {
    assert(typeof table === 'string' && /^[a-z_][a-z0-9_]*$/.test(table));
    assert(typeof key === 'string' && key.length > 0);
    const identity = JSON.stringify([table, key]);
    assert(!seen.has(identity), 'Duplicate legacy source key');
    seen.add(identity);
    const mapping = approvedMappings.get(identity);
    const archive = table === 'clearance_records'; // isolated demo archive per F03
    if (mapping && !archive) {
      assert(/^[a-z_][a-z0-9_]*$/.test(mapping.target_table));
      assert(
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(mapping.target_id),
      );
    }
    return {
      legacy_table: table,
      legacy_key: key,
      row_hash: hash(payload),
      state: archive ? 'ARCHIVED' : mapping ? 'MAPPED' : 'QUARANTINED',
      target_table: !archive && mapping ? mapping.target_table : null,
      target_id: !archive && mapping ? mapping.target_id : null,
      reason: archive
        ? 'Isolated legacy demo'
        : mapping
          ? 'Explicit approved crosswalk'
          : 'Requires reviewed mapping',
    };
  });
  for (const k of approvedMappings.keys()) assert(seen.has(k), 'Mapping references missing source');
  const counts = { MAPPED: 0, QUARANTINED: 0, ARCHIVED: 0 };
  for (const e of entries) counts[e.state]++;
  assert(Object.values(counts).reduce((a, b) => a + b, 0) === rows.length);
  return { source_hash: hash(rows), counts, entries };
}
