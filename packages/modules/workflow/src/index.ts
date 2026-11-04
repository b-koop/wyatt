import { decideApprovalRequest, requestApproval } from './application/approval-request.ts';
import type { ApprovalGateInput, ApprovalGateResult, ApprovalRequestReader, ApprovalRequirementReader } from './contracts.ts';
import { PostgresApprovalRequestRepository } from './infrastructure/postgres-approval-request-repository.ts';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import { configureApprovalRequirement } from './application/approval-requirement.ts';
import { PostgresApprovalRequirementRepository } from './infrastructure/postgres-approval-requirement-repository.ts';
export { MANAGE_APPROVAL_POLICY_PERMISSION } from './contracts.ts';
export { DECIDE_APPROVAL_PERMISSION, REQUEST_APPROVAL_PERMISSION } from './application/approval-request.ts';
export type { ApprovalGate, ApprovalGateInput, ApprovalGateResult, ApprovalRequirement, ConfigureApprovalRequirementInput, ApprovalRequest, RequestApprovalInput, DecideApprovalRequestInput } from './contracts.ts';

export function createWorkflowModule() {
  return {
    operations: {
      configureApprovalRequirement: async (context: Parameters<typeof configureApprovalRequirement>[0], input: unknown, uow: { readonly transaction: unknown }) =>
        configureApprovalRequirement(context, input, new PostgresApprovalRequirementRepository(uow.transaction as DatabaseTransaction)),
      requestApproval: async (context: Parameters<typeof requestApproval>[0], input: unknown, uow: { readonly transaction: unknown }) =>
        requestApproval(context, input, new PostgresApprovalRequestRepository(uow.transaction as DatabaseTransaction)),
      decideApprovalRequest: async (context: Parameters<typeof decideApprovalRequest>[0], input: unknown, uow: { readonly transaction: unknown }) =>
        decideApprovalRequest(context, input, new PostgresApprovalRequestRepository(uow.transaction as DatabaseTransaction)),
    },
  } as const;
}


export async function getApprovalGate(
  transaction: unknown,
  context: ExecutionContext,
  input: ApprovalGateInput,
): Promise<ApprovalGateResult> {
  if (!isGateInput(input)) throw new TypeError('Approval gate input is invalid');
  const requirementReader: ApprovalRequirementReader = new PostgresApprovalRequirementRepository(transaction as DatabaseTransaction);
  const requestReader: ApprovalRequestReader = new PostgresApprovalRequestRepository(transaction as DatabaseTransaction);
  const [requirements, requests] = await Promise.all([
    requirementReader.listRequired(context.organizationId, input.action),
    requestReader.listForSubject(context.organizationId, input),
  ]);
  const approvedRequirementIds = new Set(requests.filter((request) => request.decision === 'approved').map((request) => request.requirementId));
  return {
    required: requirements,
    missing: requirements.filter((requirement) => !approvedRequirementIds.has(requirement.id)),
  };
}

function isGateInput(value: unknown): value is ApprovalGateInput {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const input = value as Record<string, unknown>;
  return Object.keys(input).length === 2
    && typeof input.action === 'string'
    && typeof input.subjectId === 'string'
    && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(input.subjectId);
}
