import { describe, test, expect } from 'vitest';
import { planLegacyCrosswalk } from '../../scripts/legacy-crosswalk.mjs';
const rows = [
  { table: 'people', key: 'one', payload: { synthetic: true } },
  { table: 'classes', key: 'two', payload: { synthetic: true } },
  { table: 'clearance_records', key: 'demo', payload: { synthetic: true } },
];
describe('legacy crosswalk planner', () => {
  test('reconciles mapped, quarantine and archived rows deterministically', () => {
    const m = new Map([
      [
        JSON.stringify(['people', 'one']),
        { target_table: 'members', target_id: '11111111-1111-4111-8111-111111111111' },
      ],
    ]);
    const p = planLegacyCrosswalk(rows, m);
    expect(p.counts).toEqual({ MAPPED: 1, QUARANTINED: 1, ARCHIVED: 1 });
    expect(planLegacyCrosswalk(rows, m)).toEqual(p);
    expect(p.entries[1].target_id).toBeNull();
    expect(p.entries[2].state).toBe('ARCHIVED');
  });
  test('rejects duplicate, missing or invalid approved mapping', () => {
    expect(() => planLegacyCrosswalk([...rows, rows[0]])).toThrow();
    expect(() => planLegacyCrosswalk(rows, new Map([['missing', {}]]))).toThrow();
  });
});
