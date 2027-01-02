import { createHash } from 'node:crypto';
import { PrismaClient, Prisma } from './generated/prisma/client.js';
import { PrismaPg } from '@prisma/adapter-pg';
import type { CatalogResource, CatalogQuery, CatalogRow, CatalogPage } from '@clearcampus/types';

export class CatalogCursorError extends Error {}
const sql = Prisma.sql;
const empty = Prisma.empty;
const conditions = (parts: Prisma.Sql[]) =>
  parts.length ? sql`WHERE ${Prisma.join(parts, ' AND ')}` : empty;
const uuidFilter = (column: string, value?: string) =>
  value ? sql`${Prisma.raw(column)}=${value}::uuid` : empty;
const filter = (parts: Prisma.Sql[]) => parts.filter((x) => x !== empty);
const search = (field: string, q?: string) =>
  q ? sql`strpos(lower(${Prisma.raw(field)}),lower(${q}))>0` : empty;
const fingerprint = (resource: CatalogResource, query: CatalogQuery) =>
  createHash('sha256')
    .update(
      JSON.stringify([
        resource,
        ...Object.entries(query)
          .filter(([k]) => k !== 'cursor' && k !== 'limit')
          .sort(([a], [b]) => a.localeCompare(b)),
      ]),
    )
    .digest('hex');
