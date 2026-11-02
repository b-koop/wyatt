import { randomUUID } from 'node:crypto';
import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { ApprovedRequisitionInput, Requisition } from '../contracts.ts';
import type { RequisitionRepository } from './ports.ts';

export async function openApprovedRequisition(
  context: ExecutionContext,
  value: unknown,
  repository: RequisitionRepository,
): Promise<Result<Requisition>> {
  if (!isApprovedRequisitionInput(value)) return err({ code: 'invalid_input' });
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('recruiting.requisition.open')) {
    return err({ code: 'forbidden' });
  }

  const input: ApprovedRequisitionInput = {
    roleTitle: value.roleTitle.trim(),
    approvedBudgetReference: value.approvedBudgetReference.trim(),
    location: value.location.trim(),
    hiringManagerId: value.hiringManagerId.trim(),
  };
  const requisition = await repository.create(
    context.organizationId,
    input,
    new Date(context.now),
    context.principal.id,
  );
  return ok(requisition);
}

function isApprovedRequisitionInput(value: unknown): value is ApprovedRequisitionInput {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  const expectedKeys = ['approvedBudgetReference', 'hiringManagerId', 'location', 'roleTitle'];
  for (const key of expectedKeys) {
    const field = record[key];
    if (typeof field !== 'string' || field.trim().length === 0 || /[\u0000-\u001f\u007f]/.test(field)) return false;
  }
  return true;
}
