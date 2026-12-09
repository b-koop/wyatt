import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import {
  acceptProjectDeliverable, applyProjectPlanDecision, closeProject, escalateProjectRisk,
  getBudgetException, getMilestoneReview, getProjectCloseout, getProjectPlanForReview,
  getProjectRiskForReview, getScopeChangeForReview, proposeScopeChange, recordMilestoneProgress,
  recordProjectRisk, requestBudgetException, submitProjectPlan, type ProjectPlanApproval,
} from './application/project-plans.ts';
import {
  assignProjectAsset, getProjectAsset, getProjectAssetAlternative, getProjectAssetHandoffHistory, recordProjectAssetMaintenance,
  registerProjectAsset, requestProjectAssetAlternative, reviewProjectAssetAvailability, transferProjectAsset,
} from './application/project-assets.ts';
import { PostgresProjectAssetsRepository } from './infrastructure/postgres-project-assets-repository.ts';
import { PostgresProjectPlansRepository } from './infrastructure/postgres-project-plans-repository.ts';

export {
  APPLY_PROJECT_PLAN_WORKFLOW_DECISION, PROJECT_BUDGET_EXCEPTION_ACTION, PROJECT_PLAN_APPROVAL_ACTION,
  PROJECT_RISK_DISPOSITION_ACTION, PROJECT_SCOPE_CHANGE_REVIEW_ACTION,
} from './application/project-plans.ts';
export type {
  AcceptProjectDeliverableInput, BudgetExceptionReview, CloseProjectInput, ProjectCloseoutReview,
  ProjectMilestoneInput, ProjectMilestoneReview, ProjectPlan, ProjectPlanDecisionInput, ProjectRiskReview,
  ProjectScopeChange, ProposeScopeChangeInput, RecordMilestoneProgressInput, RecordProjectRiskInput,
  RequestBudgetExceptionInput, SubmitProjectPlanInput,
} from './application/project-plans.ts';

export { PROJECT_ASSET_ALTERNATIVE_ACTION } from './application/project-assets.ts';
export type {
  AssignProjectAssetInput, ProjectAsset, RegisterProjectAssetInput, RecordProjectAssetMaintenanceInput,
  ReviewProjectAssetAvailabilityInput, ProjectAssetAvailability, ProjectAssetAlternativeInput, ProjectAssetAlternative,
  TransferProjectAssetInput, ProjectAssetCustodyHandoff,
} from './application/project-assets.ts';

type UnitOfWork = ProjectPlanApproval & { transaction: unknown };

export function createProjectsModule() {
  return {
    operations: {
      recordProjectAssetMaintenance: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        recordProjectAssetMaintenance(context, input, new PostgresProjectAssetsRepository(uow.transaction as DatabaseTransaction)),
      reviewProjectAssetAvailability: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        reviewProjectAssetAvailability(context, input, new PostgresProjectAssetsRepository(uow.transaction as DatabaseTransaction),
          new PostgresProjectPlansRepository(uow.transaction as DatabaseTransaction)),
      requestProjectAssetAlternative: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        requestProjectAssetAlternative(context, input, new PostgresProjectAssetsRepository(uow.transaction as DatabaseTransaction),
          new PostgresProjectPlansRepository(uow.transaction as DatabaseTransaction), uow),
      getProjectAssetAlternative: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        getProjectAssetAlternative(context, input, new PostgresProjectAssetsRepository(uow.transaction as DatabaseTransaction),
          new PostgresProjectPlansRepository(uow.transaction as DatabaseTransaction), uow),
      registerProjectAsset: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        registerProjectAsset(context, input, new PostgresProjectAssetsRepository(uow.transaction as DatabaseTransaction)),
      assignProjectAsset: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        assignProjectAsset(context, input, new PostgresProjectAssetsRepository(uow.transaction as DatabaseTransaction),
          new PostgresProjectPlansRepository(uow.transaction as DatabaseTransaction)),
      getProjectAsset: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        getProjectAsset(context, input, new PostgresProjectAssetsRepository(uow.transaction as DatabaseTransaction)),
      transferProjectAsset: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        transferProjectAsset(context, input, new PostgresProjectAssetsRepository(uow.transaction as DatabaseTransaction)),
      getProjectAssetHandoffHistory: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        getProjectAssetHandoffHistory(context, input, new PostgresProjectAssetsRepository(uow.transaction as DatabaseTransaction)),
      acceptProjectDeliverable: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        acceptProjectDeliverable(context, input, new PostgresProjectPlansRepository(uow.transaction as DatabaseTransaction)),
      closeProject: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        closeProject(context, input, new PostgresProjectPlansRepository(uow.transaction as DatabaseTransaction)),
      getProjectCloseout: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        getProjectCloseout(context, input, new PostgresProjectPlansRepository(uow.transaction as DatabaseTransaction)),
      recordMilestoneProgress: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        recordMilestoneProgress(context, input, new PostgresProjectPlansRepository(uow.transaction as DatabaseTransaction)),
      getMilestoneReview: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        getMilestoneReview(context, input, new PostgresProjectPlansRepository(uow.transaction as DatabaseTransaction)),
      requestBudgetException: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        requestBudgetException(context, input, new PostgresProjectPlansRepository(uow.transaction as DatabaseTransaction), uow),
      getBudgetException: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        getBudgetException(context, input, new PostgresProjectPlansRepository(uow.transaction as DatabaseTransaction), uow),
      recordProjectRisk: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        recordProjectRisk(context, input, new PostgresProjectPlansRepository(uow.transaction as DatabaseTransaction)),
      escalateProjectRisk: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        escalateProjectRisk(context, input, new PostgresProjectPlansRepository(uow.transaction as DatabaseTransaction), uow),
      getProjectRiskForReview: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        getProjectRiskForReview(context, input, new PostgresProjectPlansRepository(uow.transaction as DatabaseTransaction), uow),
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
