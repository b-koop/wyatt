import { FINANCE_EXPENSE_CLAIM_REVIEW_ACTION } from '@wyatt/finance';
import type { ClaimedWork, DatabaseTransaction, OrganizationClient } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import { PROJECT_PLAN_APPROVAL_ACTION, applyWorkflowApprovalDecisionToFinance, applyWorkflowApprovalDecisionToProjects, applyWorkflowApprovalDecisionToWorkforce } from '@wyatt/service';
import type { RequestDecidedEvent } from '@wyatt/workflow';
import type { WorkHandler } from './main.js';

const EMPLOYEE_PROFILE_CORRECTION_ACTION = 'workforce.employee_profile.correction';
export const applyWorkflowRequestDecision: WorkHandler = async (
  work: ClaimedWork,
  context: ExecutionContext,
  transaction: DatabaseTransaction,
  _client: OrganizationClient,
): Promise<void> => {
  if (work.kind !== 'outbox' || work.name !== 'workflow.RequestDecided') return;
  if (!isDecisionPayload(work.payload)) throw new Error('Workflow decision event payload is invalid');
  if (work.payload.action === FINANCE_EXPENSE_CLAIM_REVIEW_ACTION) {
    const result = await applyWorkflowApprovalDecisionToFinance(context, {
      claimId: work.payload.subjectId,
      outcome: work.payload.decision,
      reasons: work.payload.reasons,
    }, transaction);
    if (!result.ok && result.error.code !== 'conflict') {
      throw new Error(`Could not apply finance expense claim decision: ${result.error.code}`);
    }
    return;
  }
  if (work.payload.action === PROJECT_PLAN_APPROVAL_ACTION) {
    const result = await applyWorkflowApprovalDecisionToProjects(context, {
      planId: work.payload.subjectId,
      outcome: work.payload.decision,
      reasons: work.payload.reasons,
    }, transaction);
    if (!result.ok) throw new Error(`Could not apply project plan decision: ${result.error.code}`);
    return;
  }
  if (work.payload.action !== EMPLOYEE_PROFILE_CORRECTION_ACTION) return;

  const result = await applyWorkflowApprovalDecisionToWorkforce(context, work.payload, transaction);
  if (!result.ok) throw new Error(`Could not apply employee correction decision: ${result.error.code}`);
};

function isDecisionPayload(value: unknown): value is RequestDecidedEvent['payload'] {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const payload = value as Record<string, unknown>;
  return typeof payload.action === 'string'
    && typeof payload.subjectId === 'string'
    && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(payload.subjectId)
    && (payload.decision === 'approved' || payload.decision === 'rejected')
    && Array.isArray(payload.reasons)
    && payload.reasons.length > 0
    && payload.reasons.every((reason) => typeof reason === 'string' && reason.trim().length > 0);
}
