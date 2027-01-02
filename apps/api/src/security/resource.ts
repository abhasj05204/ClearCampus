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
    const result = await this.auth.withVerifiedActor(raw, grant, async (actor) => {
      if (!actor.scope.tenantId || !actor.permissions.includes(permission))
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
    EXISTS(SELECT 1 FROM subject_enrollments su JOIN section_enrollments se ON se.tenant_id=su.tenant_id AND se.id=su.section_enrollment_id JOIN enrollments e ON e.tenant_id=se.tenant_id AND e.id=se.enrollment_id JOIN student_profiles sp ON sp.tenant_id=e.tenant_id AND sp.id=e.student_id JOIN members m ON m.tenant_id=sp.tenant_id AND m.id=sp.member_id
    WHERE su.tenant_id=o.tenant_id AND su.subject_offering_id=o.id AND su.state='ACTIVE' AND su.starts_on<=current_date AND (su.ends_on IS NULL OR su.ends_on>=current_date) AND se.section_id=o.section_id AND se.state='ACTIVE' AND se.starts_on<=current_date AND (se.ends_on IS NULL OR se.ends_on>=current_date) AND e.state='ACTIVE' AND sp.state='ACTIVE' AND m.user_id=${actor.userId}::uuid) AS student
    FROM subject_offerings o JOIN sections s ON s.tenant_id=o.tenant_id AND s.id=o.section_id
    JOIN cohorts c ON c.tenant_id=s.tenant_id AND c.id=s.cohort_id JOIN program_offerings p ON p.tenant_id=c.tenant_id AND p.id=c.program_id
    JOIN mapping_versions mv ON mv.tenant_id=o.tenant_id AND mv.id=o.mapping_id AND mv.section_id=o.section_id
    JOIN cohort_terms ct ON ct.tenant_id=s.tenant_id AND ct.id=s.cohort_term_id
    WHERE o.id=${id}::uuid AND o.state='ACTIVE' AND mv.state='PUBLISHED' AND s.state='ACTIVE' AND ct.state='ACTIVE' AND ct.starts_on<=current_date AND ct.ends_on>=current_date`;
        if (!r || !permitsOffering(actor, r))
          throw new HttpError(404, 'NOT_FOUND', 'Resource not found');
        return { id: r.id, sectionId: r.section_id };
      });
    });
    if (!result) throw new HttpError(403, 'FORBIDDEN', 'Academic access denied');
    return result;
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
