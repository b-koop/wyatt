import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { CorrectReturnedExpenseClaimInput, ExpenseClaim } from '../contracts.js';
import type { ExpenseClaimCorrector } from './ports.js';

export async function correctReturnedExpenseClaim(
  context: ExecutionContext,
  value: unknown,
  corrector: ExpenseClaimCorrector,
): Promise<Result<ExpenseClaim>> {
  if (!isInput(value)) return err({ code: 'invalid_input' });
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('finance.expense.correct.own')) {
    return err({ code: 'forbidden' });
  }

  const correction: Omit<CorrectReturnedExpenseClaimInput, 'claimId'> = {
    purpose: value.purpose.trim(),
    ...(value.receiptReference === undefined ? {} : { receiptReference: value.receiptReference.trim() }),
    ...(value.missingReceiptExplanation === undefined
      ? {}
      : { missingReceiptExplanation: value.missingReceiptExplanation.trim() }),
  };
  const claim = await corrector.correctReturnedClaim(
    context.organizationId,
    context.principal.id,
    value.claimId,
    correction,
    new Date(context.now),
  );
  return claim ? ok(claim) : err({ code: 'not_found' });
}

function isInput(value: unknown): value is CorrectReturnedExpenseClaimInput {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return typeof record.claimId === 'string'
    && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(record.claimId)
    && isNonEmptyText(record.purpose)
    && (record.receiptReference === undefined || isNonEmptyText(record.receiptReference))
    && (record.missingReceiptExplanation === undefined || isNonEmptyText(record.missingReceiptExplanation))
    && (record.receiptReference !== undefined || record.missingReceiptExplanation !== undefined);
}

function isNonEmptyText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0 && !/[\u0000-\u001f\u007f]/.test(value);
}
