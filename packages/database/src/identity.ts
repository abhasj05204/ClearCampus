import { PrismaClient, type Prisma } from './generated/prisma/client.js';
import { PrismaPg } from '@prisma/adapter-pg';

export type IdentityTx = Prisma.TransactionClient;
export function createIdentityDatabase(url: string) {
  const client = new PrismaClient({
    adapter: new PrismaPg({ connectionString: url, connectionTimeoutMillis: 3000, max: 8 }),
  });
  return {
    async transaction<T>(work: (tx: IdentityTx) => Promise<T>): Promise<T> {
      return client.$transaction(
        async (tx) => {
          await tx.$executeRaw`SET LOCAL ROLE cc_identity_runtime`;
          const [r] = await tx.$queryRaw<Array<{ safe: boolean }>>`
          SELECT NOT (rolsuper OR rolbypassrls OR rolcreaterole OR rolcreatedb OR rolinherit)
          AND NOT EXISTS(SELECT 1 FROM pg_class c WHERE c.relowner=r.oid AND c.relkind='r')
          AND NOT EXISTS(SELECT 1 FROM pg_auth_members m JOIN pg_roles g ON g.oid=m.roleid
            WHERE m.member=r.oid AND g.rolname <> 'cc_identity_runtime') AS safe
          FROM pg_roles r WHERE rolname=session_user`;
          if (!r?.safe) throw new Error('Unsafe identity connection');
          return work(tx);
        },
        { timeout: 15000, maxWait: 3000 },
      );
    },
    close: () => client.$disconnect(),
  };
}
export type IdentityDatabase = ReturnType<typeof createIdentityDatabase>;
