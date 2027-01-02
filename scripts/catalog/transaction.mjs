import pg from 'pg';
export async function catalogTransaction(url, role, work) {
  if (!['cc_catalog_maintainer', 'cc_catalog_publisher'].includes(role))
    throw new Error('Invalid catalog role');
  if (!url) throw new Error('Explicit dedicated catalog database URL required');
  const client = new pg.Client({ connectionString: url, connectionTimeoutMillis: 3000 });
  await client.connect();
  try {
    await client.query('BEGIN');
    await client.query('SET LOCAL ROLE ' + role);
    await client.query("SET LOCAL statement_timeout='60s'");
    await client.query("SET LOCAL lock_timeout='15s'");
    const {
      rows: [login],
    } = await client.query(
      "SELECT NOT (rolsuper OR rolbypassrls OR rolcreatedb OR rolcreaterole OR rolreplication OR rolinherit) AND NOT EXISTS(SELECT 1 FROM pg_class WHERE relnamespace='public'::regnamespace AND relowner=r.oid) AND NOT EXISTS(SELECT 1 FROM pg_auth_members m JOIN pg_roles g ON g.oid=m.roleid WHERE m.member=r.oid AND g.rolname<>$1) AS safe FROM pg_roles r WHERE rolname=session_user",
      [role],
    );
    if (!login?.safe)
      throw new Error('Catalog operation requires a dedicated NOINHERIT least-privilege login');
    await client.query('SELECT pg_advisory_xact_lock(611605)');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    await client.end();
  }
}
