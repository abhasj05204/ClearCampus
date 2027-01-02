import { describe, it, expect } from 'vitest';
import { loadBundle } from '../../scripts/catalog/bundle.mjs';
import { parseCsv } from '../../scripts/catalog/csv.mjs';
import { canonical, deterministicId } from '../../scripts/catalog/canonical.mjs';
import { validateRows, order } from '../../scripts/catalog/schema.mjs';
import { verifyRelationships } from '../../scripts/catalog/relationships.mjs';
describe('frozen academic catalog', () => {
  const b = loadBundle();
  it('reconciles all 506 strict and 954 preserved review entries', () => {
    expect(b.total).toBe(506);
    expect(b.quarantine).toHaveLength(954);
    expect(b.references).toBe(1503);
    expect(
      b.quarantine.filter((r) => r.category === 'CONFLICT' && r.payload.status === 'OPEN'),
    ).toHaveLength(13);
    expect(
      b.quarantine.filter((r) => r.category === 'CONFLICT' && r.payload.status !== 'OPEN'),
    ).toHaveLength(5);
  });
  it('proves typed JSON and CSV parity', () => expect(loadBundle({ format: 'csv' })).toEqual(b));
  it('rejects duplicate identifiers and unverified facts', () => {
    const rows = b.data.colleges;
    expect(() => validateRows('colleges', [rows[0], rows[0]])).toThrow(/Duplicate/);
    expect(() =>
      validateRows('colleges', [{ ...rows[0], verification_status: 'UNVERIFIED' }]),
    ).toThrow(/Non-strict/);
  });
  it('rejects unresolved foreign keys', () => {
    const copy = structuredClone(b.data);
    copy.districts[0].state_id = 'a981d152-593b-45be-a7bc-083ac719fb5e';
    expect(() => verifyRelationships(copy)).toThrow(/Missing reference/);
  });
  it('keeps unspecified data null and does not invent enrolments', () => {
    expect(b.data.college_programs.filter((r) => r.department_id === null)).toHaveLength(143);
    expect(b.data.college_programs.filter((r) => r.term_system === 'UNSPECIFIED')).toHaveLength(73);
    expect(order).not.toContain('tenants');
    expect(order).not.toContain('users');
  });
  it('handles quoted CSV and stable canonical identifiers', () => {
    expect(parseCsv('a,b\r\n"multi\nline","a""b"\r\n')).toEqual([{ a: 'multi\nline', b: 'a"b' }]);
    expect(() => parseCsv('a,b\r\n"broken')).toThrow();
    expect(canonical({ b: 1, a: null })).toEqual(canonical({ a: null, b: 1 }));
    expect(deterministicId('6ba7b810-9dad-11d1-80b4-00c04fd430c8', 'www.example.com')).toBe(
      '2ed6657d-e927-568b-95e1-2665a8aea6a2',
    );
  });
});
