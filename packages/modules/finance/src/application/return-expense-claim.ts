import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { ExpenseClaim, ReturnExpenseClaimInput } from '../contracts.js';
import type { ExpenseClaimReturner } from './ports.js';

export async function returnExpenseClaim(
  context: ExecutionContext,
  value: unknown,
  returner: ExpenseClaimReturner,
): Promise<Result<ExpenseClaim>> {
  if (!isInput(value)) return err({ code: 'invalid_input' });
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('finance.expense.review.return')) {
    return err({ code: 'forbidden' });
  }

  const claim = await returner.returnClaim(
    context.organizationId,
    context.principal.id,
    value.claimId,
    value.reason.trim(),
    new Date(context.now),
  );
  return claim ? ok(claim) : err({ code: 'not_found' });
}

function isInput(value: unknown): value is ReturnExpenseClaimInput {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return typeof record.claimId === 'string'
    && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(record.claimId)
    && isNonEmptyText(record.reason);
}

function isNonEmptyText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0 && !/[\u0000-\u001f\u007f]/.test(value);
}
