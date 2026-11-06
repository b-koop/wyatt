import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { ExpenseClaim, SubmitExpenseClaimInput } from '../contracts.js';
import { FINANCE_EXPENSE_CLAIM_REVIEW_ACTION } from '../contracts.js';
import type { ExpenseClaimRepository } from './ports.js';

export async function submitExpenseClaim(
  context: ExecutionContext,
  value: unknown,
  repository: ExpenseClaimRepository,
  workflowApprovalRequest?: (input: { readonly action: string; readonly subjectId: string }) => Promise<void>,
): Promise<Result<ExpenseClaim>> {
  if (!isInput(value)) return err({ code: 'invalid_input' });
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('finance.expense.submit')) {
    return err({ code: 'forbidden' });
  }

  const input: SubmitExpenseClaimInput = {
    amount: value.amount,
    transactionDate: value.transactionDate,
    currency: value.currency.trim(),
    purpose: value.purpose.trim(),
    ...(value.receiptReference === undefined ? {} : { receiptReference: value.receiptReference.trim() }),
    ...(value.missingReceiptExplanation === undefined
      ? {}
      : { missingReceiptExplanation: value.missingReceiptExplanation.trim() }),
  };
  const possibleDuplicate = await repository.hasExactMatchingClaim(
    context.organizationId,
    context.principal.id,
    input,
  );
  const claim = await repository.create(
    context.organizationId,
    context.principal.id,
    input,
    new Date(context.now),
    possibleDuplicate,
  );
  if (workflowApprovalRequest) {
    await workflowApprovalRequest({ action: FINANCE_EXPENSE_CLAIM_REVIEW_ACTION, subjectId: claim.id });
  }
  return ok(claim);

}

function isInput(value: unknown): value is SubmitExpenseClaimInput {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  if (typeof record.amount !== 'number' || !Number.isFinite(record.amount) || record.amount <= 0) return false;
  if (typeof record.transactionDate !== 'string' || !isIsoCalendarDate(record.transactionDate)) return false;
  if (!isNonEmptyText(record.currency) || !isNonEmptyText(record.purpose)) return false;
  if (record.receiptReference !== undefined && !isNonEmptyText(record.receiptReference)) return false;
  if (record.missingReceiptExplanation !== undefined && !isNonEmptyText(record.missingReceiptExplanation)) return false;
  if (record.receiptReference === undefined && !isNonEmptyText(record.missingReceiptExplanation)) return false;
  return true;
}

function isNonEmptyText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0 && !/[\u0000-\u001f\u007f]/.test(value);
}

function isIsoCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year!, month! - 1, day!));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month! - 1 && date.getUTCDate() === day;
}
