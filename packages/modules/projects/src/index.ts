import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import {
  acceptProjectDeliverable, applyProjectPlanDecision, closeProject, escalateProjectRisk,
  getBudgetException, getMilestoneReview, getProjectCloseout, getProjectDeliverableAcceptanceReview,
  getProjectPlanForReview, getProjectRiskForReview, getScopeChangeForReview, proposeScopeChange,
  recordIncompleteProjectDeliverableAcceptance, recordMilestoneProgress, recordProjectRisk,
  requestBudgetException, submitProjectPlan, type ProjectPlanApproval,
} from './application/project-plans.ts';
import {
  assignProjectTask, confirmProjectMemberCapacity, getProjectPlanTaskAssignments, getProjectTask,
  getProjectTaskForecastReview, recordProjectTask, acknowledgeProjectTaskForecast, reportProjectTaskDelay,
} from './application/project-team.ts';
import { PostgresProjectTeamRepository } from './infrastructure/postgres-project-team-repository.ts';
export { PROJECT_CAPACITY_CONFIRM_ACTION } from './application/project-team.ts';
export type {
  AcknowledgeProjectTaskForecastInput, AssignProjectTaskInput, ConfirmProjectMemberCapacityInput, ProjectPlanTaskAssignment, ProjectTask,
  ReportProjectTaskDelayInput, ProjectTaskForecastReview, RecordProjectTaskInput,
} from './application/project-team.ts';
import {
  assignProjectAsset, getProjectAsset, getProjectAssetHandoffHistory, recordProjectAssetHandoff, registerProjectAsset,
} from './application/project-assets.ts';
import { PostgresProjectAssetsRepository } from './infrastructure/postgres-project-assets-repository.ts';
import { PostgresProjectPlansRepository } from './infrastructure/postgres-project-plans-repository.ts';

export {
  APPLY_PROJECT_PLAN_WORKFLOW_DECISION, PROJECT_BUDGET_EXCEPTION_ACTION, PROJECT_PLAN_APPROVAL_ACTION,
  PROJECT_RISK_DISPOSITION_ACTION, PROJECT_SCOPE_CHANGE_REVIEW_ACTION,
} from './application/project-plans.ts';
export type {
  AcceptProjectDeliverableInput, BudgetExceptionReview, CloseProjectInput, ProjectCloseoutReview,
  ProjectDeliverableAcceptanceReference, ProjectDeliverableAcceptanceReview, ProjectMilestoneInput, ProjectMilestoneReview,
  ProjectPlan, ProjectPlanDecisionInput, ProjectRiskReview, ProjectScopeChange, ProposeScopeChangeInput,
  RecordIncompleteProjectDeliverableAcceptanceInput, RecordMilestoneProgressInput, RecordProjectRiskInput,
  RequestBudgetExceptionInput, SubmitProjectPlanInput,
} from './application/project-plans.ts';

export type {
  AssignProjectAssetInput, ProjectAsset, ProjectAssetHandoff, RecordProjectAssetHandoffInput, RegisterProjectAssetInput,
} from './application/project-assets.ts';

type UnitOfWork = ProjectPlanApproval & { transaction: unknown };

export function createProjectsModule() {
  return {
    operations: {
      registerProjectAsset: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        registerProjectAsset(context, input, new PostgresProjectAssetsRepository(uow.transaction as DatabaseTransaction)),
      assignProjectAsset: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        assignProjectAsset(context, input, new PostgresProjectAssetsRepository(uow.transaction as DatabaseTransaction),
          new PostgresProjectPlansRepository(uow.transaction as DatabaseTransaction)),
      getProjectAsset: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        getProjectAsset(context, input, new PostgresProjectAssetsRepository(uow.transaction as DatabaseTransaction)),
      recordProjectAssetHandoff: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        recordProjectAssetHandoff(context, input, new PostgresProjectAssetsRepository(uow.transaction as DatabaseTransaction)),
      getProjectAssetHandoffHistory: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        getProjectAssetHandoffHistory(context, input, new PostgresProjectAssetsRepository(uow.transaction as DatabaseTransaction)),
      acceptProjectDeliverable: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        acceptProjectDeliverable(context, input, new PostgresProjectPlansRepository(uow.transaction as DatabaseTransaction)),
      recordIncompleteProjectDeliverableAcceptance: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        recordIncompleteProjectDeliverableAcceptance(context, input, new PostgresProjectPlansRepository(uow.transaction as DatabaseTransaction)),
      getProjectDeliverableAcceptanceReview: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        getProjectDeliverableAcceptanceReview(context, input, new PostgresProjectPlansRepository(uow.transaction as DatabaseTransaction)),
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
      recordProjectTask: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        recordProjectTask(context, input, new PostgresProjectTeamRepository(uow.transaction as DatabaseTransaction),
          new PostgresProjectPlansRepository(uow.transaction as DatabaseTransaction)),
      confirmProjectMemberCapacity: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        confirmProjectMemberCapacity(context, input, new PostgresProjectTeamRepository(uow.transaction as DatabaseTransaction),
          new PostgresProjectPlansRepository(uow.transaction as DatabaseTransaction)),
      assignProjectTask: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        assignProjectTask(context, input, new PostgresProjectTeamRepository(uow.transaction as DatabaseTransaction),
          new PostgresProjectPlansRepository(uow.transaction as DatabaseTransaction)),
      getProjectTask: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        getProjectTask(context, input, new PostgresProjectTeamRepository(uow.transaction as DatabaseTransaction),
          new PostgresProjectPlansRepository(uow.transaction as DatabaseTransaction)),
      getProjectPlanTaskAssignments: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        getProjectPlanTaskAssignments(context, input, new PostgresProjectTeamRepository(uow.transaction as DatabaseTransaction),
          new PostgresProjectPlansRepository(uow.transaction as DatabaseTransaction)),
      reportProjectTaskDelay: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        reportProjectTaskDelay(context, input, new PostgresProjectTeamRepository(uow.transaction as DatabaseTransaction)),
      acknowledgeProjectTaskForecast: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        acknowledgeProjectTaskForecast(context, input, new PostgresProjectTeamRepository(uow.transaction as DatabaseTransaction),
          new PostgresProjectPlansRepository(uow.transaction as DatabaseTransaction)),
      getProjectTaskForecastReview: (context: ExecutionContext, input: unknown, uow: UnitOfWork) =>
        getProjectTaskForecastReview(context, input, new PostgresProjectTeamRepository(uow.transaction as DatabaseTransaction),
          new PostgresProjectPlansRepository(uow.transaction as DatabaseTransaction)),
    },
  };
}

export function applyProjectPlanDecisionInTransaction(context: ExecutionContext, input: unknown, transaction: unknown) {
  return applyProjectPlanDecision(context, input, new PostgresProjectPlansRepository(transaction as DatabaseTransaction));
}
