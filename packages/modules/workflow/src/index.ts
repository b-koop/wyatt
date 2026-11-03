import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import { configureApprovalRequirement } from './application/approval-requirement.ts';
import type { ApprovalGateInput, ApprovalRequirementReader, ConfigureApprovalRequirementInput } from './contracts.ts';
import { PostgresApprovalRequirementRepository } from './infrastructure/postgres-approval-requirement-repository.ts';
export { MANAGE_APPROVAL_POLICY_PERMISSION } from './contracts.ts';
export type { ApprovalGate, ApprovalGateInput, ApprovalRequirement, ConfigureApprovalRequirementInput } from './contracts.ts';

export function createWorkflowModule() {
  return {
    operations: {
      configureApprovalRequirement: async (context: Parameters<typeof configureApprovalRequirement>[0], input: unknown, uow: { readonly transaction: unknown }) =>
        configureApprovalRequirement(context, input, new PostgresApprovalRequirementRepository(uow.transaction as DatabaseTransaction)),
    },
  } as const;
}

export async function getRequiredApprovals(
  transaction: unknown,
  context: ExecutionContext,
  input: ApprovalGateInput,
) {
  if (!isGateInput(input)) throw new TypeError('Approval gate input is invalid');
  const repository: ApprovalRequirementReader = new PostgresApprovalRequirementRepository(transaction as DatabaseTransaction);
  return repository.listRequired(context.organizationId, input.action);
}

function isGateInput(value: unknown): value is ApprovalGateInput {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const input = value as Record<string, unknown>;
  return Object.keys(input).length === 2
    && typeof input.action === 'string'
    && typeof input.subjectId === 'string'
    && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(input.subjectId);
}
