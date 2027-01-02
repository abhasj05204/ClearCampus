import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { canonical, sha256, rowHash } from './canonical.mjs';
import { parseCsv, normalizeCsv } from './csv.mjs';
import { order, schema, validateManifest, validateRows } from './schema.mjs';
import { verifyRelationships } from './relationships.mjs';
import { quarantineFiles, quarantineRows } from './quarantine.mjs';
const root = resolve(import.meta.dirname, '../..');
const pins = JSON.parse(readFileSync(resolve(root, 'docs/f04/dataset-file-hashes.json'), 'utf8'));
const baseline = JSON.parse(readFileSync(resolve(root, 'docs/f04/baseline.json'), 'utf8'));
const read = (file, expected) => {
  const blob = readFileSync(file);
  if (!expected || sha256(blob) !== expected) throw new Error('Checksum mismatch: ' + file);
  return new TextDecoder('utf-8', { fatal: true }).decode(blob);
};
export function loadBundle({
  directory = resolve(root, 'datasets/v1.5/seed'),
  format = 'json',
  checksumFile,
  checksumSha,
  archiveSha,
  archiveFile,
} = {}) {
  const frozen = !checksumFile;
  const checks = frozen ? pins : JSON.parse(read(checksumFile, checksumSha));
  const get = (filename) =>
    read(
      resolve(directory, filename),
      checks[frozen ? 'datasets/v1.5/seed/' + filename : filename],
    );
  const manifest = JSON.parse(get('manifest.json'));
  validateManifest(manifest);
  if (frozen && manifest.release !== '1.5') throw new Error('Invalid frozen release');
  const data = {};
  for (const table of order) {
    const json = validateRows(table, JSON.parse(get(table + '.json')));
    const csv = validateRows(
      table,
      parseCsv(get(table + '.csv')).map((r) => normalizeCsv(r, schema[table])),
    );
    if (canonical(json) !== canonical(csv)) throw new Error('CSV/JSON parity mismatch: ' + table);
    data[table] = format === 'csv' ? csv : json;
    if (data[table].length !== manifest.counts[table]) throw new Error('Manifest count mismatch');
  }
  const references = verifyRelationships(data);
  const quarantine = Object.keys(quarantineFiles).flatMap((file) => {
    const name = file + '.json';
    const path = frozen
      ? resolve(root, 'datasets/quarantine', name)
      : resolve(directory, 'quarantine', name);
    return quarantineRows(
      file,
      JSON.parse(read(path, checks[frozen ? 'datasets/quarantine/' + name : 'quarantine/' + name])),
    );
  });
  if (
    frozen &&
    (order.reduce((n, t) => n + data[t].length, 0) !== 506 || quarantine.length !== 954)
  )
    throw new Error('Frozen baseline count mismatch');
  const archive = frozen
    ? baseline.research_and_seed_sha256['ClearCampus_Phase1_Research_Package_v1.5.zip']
    : archiveSha;
  if (!/^[a-f0-9]{64}$/.test(archive ?? '')) throw new Error('Explicit archive checksum required');
  if (!frozen && (!archiveFile || sha256(readFileSync(archiveFile)) !== archive))
    throw new Error('Incremental research archive checksum mismatch');
  if (frozen) {
    const zip = resolve(root, 'datasets/v1.5/ClearCampus_Verified_Seed_v1.5.zip');
    if (
      sha256(readFileSync(zip)) !==
      baseline.research_and_seed_sha256['ClearCampus_Verified_Seed_v1.5.zip']
    )
      throw new Error('Frozen archive mismatch');
  }
  const seedSha = rowHash({ manifest, data, quarantine, archive });
  return {
    manifest,
    data,
    quarantine,
    archiveSha: archive,
    seedSha,
    references,
    counts: manifest.counts,
    total: order.reduce((n, t) => n + data[t].length, 0),
  };
}
