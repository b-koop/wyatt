import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import { applyProjectPlanDecision, getProjectPlanForReview, getScopeChangeForReview, proposeScopeChange, submitProjectPlan, type ProjectPlanApproval } from './application/project-plans.ts';
import { PostgresProjectPlansRepository } from './infrastructure/postgres-project-plans-repository.ts';

export { APPLY_PROJECT_PLAN_WORKFLOW_DECISION, PROJECT_PLAN_APPROVAL_ACTION, PROJECT_SCOPE_CHANGE_REVIEW_ACTION } from './application/project-plans.ts';
export type { ProjectPlan, ProjectPlanDecisionInput, ProjectScopeChange, ProposeScopeChangeInput, SubmitProjectPlanInput } from './application/project-plans.ts';

type UnitOfWork = ProjectPlanApproval & { transaction: unknown };

export function createProjectsModule() {
  return {
    operations: {
      proposeScopeChange: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        proposeScopeChange(context, input, new PostgresProjectPlansRepository(uow.transaction as DatabaseTransaction), uow),
      getScopeChangeForReview: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        getScopeChangeForReview(context, input, new PostgresProjectPlansRepository(uow.transaction as DatabaseTransaction)),
      submitProjectPlan: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        submitProjectPlan(context, input, new PostgresProjectPlansRepository(uow.transaction as DatabaseTransaction), uow),
      getProjectPlanForReview: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        getProjectPlanForReview(context, input, new PostgresProjectPlansRepository(uow.transaction as DatabaseTransaction)),
    },
  };
}

export function applyProjectPlanDecisionInTransaction(context: ExecutionContext, input: unknown, transaction: unknown) {
  return applyProjectPlanDecision(context, input, new PostgresProjectPlansRepository(transaction as DatabaseTransaction));
}
