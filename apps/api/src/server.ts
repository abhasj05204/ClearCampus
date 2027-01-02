import { readApiEnv } from '@clearcampus/validation';
import { createDatabaseProbe } from '@clearcampus/database';
import { createApp } from './app.js';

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
const app = createApp(config, db);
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
    void db.close().finally(() => {
      clearTimeout(timer);
      process.exit(0);
    });
  });
}
process.once('SIGTERM', stop);
process.once('SIGINT', stop);
