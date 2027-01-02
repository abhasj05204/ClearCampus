import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
const j = (p) => JSON.parse(readFileSync(p, 'utf8'));
const sha = (p) => createHash('sha256').update(readFileSync(p)).digest('hex');
const b = j('docs/f04/baseline.json'),
  s = j('datasets/v1.5/seed/manifest.json');
assert.equal(
  sha(
    'datasets/v1.5/' +
      Object.keys(b.research_and_seed_sha256).find((n) => n.includes('Verified_Seed')),
  ),
  b.research_and_seed_sha256['ClearCampus_Verified_Seed_v1.5.zip'],
);
assert.equal(sha('docs/architecture/' + b.F03_package.name), b.F03_package.sha256);
assert.equal(sha('docs/f02/' + b.F02_package.name), b.F02_package.sha256);
for (const [file, hash] of Object.entries(j('docs/f04/dataset-file-hashes.json')))
  assert.equal(sha(file), hash, 'changed frozen dataset: ' + file);
let rows = 0;
const data = Object.fromEntries(
  Object.entries(s.counts).map(([table, n]) => {
    const a = j('datasets/v1.5/seed/' + table + '.json');
    assert.equal(a.length, n);
    assert.equal(new Set(a.map((r) => r.id)).size, n);
    rows += n;
    return [table, a];
  }),
);
assert.equal(rows, 506);
assert.equal(Object.keys(data).length, 12);
const ids = Object.fromEntries(
  Object.entries(data).map(([t, records]) => [t, new Set(records.map((r) => r.id))]),
);
for (const [t, records] of Object.entries(data))
  for (const col of s.schema[t])
    if (col.foreign_key) {
      const target = String(col.foreign_key).split('.')[0];
      if (ids[target])
        for (const r of records)
          if (r[col.name] != null) assert(ids[target].has(r[col.name]), t + '.' + col.name);
    }
assert.equal(j('datasets/quarantine/programs_review_only.json').length, 724);
assert.equal(j('datasets/quarantine/institutions_review_only.json').length, 53);
assert.equal(j('datasets/quarantine/research_gaps.json').length, 151);
assert.equal(
  j('datasets/quarantine/conflicting_records.json').filter((r) => r.status === 'OPEN').length,
  13,
);
assert.equal(j('datasets/quarantine/v15_unresolved_statuses.json').length, 8);
// Preserve V2 exact bytes when repository history is available (CI uses fetch-depth: 0).
const tracked = execFileSync(
  'git',
  ['ls-tree', '-r', '--name-only', '-z', b.repo_frozen_revision],
  { encoding: 'utf8' },
)
  .split('\0')
  .filter(Boolean);
for (const f of tracked) {
  assert(existsSync('legacy/v2/' + f), 'missing original ' + f);
  const original = execFileSync('git', ['show', b.repo_frozen_revision + ':' + f]);
  assert(readFileSync('legacy/v2/' + f).equals(original), 'changed original ' + f);
}
console.log(
  'PASS: 3 frozen archive hashes; 506 strict rows / 12 tables; review partitions; ' +
    tracked.length +
    ' original V2 files byte-identical.',
);
