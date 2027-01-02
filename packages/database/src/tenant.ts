import { PrismaClient, type Prisma } from './generated/prisma/client.js';
import { PrismaPg } from '@prisma/adapter-pg';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Internal repository calls only. Scope must come from F07's verified acting grant,
 * never a client-provided tenant or an untrusted SQL callback.
 * Use a dedicated NOINHERIT/NOBYPASSRLS login granted only cc_tenant_runtime.
 */
export function createTenantDatabase(connectionString: string) {
  const client = new PrismaClient({
    adapter: new PrismaPg({ connectionString, connectionTimeoutMillis: 3000, max: 8 }),
  });
  return {
    async transaction<T>(tenantId: string, work: (tx: Prisma.TransactionClient) => Promise<T>) {
      if (!uuid.test(tenantId)) throw new Error('Invalid verified tenant scope');
      return client.$transaction(
        async (tx) => {
          await tx.$executeRaw`SET LOCAL ROLE cc_tenant_runtime`;
          const [role] = await tx.$queryRaw<Array<{ safe: boolean }>>`
          SELECT NOT (r.rolsuper OR r.rolbypassrls OR r.rolcreaterole OR r.rolcreatedb OR r.rolinherit)
            AND NOT EXISTS (SELECT 1 FROM pg_auth_members m JOIN pg_roles g ON g.oid=m.roleid WHERE m.member=r.oid AND g.rolname<>'cc_tenant_runtime')
            AND NOT EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
                WHERE n.nspname='public' AND c.relkind='r' AND c.relowner=r.oid) AS safe
          FROM pg_roles r WHERE r.rolname=session_user`;
          if (!role?.safe) throw new Error('Unsafe tenant login');
          await tx.$queryRaw`SELECT set_config('app.tenant_id', ${tenantId}, true)`;
          return work(tx);
        },
        { timeout: 10000, maxWait: 3000 },
      );
    },
    close: () => client.$disconnect(),
  };
}
