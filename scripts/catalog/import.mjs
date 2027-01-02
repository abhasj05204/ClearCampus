import { z } from 'zod';
import { createHash } from 'node:crypto';
import { order } from './schema.mjs';
import { rowHash } from './canonical.mjs';
import { catalogTransaction } from './transaction.mjs';
import { reconcileStage } from './reconcile.mjs';
export async function stageCatalog(url, bundle, actor) {
  const authenticated = typeof actor === 'object' && actor !== null;
  if (authenticated) {
    z.uuid().parse(actor.grantId);
    z.string()
      .regex(/^[A-Za-z0-9_-]{43}$/)
      .parse(actor.sessionToken);
  } else z.uuid().parse(actor);
  return catalogTransaction(url, 'cc_catalog_maintainer', async (db) => {
    if (authenticated) {
      const {
        rows: [resolved],
      } = await db.query('SELECT auth_private.stage_actor($1,$2) AS actor', [
        createHash('sha256').update(actor.sessionToken).digest('hex'),
        actor.grantId,
      ]);
      actor = resolved.actor;
    } else await db.query('SELECT cc_catalog_assert_actor($1)', [actor]);
    const {
      rows: [known],
    } = await db.query('SELECT * FROM catalog_releases WHERE version=$1', [
      bundle.manifest.release,
    ]);
    if (known)
      return { ...(await reconcileStage(db, known, bundle)), state: known.state, idempotent: true };
    const {
      rows: [release],
    } = await db.query(
      "INSERT INTO catalog_releases(version,archive_sha256,seed_sha256,manifest,state) VALUES($1,$2,$3,$4,'STAGED') RETURNING *",
      [
        bundle.manifest.release,
        bundle.archiveSha,
        bundle.seedSha,
        { ...bundle.manifest, stagedBy: actor },
      ],
    );
    for (const table of order)
      for (const row of bundle.data[table]) {
        await db.query(
          "INSERT INTO catalog_release_records(release_id,source_table,source_key,payload,row_sha256,disposition) VALUES($1,$2,$3,$4,$5,'STRICT')",
          [release.id, table, row.id, row, rowHash(row)],
        );
      }
    for (const r of bundle.quarantine) {
      const state = r.category === 'CONFLICT' && r.payload.status !== 'OPEN' ? 'RESOLVED' : 'OPEN';
      await db.query(
        'INSERT INTO catalog_review_items(release_id,category,source_key,reason,payload,state) VALUES($1,$2,$3,$4,$5,$6)',
        [release.id, r.category, r.source_key, r.reason, r.payload, state],
      );
    }
    return { ...(await reconcileStage(db, release, bundle)), state: 'STAGED', idempotent: false };
  });
}
export async function publishCatalog(url, bundle, actor) {
  z.uuid().parse(actor);
  return catalogTransaction(url, 'cc_catalog_publisher', async (db) => {
    const {
      rows: [release],
    } = await db.query('SELECT * FROM catalog_releases WHERE version=$1', [
      bundle.manifest.release,
    ]);
    if (!release) throw new Error('Release must be staged first');
    const report = await reconcileStage(db, release, bundle);
    const {
      rows: [result],
    } = await db.query('SELECT cc_publish_catalog($1,$2,$3) AS processed', [
      bundle.manifest.release,
      bundle.seedSha,
      actor,
    ]);
    return {
      ...report,
      state: 'APPROVED',
      processed: result.processed,
      idempotent: result.processed === 0,
    };
  });
}
export async function reviewCatalogItem(url, actor, item, version, state, evidence, reason) {
  return catalogTransaction(url, 'cc_catalog_publisher', async (db) => {
    const {
      rows: [r],
    } = await db.query('SELECT cc_review_catalog_item($1,$2,$3,$4,$5,$6) AS version', [
      item,
      version,
      actor,
      state,
      evidence,
      reason,
    ]);
    return r.version;
  });
}
