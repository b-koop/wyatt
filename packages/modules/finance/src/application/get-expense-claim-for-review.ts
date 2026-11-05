import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { ExpenseClaimDetails, GetOwnExpenseClaimInput } from '../contracts.js';
import type { ExpenseClaimReviewReader } from './ports.js';

export async function getExpenseClaimForReview(
  context: ExecutionContext,
  value: unknown,
  reader: ExpenseClaimReviewReader,
): Promise<Result<ExpenseClaimDetails>> {
  if (!isInput(value)) return err({ code: 'invalid_input' });
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('finance.expense.review.read')) {
    return err({ code: 'forbidden' });
  }
  const claim = await reader.findClaimForReview(context.organizationId, value.claimId);
  if (!claim) return err({ code: 'not_found' });
  if (claim.employeePrincipalId === context.principal.id) return err({ code: 'forbidden' });
  return ok(claim);
}

function isInput(value: unknown): value is GetOwnExpenseClaimInput {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const claimId = (value as Record<string, unknown>).claimId;
  return typeof claimId === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(claimId);
}
