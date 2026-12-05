import { err, ok, type ExecutionContext } from '@wyatt/kernel';

export type ApproveContractorEngagementScopeInput = {
  contractorPrincipalId: string;
  entitlement: string;
  workPurpose: string;
  endsAt: Date;
};

export type RequestContractorEngagementAccessInput = { scopeId: string; entitlement: string };
export type ContractorEngagementAccessRequest = RequestContractorEngagementAccessInput & {
  workPurpose: string;
  endsAt: Date;
  approvalStatus: 'pending';
};

export interface ContractorEngagementAccessRepository {
  approve(context: ExecutionContext, input: ApproveContractorEngagementScopeInput): Promise<string>;
  request(context: ExecutionContext, input: RequestContractorEngagementAccessInput): Promise<ContractorEngagementAccessRequest | undefined>;
}

function text(value: unknown, max: number): value is string {
  return typeof value === 'string' && value.length <= max && value.trim() === value && !value.includes('\0') && value.length > 0;
}

export async function approveContractorEngagementScope(context: ExecutionContext, input: unknown, repository: ContractorEngagementAccessRepository) {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('access.contractor_engagement.approve_scope')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { contractorPrincipalId, entitlement, workPurpose, endsAt } = input as Record<string, unknown>;
  if (!text(contractorPrincipalId, 200) || !text(entitlement, 200) || !text(workPurpose, 1000)
      || !(endsAt instanceof Date) || !Number.isFinite(endsAt.getTime()) || endsAt <= context.now) {
    return err({ code: 'invalid_input' });
  }
  return ok(await repository.approve(context, { contractorPrincipalId, entitlement, workPurpose, endsAt }));
}

export async function requestContractorEngagementAccess(context: ExecutionContext, input: unknown, repository: ContractorEngagementAccessRepository) {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { scopeId, entitlement } = input as Record<string, unknown>;
  if (typeof scopeId !== 'string' || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(scopeId) || !text(entitlement, 200)) {
    return err({ code: 'invalid_input' });
  }
  const request = await repository.request(context, { scopeId, entitlement });
  return request ? ok(request) : err({ code: 'not_found' });
}
