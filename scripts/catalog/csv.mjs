// RFC 4180 quoted fields, escaped quotes and embedded newlines. Reject malformed CSV.
export function parseCsv(input) {
  const records = [];
  let row = [],
    field = '',
    quoted = false,
    closed = false;
  const push = () => {
    row.push(field);
    field = '';
    closed = false;
  };
  const end = () => {
    push();
    records.push(row);
    row = [];
  };
  for (let i = 0; i < input.length; i++) {
    const c = input[i];
    if (quoted) {
      if (c === '"' && input[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') {
        quoted = false;
        closed = true;
      } else field += c;
    } else if (c === ',') push();
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && input[i + 1] === '\n') i++;
      end();
    } else if (c === '"' && field === '' && !closed) quoted = true;
    else {
      if (closed || c === '"') throw new Error('Malformed CSV quote');
      field += c;
    }
  }
  if (quoted) throw new Error('Unclosed CSV field');
  if (row.length || field || closed) end();
  const header = records.shift();
  if (!header || new Set(header).size !== header.length) throw new Error('Invalid CSV header');
  return records.map((cells) => {
    if (cells.length !== header.length) throw new Error('Invalid CSV column count');
    return Object.fromEntries(header.map((name, i) => [name, cells[i]]));
  });
}
export function normalizeCsv(row, columns) {
  if (Object.keys(row).length !== columns.length || columns.some((c) => !(c.name in row)))
    throw new Error('CSV schema mismatch');
  return Object.fromEntries(
    columns.map((c) => {
      const v = row[c.name];
      if (v === '' && c.nullable) return [c.name, null];
      if (c.type === 'boolean') {
        if (!/^(true|false)$/i.test(v)) throw new Error('Invalid CSV boolean');
        return [c.name, v.toLowerCase() === 'true'];
      }
      if (c.type === 'integer') {
        if (!/^-?\d+$/.test(v)) throw new Error('Invalid CSV integer');
        return [c.name, Number(v)];
      }
      return [c.name, v];
    }),
  );
}
