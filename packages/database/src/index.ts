import { PrismaClient } from './generated/prisma/client.js';
import { PrismaPg } from '@prisma/adapter-pg';
export type DatabaseProbe = { check(): Promise<boolean>; close(): Promise<void> };
export function createDatabaseProbe(url?: string): DatabaseProbe {
  // Lazy instantiation: liveness and builds work without a database, readiness does not.
  let client: PrismaClient | undefined;
  return {
    async check() {
      if (!url) return false;
      try {
        client ??= new PrismaClient({
          adapter: new PrismaPg({ connectionString: url, connectionTimeoutMillis: 3000, max: 4 }),
        });
        const rows = await client.$queryRaw<
          Array<{ connected: number }>
        >`SELECT 1::integer AS connected`;
        return rows.length === 1 && rows[0]?.connected === 1;
      } catch {
        return false;
      }
    },
    async close() {
      await client?.$disconnect();
      client = undefined;
    },
  };
}

export { createTenantDatabase } from './tenant.js';
export { createCatalogRepository, CatalogCursorError, type CatalogRepository } from './catalog.js';
export { createIdentityDatabase, type IdentityDatabase, type IdentityTx } from './identity.js';
