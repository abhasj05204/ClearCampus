import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const [tool, ...args] = process.argv.slice(2);
const entries = {
  turbo: 'turbo/bin/turbo',
  next: 'next/dist/bin/next',
  prisma: 'prisma/build/index.js',
};
if (!Object.hasOwn(entries, tool)) throw Error('Unsupported tooling command');
const env = {
  ...process.env,
  NEXT_TELEMETRY_DISABLED: '1',
  TURBO_TELEMETRY_DISABLED: '1',
  CHECKPOINT_DISABLE: '1',
  PRISMA_HIDE_UPDATE_MESSAGE: '1',
};
const child = spawn(process.execPath, [require.resolve(entries[tool]), ...args], {
  stdio: 'inherit',
  env,
});
child.on('exit', (code, signal) => {
  process.exitCode = code ?? (signal ? 1 : 0);
});
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => child.kill(signal));
