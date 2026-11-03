import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { ProposedSupplier, ProposeSupplierInput } from '../contracts.js';
import type { SupplierProposalRepository } from './ports.js';

export async function proposeSupplier(
  context: ExecutionContext,
  value: unknown,
  repository: SupplierProposalRepository,
): Promise<Result<ProposedSupplier>> {
  if (!isInput(value)) return err({ code: 'invalid_input' });
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('procurement.supplier.propose')) {
    return err({ code: 'forbidden' });
  }

  const input: ProposeSupplierInput = {
    businessIdentity: value.businessIdentity.trim(),
    contactDetails: value.contactDetails.trim(),
  };
  return ok(await repository.create(
    context.organizationId,
    context.principal.id,
    input,
    new Date(context.now),
  ));
}

function isInput(value: unknown): value is ProposeSupplierInput {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return isSafeText(record.businessIdentity) && isSafeText(record.contactDetails);
}

function isSafeText(value: unknown): value is string {
  return typeof value === 'string'
    && value.trim().length > 0
    && !/[\u0000-\u001f\u007f]/.test(value);
}
