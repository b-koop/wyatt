import { err, ok, type ExecutionContext, type OrganizationId, type PrincipalId, type Result } from '@wyatt/kernel';

export interface LinkEmployeeProfileAccountInput {
  readonly employeeProfileId: string;
  readonly employeePrincipalId: string;
}

export interface EmployeeProfileAccountLink {
  readonly organizationId: OrganizationId;
  readonly employeeProfileId: string;
  readonly employeePrincipalId: PrincipalId;
  readonly linkedByPrincipalId: PrincipalId;
  readonly linkedAt: Date;
}

export const LINK_EMPLOYEE_PROFILE_ACCOUNT_PERMISSION = 'workforce.employee_profile.account_link';

export type EmployeeProfileAccountLinkAttempt =
  | { readonly status: 'linked'; readonly value: EmployeeProfileAccountLink }
  | { readonly status: 'profile_not_found' }
  | { readonly status: 'conflict' };

export interface EmployeeProfileAccountLinkRepository {
  link(record: EmployeeProfileAccountLink): Promise<EmployeeProfileAccountLinkAttempt>;
}

const EMPLOYEE_PROFILE_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function linkEmployeeProfileAccount(
  context: ExecutionContext,
  input: unknown,
  repository: EmployeeProfileAccountLinkRepository,
): Promise<Result<EmployeeProfileAccountLink>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes(LINK_EMPLOYEE_PROFILE_ACCOUNT_PERMISSION)) {
    return err({ code: 'forbidden' });
  }

  const normalized = normalizeInput(input);
  if (!normalized) return err({ code: 'invalid_input' });

  const record: EmployeeProfileAccountLink = {
    organizationId: context.organizationId,
    employeeProfileId: normalized.employeeProfileId,
    employeePrincipalId: normalized.employeePrincipalId as PrincipalId,
    linkedByPrincipalId: context.principal.id,
    linkedAt: context.now,
  };
  const attempt = await repository.link(record);
  if (attempt.status === 'profile_not_found') return err({ code: 'not_found' });
  if (attempt.status === 'conflict') return err({ code: 'conflict' });
  return ok(attempt.value);
}

function normalizeInput(input: unknown): LinkEmployeeProfileAccountInput | undefined {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) return undefined;
  const candidate = input as Record<string, unknown>;
  const keys = Object.keys(candidate).sort();
  if (keys.length !== 2 || keys[0] !== 'employeePrincipalId' || keys[1] !== 'employeeProfileId') return undefined;
  if (typeof candidate.employeeProfileId !== 'string' || !EMPLOYEE_PROFILE_ID.test(candidate.employeeProfileId)) return undefined;
  if (typeof candidate.employeePrincipalId !== 'string'
    || candidate.employeePrincipalId.trim().length === 0
    || candidate.employeePrincipalId !== candidate.employeePrincipalId.trim()) return undefined;
  return {
    employeeProfileId: candidate.employeeProfileId,
    employeePrincipalId: candidate.employeePrincipalId,
  };
}
