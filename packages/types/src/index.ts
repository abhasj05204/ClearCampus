export const ROLES = [
  'SUPER_ADMIN',
  'UNIVERSITY_ADMIN',
  'COLLEGE_ADMIN',
  'HOD',
  'COORDINATOR',
  'FACULTY',
  'STUDENT',
] as const;
export type Role = (typeof ROLES)[number];
export type Scope = Readonly<{
  tenantId?: string;
  authorityId?: string;
  departmentId?: string;
  sectionId?: string;
  subjectOfferingId?: string;
}>;
export interface VerifiedActor {
  readonly userId: string;
  readonly grantId: string;
  readonly role: Role;
  readonly scope: Scope;
  readonly permissions: readonly string[];
  readonly expiresAt: number;
}
export interface Authenticator {
  verifySession(sessionToken: string, actingGrantId: string): Promise<VerifiedActor | null>;
}
export interface ResourceAuthorization {
  permits(
    actor: VerifiedActor,
    permission: string,
    resource: Readonly<{ kind: string; id: string; scope: Scope }>,
  ): Promise<boolean>;
}
export interface ApiError {
  code: string;
  message: string;
  requestId: string;
}
export interface HealthResponse {
  status: 'ok' | 'unavailable';
  service: 'clearcampus-api';
  apiVersion: 'v1';
  database: 'not_checked' | 'connected' | 'unavailable';
  timestamp: string;
  requestId: string;
}