function cursorId(resource: CatalogResource, q: CatalogQuery) {
  if (!q.cursor) return undefined;
  try {
    const [id, hash] = JSON.parse(Buffer.from(q.cursor, 'base64url').toString('utf8')) as [
      string,
      string,
    ];
    if (
      !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id) ||
      hash !== fingerprint(resource, q)
    )
      throw new Error();
    return id;
  } catch {
    throw new CatalogCursorError('Invalid cursor for these filters');
  }
}
export interface CatalogRepository {
  list(resource: CatalogResource, query: CatalogQuery): Promise<CatalogPage>;
  releases(): Promise<Array<{ version: string; approved_at: Date; seed_sha256: string }>>;
  onboarding(
    collegeId: string,
    authorityId: string,
    programId?: string,
  ): Promise<{ eligible: boolean; requiresInstitutionConfirmation: true; reason: string }>;
  close(): Promise<void>;
}
export function createCatalogRepository(url: string): CatalogRepository {
  const client = new PrismaClient({
    adapter: new PrismaPg({ connectionString: url, connectionTimeoutMillis: 3000, max: 4 }),
  });
  async function read<T>(operation: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
    return client.$transaction(
      async (tx) => {
        await tx.$executeRaw`SET LOCAL ROLE cc_catalog_reader`;
        const [role] = await tx.$queryRaw<
          Array<{ safe: boolean }>
        >`SELECT NOT (r.rolsuper OR r.rolbypassrls OR r.rolcreaterole OR r.rolcreatedb OR r.rolinherit)
        AND NOT EXISTS (SELECT 1 FROM pg_class c WHERE c.relnamespace='public'::regnamespace AND c.relowner=r.oid)
        AND NOT EXISTS (SELECT 1 FROM pg_auth_members m JOIN pg_roles g ON g.oid=m.roleid WHERE m.member=r.oid AND g.rolname<>'cc_catalog_reader') AS safe
        FROM pg_roles r WHERE rolname=session_user`;
        if (!role?.safe) throw new Error('Unsafe catalog reader login');
        return operation(tx);
      },
      { timeout: 8000, maxWait: 3000 },
    );
  }
  return {
    async list(resource, q) {
      const after = cursorId(resource, q);
      const parts = (...p: Prisma.Sql[]) =>
        conditions(
          filter([uuidFilter('c.id', after), ...p]).map((x, i) =>
            after && i === 0 ? sql`c.id>${after}::uuid` : x,
          ),
        );
      let query: Prisma.Sql;
      const location = filter([
        uuidFilter('c.district_id', q.districtId),
        uuidFilter('d.state_id', q.stateId),
      ]);
      switch (resource) {
        case 'states':
          query = sql`SELECT c.id,c.name,'VERIFIED'::text AS "verificationStatus" FROM cc_public_states c ${parts(search('c.name', q.q))}`;
          break;
        case 'districts':
          query = sql`SELECT c.id,c.name,c.state_id AS "stateId",'VERIFIED'::text AS "verificationStatus" FROM cc_public_districts c ${parts(uuidFilter('c.state_id', q.stateId), search('c.name', q.q))}`;
          break;
        case 'authorities':
          query = sql`SELECT c.id,c.official_name AS name,c.verification_status AS "verificationStatus",c.status,s.url AS "sourceUrl"
            FROM cc_public_universities c JOIN cc_public_districts d ON d.id=c.district_id JOIN cc_public_data_sources s ON s.id=c.source_id
            ${parts(...location, search('c.official_name', q.q))}`;
          break;
        case 'institutions':
          query = sql`SELECT c.id,c.official_name AS name,c.verification_status AS "verificationStatus",c.status,s.url AS "sourceUrl"
            FROM cc_public_colleges c JOIN cc_public_districts d ON d.id=c.district_id JOIN cc_public_data_sources s ON s.id=c.source_id
            ${parts(
              ...location,
              search('c.official_name', q.q),
              q.authorityId
                ? sql`(EXISTS(SELECT 1 FROM cc_public_college_affiliations a WHERE a.college_id=c.id AND a.university_id=${q.authorityId}::uuid)
              OR EXISTS(SELECT 1 FROM cc_public_institution_relationships a WHERE a.college_id=c.id AND a.university_id=${q.authorityId}::uuid)
              OR EXISTS(SELECT 1 FROM cc_public_college_programs p WHERE p.college_id=c.id AND p.university_id=${q.authorityId}::uuid))`
                : empty,
            )}`;
          break;
        case 'programs':
          query = sql`SELECT c.id,c.source_program_name AS name,c.verification_status AS "verificationStatus",c.college_id AS "collegeId",c.university_id AS "authorityId",
            co.code AS "courseCode",sp.name AS specialization,c.department_id AS "departmentId",c.academic_session AS session,c.term_system AS "termSystem",
            c.published_intake AS intake,c.intake_basis AS "intakeBasis",c.program_status AS status,s.url AS "sourceUrl"
            FROM cc_public_college_programs c JOIN cc_public_courses co ON co.id=c.course_id LEFT JOIN cc_public_specializations sp ON sp.id=c.specialization_id JOIN cc_public_data_sources s ON s.id=c.source_id
            ${parts(uuidFilter('c.university_id', q.authorityId), uuidFilter('c.college_id', q.collegeId), uuidFilter('c.department_id', q.departmentId), uuidFilter('c.specialization_id', q.specializationId), uuidFilter('c.course_id', q.courseId), search('c.source_program_name', q.q), q.session ? sql`c.academic_session=${q.session}` : empty)}`;
          break;
        case 'departments':
          query = sql`SELECT c.id,c.name,c.verification_status AS "verificationStatus",c.college_id AS "collegeId",s.url AS "sourceUrl"
            FROM cc_public_departments c JOIN cc_public_data_sources s ON s.id=c.source_id ${parts(uuidFilter('c.college_id', q.collegeId), search('c.name', q.q))}`;
          break;
        case 'courses':
          query = sql`SELECT c.id,c.name,'VERIFIED'::text AS "verificationStatus",c.code AS "courseCode",c.typical_term_system AS "termSystem" FROM cc_public_courses c ${parts(search('c.name', q.q))}`;
          break;
        case 'specializations':
          query = sql`SELECT c.id,c.name,'VERIFIED'::text AS "verificationStatus" FROM cc_public_specializations c ${parts(search('c.name', q.q))}`;
          break;
      }
      return read(async (tx) => {
        const rows = await tx.$queryRaw<CatalogRow[]>(
          sql`${query} ORDER BY c.id LIMIT ${q.limit + 1}`,
        );
        const items = rows.slice(0, q.limit).map((row) => {
          if (row.authorityId === null) delete row.authorityId;
          return row;
        });
        return {
          items,
          nextCursor:
            rows.length > q.limit
              ? Buffer.from(JSON.stringify([items.at(-1)?.id, fingerprint(resource, q)])).toString(
                  'base64url',
                )
              : null,
        };
      });
    },
    releases: () =>
      read(
        (tx) =>
          tx.$queryRaw`SELECT version,approved_at,seed_sha256 FROM cc_public_catalog_releases ORDER BY approved_at DESC,version DESC`,
      ),
    onboarding: (collegeId, authorityId, programId) =>
      read(async (tx) => {
        const [r] = await tx.$queryRaw<
          Array<{ eligible: boolean }>
        >`SELECT EXISTS(SELECT 1 FROM cc_public_college_programs p
        JOIN cc_public_colleges c ON c.id=p.college_id JOIN cc_public_universities u ON u.id=p.university_id
        WHERE p.college_id=${collegeId}::uuid AND p.university_id=${authorityId}::uuid
        ${programId ? sql`AND p.id=${programId}::uuid` : empty}
        AND p.department_id IS NOT NULL AND p.duration_years IS NOT NULL AND p.term_system IN ('SEMESTER','YEARLY')) AS eligible`;
        const eligible = r?.eligible === true;
        return {
          eligible,
          requiresInstitutionConfirmation: true,
          reason: eligible
            ? 'Verified candidate only; institutional verification and activation required'
            : 'No sufficiently specified verified program for this scope',
        };
      }),
    close: () => client.$disconnect(),
  };
}
