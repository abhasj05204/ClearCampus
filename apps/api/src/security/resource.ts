import type { createTenantDatabase } from '@clearcampus/database';
import type { VerifiedActor } from '@clearcampus/types';
import type { AuthService } from './service.js';
import { HttpError } from '../errors.js';
type TenantDb = ReturnType<typeof createTenantDatabase>;
/** Only fixed resource queries are exposed; identity and scope are resolved server-side. */
export class ScopedAcademicAccess {
  constructor(
    private readonly auth: AuthService,
    private readonly db: TenantDb,
  ) {}
  async offering(raw: string, grant: string, permission: string, id: string) {
    const actor = await this.auth.verifySession(raw, grant);
    if (!actor?.scope.tenantId || !actor.permissions.includes(permission))
      throw new HttpError(403, 'FORBIDDEN', 'Academic access denied');
    return this.db.transaction(actor.scope.tenantId, async (tx) => {
      const [r] = await tx.$queryRaw<
        Array<{
          id: string;
          section_id: string;
          department_id: string;
          faculty: boolean;
          student: boolean;
        }>
      >`
    SELECT o.id,o.section_id,p.department_id,
    EXISTS(SELECT 1 FROM teaching_assignments a JOIN faculty_profiles f ON f.tenant_id=a.tenant_id AND f.id=a.faculty_id JOIN members m ON m.tenant_id=f.tenant_id AND m.id=f.member_id
    WHERE a.tenant_id=o.tenant_id AND a.subject_offering_id=o.id AND a.state='ACTIVE' AND a.starts_on<=current_date AND (a.ends_on IS NULL OR a.ends_on>=current_date) AND f.state='ACTIVE' AND m.user_id=${actor.userId}::uuid) AS faculty,
    EXISTS(SELECT 1 FROM section_enrollments se JOIN enrollments e ON e.tenant_id=se.tenant_id AND e.id=se.enrollment_id JOIN student_profiles sp ON sp.tenant_id=e.tenant_id AND sp.id=e.student_id JOIN members m ON m.tenant_id=sp.tenant_id AND m.id=sp.member_id
    WHERE se.tenant_id=o.tenant_id AND se.section_id=o.section_id AND se.state='ACTIVE' AND se.starts_on<=current_date AND (se.ends_on IS NULL OR se.ends_on>=current_date) AND e.state='ACTIVE' AND sp.state='ACTIVE' AND m.user_id=${actor.userId}::uuid) AS student
    FROM subject_offerings o JOIN sections s ON s.tenant_id=o.tenant_id AND s.id=o.section_id
    JOIN cohorts c ON c.tenant_id=s.tenant_id AND c.id=s.cohort_id JOIN program_offerings p ON p.tenant_id=c.tenant_id AND p.id=c.program_id
    WHERE o.id=${id}::uuid AND o.state='ACTIVE'`;
      if (!r || !permitsOffering(actor, r))
        throw new HttpError(404, 'NOT_FOUND', 'Resource not found');
      return { id: r.id, sectionId: r.section_id };
    });
  }
}
export function permitsOffering(
  actor: VerifiedActor,
  r: { section_id: string; department_id: string; faculty: boolean; student: boolean },
) {
  return (
    actor.role === 'COLLEGE_ADMIN' ||
    (actor.role === 'HOD' && r.department_id === actor.scope.departmentId) ||
    (actor.role === 'COORDINATOR' && r.section_id === actor.scope.sectionId) ||
    (actor.role === 'FACULTY' && r.faculty) ||
    (actor.role === 'STUDENT' && r.student)
  );
}
