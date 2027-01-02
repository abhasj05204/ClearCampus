import { parseArgs } from 'node:util';
import { loadBundle } from './catalog/bundle.mjs';
import { stageCatalog, publishCatalog, reviewCatalogItem } from './catalog/import.mjs';
const {
  values: args,
  positionals: [command, ...extra],
} = parseArgs({
  allowPositionals: true,
  options: {
    directory: { type: 'string' },
    format: { type: 'string', default: 'json' },
    'checksum-file': { type: 'string' },
    'checksum-sha': { type: 'string' },
    'archive-sha': { type: 'string' },
    'archive-file': { type: 'string' },
    actor: { type: 'string' },
    item: { type: 'string' },
    version: { type: 'string' },
    state: { type: 'string' },
    evidence: { type: 'string' },
    reason: { type: 'string' },
  },
});
try {
  if (
    extra.length ||
    !['dry-run', 'stage', 'stage-authenticated', 'publish', 'review'].includes(command) ||
    !['json', 'csv'].includes(args.format)
  )
    throw new Error('Use dry-run | stage | stage-authenticated | publish | review');
  if (command === 'review') {
    console.log(
      JSON.stringify(
        {
          version: await reviewCatalogItem(
            process.env.CATALOG_PUBLISHER_URL,
            args.actor,
            args.item,
            Number(args.version),
            args.state,
            args.evidence,
            args.reason,
          ),
        },
        null,
        2,
      ),
    );
  } else {
    const bundle = loadBundle({
      directory: args.directory,
      format: args.format,
      checksumFile: args['checksum-file'],
      checksumSha: args['checksum-sha'],
      archiveSha: args['archive-sha'],
      archiveFile: args['archive-file'],
    });
    const report =
      command === 'stage-authenticated'
        ? await stageCatalog(process.env.CATALOG_STAGER_URL, bundle, {
            sessionToken: process.env.CATALOG_SESSION_TOKEN,
            grantId: process.env.CATALOG_ACTING_GRANT,
          })
        : command === 'stage'
          ? await stageCatalog(process.env.CATALOG_STAGER_URL, bundle, args.actor)
          : command === 'publish'
            ? await publishCatalog(process.env.CATALOG_PUBLISHER_URL, bundle, args.actor)
            : {
                version: bundle.manifest.release,
                total: bundle.total,
                counts: bundle.counts,
                quarantine: bundle.quarantine.length,
                references: bundle.references,
                seedSha256: bundle.seedSha,
                archiveSha256: bundle.archiveSha,
                mode: 'dry-run',
              };
    console.log(JSON.stringify(report, null, 2));
  }
} catch (error) {
  // Do not log connection strings or database driver details.
  console.error(
    'Catalog operation failed:',
    error.code ?? (error.message?.includes('://') ? 'redacted' : error.message),
  );
  process.exitCode = 1;
}
