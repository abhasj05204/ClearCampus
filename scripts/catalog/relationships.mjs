import { order, schema } from './schema.mjs';
export function verifyRelationships(data) {
  const index = Object.fromEntries(order.map((t) => [t, new Map(data[t].map((r) => [r.id, r]))]));
  let checked = 0;
  for (const table of order)
    for (const row of data[table]) {
      for (const col of schema[table]) {
        if (col.foreign_key && row[col.name] !== null) {
          if (!index[col.foreign_key].has(row[col.name]))
            throw new Error('Missing reference ' + table + '.' + col.name + ' for ' + row.id);
          checked++;
        }
      }
      if (table === 'college_programs') {
        const a = index.college_affiliations.get(row.affiliation_id);
        if (a && (a.college_id !== row.college_id || a.university_id !== row.university_id))
          throw new Error('Affiliation scope mismatch');
        const d = index.departments.get(row.department_id);
        if (d && d.college_id !== row.college_id) throw new Error('Department scope mismatch');
      }
    }
  return checked;
}
