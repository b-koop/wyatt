import { err, ok, type ExecutionContext, type OrganizationId, type PrincipalId, type Result } from '@wyatt/kernel';
import type { EmployeeProfile } from '../index.js';

export interface EmployeeSelfProfile {
  readonly role: string;
  readonly workLocation?: string;
  readonly engagementCategory: string;
  readonly occupation: string;
  readonly jobTitle: string;
}

export interface EmployeeOwnProfileReader {
  getOwn(
    organizationId: OrganizationId,
    principalId: PrincipalId,
    asOf: Date,
  ): Promise<EmployeeProfile | undefined>;
}

export async function getOwnEmployeeProfile(
  context: ExecutionContext,
  reader: EmployeeOwnProfileReader,
): Promise<Result<EmployeeSelfProfile>> {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });

  const profile = await reader.getOwn(context.organizationId, context.principal.id, context.now);
  if (!profile) return err({ code: 'not_found' });

  return ok({
    role: profile.role,
    ...(profile.workLocation === undefined ? {} : { workLocation: profile.workLocation }),
    engagementCategory: profile.engagementCategory,
    occupation: profile.occupation,
    jobTitle: profile.jobTitle,
  });
}
