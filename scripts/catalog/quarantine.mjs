import { rowHash } from './canonical.mjs';
export const quarantineFiles = {
  programs_review_only: 'PROGRAM_REVIEW',
  institutions_review_only: 'INSTITUTION_REVIEW',
  research_gaps: 'GAP',
  conflicting_records: 'CONFLICT',
  v15_unresolved_statuses: 'UNKNOWN_STATUS',
};
export function quarantineRows(file, rows) {
  if (!Array.isArray(rows)) throw new Error('Invalid quarantine array');
  const keys = new Set();
  return rows.map((row) => {
    if (!row || typeof row !== 'object' || Array.isArray(row))
      throw new Error('Invalid quarantine row');
    const key = String(row.id ?? row.college_id ?? rowHash(row));
    if (keys.has(key)) throw new Error('Duplicate quarantine identity ' + file + '/' + key);
    keys.add(key);
    return {
      category: quarantineFiles[file],
      source_key: key,
      reason: String(
        row.reason ??
          row.issue ??
          row.description ??
          row.disposition ??
          'Review only; not approved for onboarding',
      ),
      payload: row,
    };
  });
}
