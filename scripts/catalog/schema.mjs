import { z } from 'zod';
import { readFileSync } from 'node:fs';
import { canonical } from './canonical.mjs';
export const baselineManifest = JSON.parse(
  readFileSync(new URL('../../datasets/v1.5/seed/manifest.json', import.meta.url), 'utf8'),
);
export const order = Object.freeze(baselineManifest.import_order);
export const schema = baselineManifest.schema;
const scalar = {
  uuid: z.uuid(),
  text: z.string(),
  integer: z.number().int().safe(),
  boolean: z.boolean(),
  date: z.iso.date(),
};
export const rowSchemas = Object.fromEntries(
  order.map((table) => [
    table,
    z.strictObject(
      Object.fromEntries(
        schema[table].map((col) => [
          col.name,
          col.nullable ? scalar[col.type].nullable() : scalar[col.type],
        ]),
      ),
    ),
  ]),
);
export function validateManifest(m) {
  z.strictObject({
    release: z.string().regex(/^\d+\.\d+(?:\.\d+)?$/),
    target_session: z.string().min(1),
    counts: z.record(z.string(), z.number().int().nonnegative()),
    import_order: z.array(z.string()),
    schema: z.record(z.string(), z.array(z.unknown())),
    notes: z.string(),
  }).parse(m);
  if (
    canonical(m.schema) !== canonical(schema) ||
    canonical(m.import_order) !== canonical(order) ||
    canonical(Object.keys(m.counts).sort()) !== canonical([...order].sort())
  )
    throw new Error('Manifest does not match approved catalog schema');
}
export function validateRows(table, rows) {
  const parsed = z.array(rowSchemas[table]).parse(rows);
  const keys = new Set();
  for (const r of parsed) {
    if (keys.has(r.id)) throw new Error('Duplicate ' + table + ' ID ' + r.id);
    keys.add(r.id);
    if (table === 'data_sources' && (!r.official || !/^https?:\/\//i.test(r.url)))
      throw new Error('Non-official or invalid source');
    if (
      'verification_status' in r &&
      r.verification_status !== (table === 'college_groups' ? 'PARTIALLY_VERIFIED' : 'VERIFIED')
    )
      throw new Error('Non-strict ' + table + ' row');
    if (['universities', 'colleges'].includes(table) && r.status !== 'ACTIVE')
      throw new Error('Non-active directory row');
    if (table === 'college_programs' && r.program_status !== 'OFFERED_CATALOG')
      throw new Error('Non-verified program observation');
  }
  return parsed;
}
