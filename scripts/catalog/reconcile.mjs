import { order } from './schema.mjs';
import { canonical, rowHash } from './canonical.mjs';
export async function reconcileStage(db, release, bundle) {
  if (release.seed_sha256 !== bundle.seedSha || release.archive_sha256 !== bundle.archiveSha)
    throw new Error('Release version collision');
  const { rows: staged } = await db.query(
    'SELECT source_table,source_key,payload,row_sha256,disposition FROM catalog_release_records WHERE release_id=$1',
    [release.id],
  );
  const expected = order.flatMap((t) =>
    bundle.data[t].map((r) => ({
      source_table: t,
      source_key: r.id,
      payload: r,
      row_sha256: rowHash(r),
      disposition: 'STRICT',
    })),
  );
  const sort = (rows) =>
    [...rows].sort((a, b) =>
      (a.source_table + '/' + a.source_key).localeCompare(b.source_table + '/' + b.source_key),
    );
  if (canonical(sort(staged)) !== canonical(sort(expected)))
    throw new Error('Staged strict row parity failure');
  const { rows: review } = await db.query(
    'SELECT category,source_key,reason,payload FROM catalog_review_items WHERE release_id=$1',
    [release.id],
  );
  const reviewSort = (rows) =>
    [...rows].sort((a, b) =>
      (a.category + '/' + a.source_key).localeCompare(b.category + '/' + b.source_key),
    );
  if (canonical(reviewSort(review)) !== canonical(reviewSort(bundle.quarantine)))
    throw new Error('Quarantine snapshot parity failure');
  return {
    version: bundle.manifest.release,
    strict: expected.length,
    quarantine: review.length,
    references: bundle.references,
    seedSha256: bundle.seedSha,
    counts: bundle.counts,
  };
}
