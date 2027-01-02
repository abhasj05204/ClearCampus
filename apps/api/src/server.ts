import { readApiEnv } from '@clearcampus/validation';
import {
  createDatabaseProbe,
  createCatalogRepository,
  createIdentityDatabase,
} from '@clearcampus/database';
import { createApp } from './app.js';
import { AuthService } from './security/service.js';
import { createMailTransport } from './security/mail.js';

// Optional local env file loaded before validation. Production injects secrets via environment.
try {
  process.loadEnvFile();
} catch (error) {
  if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
}
let config;
try {
  config = readApiEnv(process.env);
} catch (error) {
  console.error(error instanceof Error ? error.message : 'Invalid API configuration');
  process.exit(1);
}
const db = createDatabaseProbe(config.DATABASE_URL);
const catalog = config.CATALOG_DATABASE_URL
  ? createCatalogRepository(config.CATALOG_DATABASE_URL)
  : undefined;
const identity = config.IDENTITY_DATABASE_URL
  ? createIdentityDatabase(config.IDENTITY_DATABASE_URL)
  : undefined;
const auth = identity
  ? new AuthService(
      identity,
      createMailTransport(config.AUTH_MAIL_ENDPOINT!, config.AUTH_MAIL_KEY!),
      Buffer.from(config.AUTH_MFA_KEY!, 'hex'),
    )
  : undefined;
const app = createApp(config, db, catalog, auth);
const server = app.listen(config.PORT, config.HOST, () =>
  console.log(
    JSON.stringify({ service: 'clearcampus-api', status: 'listening', port: config.PORT }),
  ),
);
server.requestTimeout = 15_000;
server.headersTimeout = 10_000;
function stop() {
  const timer = setTimeout(() => process.exit(1), 8000);
  timer.unref();
  server.close(() => {
    void Promise.all([db.close(), catalog?.close(), identity?.close()]).finally(() => {
      clearTimeout(timer);
      process.exit(0);
    });
  });
}
process.once('SIGTERM', stop);
process.once('SIGINT', stop);
