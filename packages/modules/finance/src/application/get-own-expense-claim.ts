import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { GetOwnExpenseClaimInput, OwnExpenseClaimDetails } from '../contracts.js';
import type { ExpenseClaimReader } from './ports.js';

export async function getOwnExpenseClaim(
  context: ExecutionContext,
  value: unknown,
  reader: ExpenseClaimReader,
): Promise<Result<OwnExpenseClaimDetails>> {
  if (!isInput(value)) return err({ code: 'invalid_input' });
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('finance.expense.read.own')) {
    return err({ code: 'forbidden' });
  }

  const claim = await reader.findOwnClaim(context.organizationId, context.principal.id, value.claimId);
  return claim ? ok(claim) : err({ code: 'not_found' });
}

function isInput(value: unknown): value is GetOwnExpenseClaimInput {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return typeof record.claimId === 'string'
    && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(record.claimId);
}
