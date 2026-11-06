import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { ExpenseClaim, DecideExpenseClaimWorkflowInput } from '../contracts.js';
import type { ExpenseClaimWorkflowDecider } from './ports.js';

export async function decideExpenseClaimWorkflow(
  context: ExecutionContext, value: unknown, decider: ExpenseClaimWorkflowDecider,
): Promise<Result<ExpenseClaim>> {
  if (!isInput(value)) return err({ code: 'invalid_input' });
  if (context.principal.kind !== 'client' || !context.principal.permissions.includes('finance.expense.workflow.decide')) {
    return err({ code: 'forbidden' });
  }
  const claim = await decider.decidePendingClaim(
    context.organizationId, context.principal.id, value.claimId, value.outcome, value.reasons, new Date(context.now),
  );
  return claim ? ok(claim) : err({ code: 'conflict' });
}

function isInput(value: unknown): value is DecideExpenseClaimWorkflowInput {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return typeof record.claimId === 'string'
    && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(record.claimId)
    && (record.outcome === 'approved' || record.outcome === 'rejected')
    && Array.isArray(record.reasons) && record.reasons.length > 0
    && record.reasons.every((reason) => typeof reason === 'string' && reason.trim().length > 0 && !/[\u0000-\u001f\u007f]/.test(reason));
}
