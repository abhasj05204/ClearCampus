import { createHash } from 'node:crypto';

export function canonical(value) {
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  if (value !== null && typeof value === 'object')
    return (
      '{' +
      Object.keys(value)
        .sort()
        .map((key) => JSON.stringify(key) + ':' + canonical(value[key]))
        .join(',') +
      '}'
    );
  return JSON.stringify(value);
}
export const sha256 = (data) => createHash('sha256').update(data).digest('hex');
export const rowHash = (row) => sha256(canonical(row));
// Baseline UUIDv5s are authoritative; future stable source identities may use this namespace.
export function deterministicId(namespace, key) {
  const raw = createHash('sha1')
    .update(Buffer.from(namespace.replaceAll('-', ''), 'hex'))
    .update(key)
    .digest();
  raw[6] = (raw[6] & 15) | 80;
  raw[8] = (raw[8] & 63) | 128;
  const hex = raw.subarray(0, 16).toString('hex');
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20),
  ].join('-');
}
