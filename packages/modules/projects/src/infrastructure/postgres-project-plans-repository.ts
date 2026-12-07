import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  AcceptProjectDeliverableInput, BudgetExceptionRecord, CloseoutRecord, ProjectDeliverableAcceptanceReference,
  ProjectDeliverableAcceptanceReview, ProjectMilestoneInput, ProjectPlan, ProjectPlanDecisionInput,
  ProjectPlansRepository, ProjectRiskRecord, ProjectScopeChange, ProposeScopeChangeInput,
  RecordIncompleteProjectDeliverableAcceptanceInput, RecordMilestoneProgressInput, RecordProjectRiskInput,
  SubmitProjectPlanInput,
} from '../application/project-plans.ts';

export class PostgresProjectPlansRepository implements ProjectPlansRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}
  private async lockDeliverableAcceptance(context: ExecutionContext, planId: string, deliverableIndex: number) {
    const lockKey = `${context.organizationId}:${planId}:${deliverableIndex}`;
    await this.transaction.execute(sql`
      SELECT pg_advisory_xact_lock(hashtextextended(${lockKey}, 0))
    `);
  }


  async submit(context: ExecutionContext, input: SubmitProjectPlanInput): ReturnType<ProjectPlansRepository['submit']> {
    const { planId, ...proposal } = input;
    const inserted = await this.transaction.execute(sql`
      INSERT INTO projects.project_plans (organization_id, id, proposal, submitted_by, submitted_at)
      VALUES (${context.organizationId}, ${planId}, ${JSON.stringify(proposal)}::jsonb, ${context.principal.id}, ${context.now})
      ON CONFLICT (organization_id, id) DO NOTHING RETURNING id
    `);
    if (inserted.rows.length) return 'created';

    const existing = await this.transaction.execute(sql`
      SELECT 1 FROM projects.project_plans
      WHERE organization_id = ${context.organizationId} AND id = ${planId}
        AND submitted_by = ${context.principal.id} AND proposal = ${JSON.stringify(proposal)}::jsonb
        AND submitted_at <= ${context.now}
    `);
    return existing.rows.length ? 'retry' : 'conflict';
  }

  async acceptDeliverable(context: ExecutionContext, { planId, deliverableIndex, evidence }: AcceptProjectDeliverableInput): Promise<boolean> {
    await this.lockDeliverableAcceptance(context, planId, deliverableIndex);
    const inserted = await this.transaction.execute(sql`
      INSERT INTO projects.deliverable_acceptances (organization_id, plan_id, deliverable_index, accepted_by, accepted_at, evidence)
      VALUES (${context.organizationId}, ${planId}, ${deliverableIndex}, ${context.principal.id}, ${context.now}, ${evidence})
      ON CONFLICT (organization_id, plan_id, deliverable_index) DO NOTHING RETURNING plan_id
    `);
    if (inserted.rows.length) return true;
    const retry = await this.transaction.execute(sql`
      SELECT 1 FROM projects.deliverable_acceptances
      WHERE organization_id = ${context.organizationId} AND plan_id = ${planId} AND deliverable_index = ${deliverableIndex}
        AND accepted_by = ${context.principal.id} AND evidence = ${evidence} AND accepted_at <= ${context.now}
    `);
    return retry.rows.length > 0;
  }

  async recordIncompleteAcceptance(
    context: ExecutionContext, { planId, deliverableIndex, unmetCriterion }: RecordIncompleteProjectDeliverableAcceptanceInput,
  ): Promise<boolean> {
    await this.lockDeliverableAcceptance(context, planId, deliverableIndex);
    const inserted = await this.transaction.execute(sql`
      INSERT INTO projects.deliverable_acceptance_reviews (
        organization_id, plan_id, deliverable_index, decision, unmet_criterion, actor_principal_id, decided_at
      )
      SELECT ${context.organizationId}, ${planId}, ${deliverableIndex}, 'incomplete', ${unmetCriterion},
        ${context.principal.id}, ${context.now}
      WHERE NOT EXISTS (
        SELECT 1 FROM projects.deliverable_acceptances
        WHERE organization_id = ${context.organizationId} AND plan_id = ${planId}
          AND deliverable_index = ${deliverableIndex}
      )
      ON CONFLICT (organization_id, plan_id, deliverable_index) DO NOTHING
      RETURNING plan_id
    `);
    if (inserted.rows.length) return true;
    const retry = await this.transaction.execute(sql`
      SELECT 1 FROM projects.deliverable_acceptance_reviews
      WHERE organization_id = ${context.organizationId} AND plan_id = ${planId}
        AND deliverable_index = ${deliverableIndex} AND decision = 'incomplete'
        AND unmet_criterion = ${unmetCriterion} AND actor_principal_id = ${context.principal.id}
        AND decided_at <= ${context.now}
    `);
    return retry.rows.length > 0;
  }

  async readAcceptanceReview(
    context: ExecutionContext, { planId, deliverableIndex }: ProjectDeliverableAcceptanceReference,
  ): Promise<ProjectDeliverableAcceptanceReview | undefined> {
    const result = await this.transaction.execute<{
      decision: 'incomplete';
      unmetCriterion: string;
      actorPrincipalId: string;
      decidedAt: Date | string;
    }>(sql`
      SELECT decision, unmet_criterion AS "unmetCriterion", actor_principal_id AS "actorPrincipalId",
        decided_at AS "decidedAt"
      FROM projects.deliverable_acceptance_reviews
      WHERE organization_id = ${context.organizationId} AND plan_id = ${planId}
        AND deliverable_index = ${deliverableIndex} AND decided_at <= ${context.now}
    `);
    const row = result.rows[0];
    return row ? {
      planId, deliverableIndex, ...row,
      decidedAt: row.decidedAt instanceof Date ? row.decidedAt : new Date(row.decidedAt),
    } : undefined;
  }

  async listAcceptedDeliverables(context: ExecutionContext, planId: string) {
    const result = await this.transaction.execute<{ deliverable_index: string | number }>(sql`
      SELECT deliverable_index FROM projects.deliverable_acceptances
      WHERE organization_id = ${context.organizationId} AND plan_id = ${planId} AND accepted_at <= ${context.now}
    `);
    return result.rows.map(({ deliverable_index }) => Number(deliverable_index));
  }

  async closeProject(context: ExecutionContext, input: Omit<CloseoutRecord, 'closedAt'>): Promise<boolean> {
    const { planId, ...summary } = input;
    const encoded = JSON.stringify(summary);
    const inserted = await this.transaction.execute(sql`
      INSERT INTO projects.project_closeouts (organization_id, plan_id, summary, closed_at)
      VALUES (${context.organizationId}, ${planId}, ${encoded}::jsonb, ${context.now})
      ON CONFLICT (organization_id, plan_id) DO NOTHING RETURNING plan_id
    `);
    if (inserted.rows.length) return true;
    const retry = await this.transaction.execute(sql`
      SELECT 1 FROM projects.project_closeouts
      WHERE organization_id = ${context.organizationId} AND plan_id = ${planId}
        AND summary = ${encoded}::jsonb AND closed_at <= ${context.now}
    `);
    return retry.rows.length > 0;
  }

  async readCloseout(context: ExecutionContext, planId: string): Promise<CloseoutRecord | undefined> {
    const result = await this.transaction.execute<{
      summary: Omit<CloseoutRecord, 'planId' | 'closedAt'>;
      closedAt: Date | string;
    }>(sql`
      SELECT summary, closed_at AS "closedAt" FROM projects.project_closeouts
      WHERE organization_id = ${context.organizationId} AND plan_id = ${planId} AND closed_at <= ${context.now}
    `);
    const row = result.rows[0];
    if (row) return { ...row.summary, planId, closedAt: new Date(row.closedAt) };
  }

  async recordMilestoneProgress(context: ExecutionContext, input: RecordMilestoneProgressInput): Promise<boolean> {
    const { planId, milestoneIndex, ownerPrincipalId, forecastDate, completed } = input;
    const inserted = await this.transaction.execute(sql`
      INSERT INTO projects.milestone_progress (
        organization_id, plan_id, milestone_index, recorded_at, owner_principal_id, forecast_date, completed
      ) VALUES (${context.organizationId}, ${planId}, ${milestoneIndex}, ${context.now}, ${ownerPrincipalId}, ${forecastDate}, ${completed})
      ON CONFLICT (organization_id, plan_id, milestone_index, recorded_at) DO NOTHING RETURNING plan_id
    `);
    if (inserted.rows.length) return true;
    const retry = await this.transaction.execute(sql`
      SELECT 1 FROM projects.milestone_progress
      WHERE organization_id = ${context.organizationId} AND plan_id = ${planId} AND milestone_index = ${milestoneIndex}
        AND recorded_at = ${context.now} AND owner_principal_id = ${ownerPrincipalId}
        AND forecast_date = ${forecastDate} AND completed = ${completed}
    `);
    return retry.rows.length > 0;
  }

  async readMilestoneProgress(context: ExecutionContext, { planId, milestoneIndex }: ProjectMilestoneInput) {
    const result = await this.transaction.execute<{
      ownerPrincipalId: string;
      forecastDate: string;
      completed: boolean;
      recordedAt: Date | string;
    }>(sql`
      SELECT owner_principal_id AS "ownerPrincipalId", to_char(forecast_date, 'YYYY-MM-DD') AS "forecastDate",
        completed, recorded_at AS "recordedAt"
      FROM projects.milestone_progress
      WHERE organization_id = ${context.organizationId} AND plan_id = ${planId} AND milestone_index = ${milestoneIndex}
        AND recorded_at <= ${context.now}
      ORDER BY recorded_at DESC LIMIT 1
    `);
    const row = result.rows[0];
    if (row) return { ...row, recordedAt: new Date(row.recordedAt) };
  }

  async requestBudgetException(context: ExecutionContext, input: Omit<BudgetExceptionRecord, 'requestedAt'>): ReturnType<ProjectPlansRepository['requestBudgetException']> {
    const { planId, exceptionId, ...details } = input;
    const encoded = JSON.stringify(details);
    const inserted = await this.transaction.execute(sql`
      INSERT INTO projects.budget_exceptions (organization_id, id, plan_id, details, requested_at)
      VALUES (${context.organizationId}, ${exceptionId}, ${planId}, ${encoded}::jsonb, ${context.now})
      ON CONFLICT (organization_id, id) DO NOTHING RETURNING id
    `);
    if (inserted.rows.length) return 'created';
    const retry = await this.transaction.execute(sql`
      SELECT 1 FROM projects.budget_exceptions
      WHERE organization_id = ${context.organizationId} AND id = ${exceptionId}
        AND plan_id = ${planId} AND details = ${encoded}::jsonb AND requested_at <= ${context.now}
    `);
    return retry.rows.length ? 'retry' : 'conflict';
  }

  async readBudgetException(context: ExecutionContext, exceptionId: string): Promise<BudgetExceptionRecord | undefined> {
    const result = await this.transaction.execute<{
      planId: string;
      details: Omit<BudgetExceptionRecord, 'exceptionId' | 'planId' | 'requestedAt'>;
      requestedAt: Date | string;
    }>(sql`
      SELECT plan_id AS "planId", details, requested_at AS "requestedAt"
      FROM projects.budget_exceptions
      WHERE organization_id = ${context.organizationId} AND id = ${exceptionId} AND requested_at <= ${context.now}
    `);
    const row = result.rows[0];
    if (row) return { ...row.details, exceptionId, planId: row.planId, requestedAt: new Date(row.requestedAt) };
  }

  async recordRisk(context: ExecutionContext, input: RecordProjectRiskInput): Promise<boolean> {
    const { riskId, planId, ...details } = input;
    const encoded = JSON.stringify(details);
    const inserted = await this.transaction.execute(sql`
      INSERT INTO projects.project_risks (organization_id, id, plan_id, details, recorded_at)
      VALUES (${context.organizationId}, ${riskId}, ${planId}, ${encoded}::jsonb, ${context.now})
      ON CONFLICT (organization_id, id) DO NOTHING RETURNING id
    `);
    if (inserted.rows.length) return true;
    const retry = await this.transaction.execute(sql`
      SELECT 1 FROM projects.project_risks
      WHERE organization_id = ${context.organizationId} AND id = ${riskId}
        AND plan_id = ${planId} AND details = ${encoded}::jsonb AND recorded_at <= ${context.now}
    `);
    return retry.rows.length > 0;
  }

  async readRisk(context: ExecutionContext, riskId: string): Promise<ProjectRiskRecord | undefined> {
    const result = await this.transaction.execute<{
      planId: string;
      details: Omit<RecordProjectRiskInput, 'riskId' | 'planId'>;
      recordedAt: Date | string;
      escalatedAt: Date | string | null;
    }>(sql`
      SELECT plan_id AS "planId", details, recorded_at AS "recordedAt",
        escalated_at AS "escalatedAt"
      FROM projects.project_risks
      WHERE organization_id = ${context.organizationId} AND id = ${riskId} AND recorded_at <= ${context.now}
    `);
    const row = result.rows[0];
    if (row) return {
      ...row.details, riskId, planId: row.planId, recordedAt: new Date(row.recordedAt),
      escalatedAt: row.escalatedAt ? new Date(row.escalatedAt) : null,
    };
  }

  async markRiskEscalated(context: ExecutionContext, riskId: string): Promise<boolean> {
    const updated = await this.transaction.execute(sql`
      UPDATE projects.project_risks SET escalated_at = ${context.now}
      WHERE organization_id = ${context.organizationId} AND id = ${riskId} AND escalated_at IS NULL
      RETURNING id
    `);
    return updated.rows.length > 0;
  }

  async proposeChange(context: ExecutionContext, input: ProposeScopeChangeInput): ReturnType<ProjectPlansRepository['proposeChange']> {
    const { changeId, planId, deliverable } = input;
    const impacts = JSON.stringify(input.impacts);
    const inserted = await this.transaction.execute(sql`
      INSERT INTO projects.project_scope_changes (organization_id, id, plan_id, deliverable, impacts, submitted_by, submitted_at)
      VALUES (${context.organizationId}, ${changeId}, ${planId}, ${deliverable}, ${impacts}::jsonb, ${context.principal.id}, ${context.now})
      ON CONFLICT (organization_id, id) DO NOTHING RETURNING id
    `);
    if (inserted.rows.length) return 'created';

    const existing = await this.transaction.execute(sql`
      SELECT 1 FROM projects.project_scope_changes
      WHERE organization_id = ${context.organizationId} AND id = ${changeId}
        AND plan_id = ${planId} AND deliverable = ${deliverable} AND impacts = ${impacts}::jsonb
        AND submitted_by = ${context.principal.id} AND submitted_at <= ${context.now}
    `);
    return existing.rows.length ? 'retry' : 'conflict';
  }

  async readChange(context: ExecutionContext, changeId: string): Promise<ProjectScopeChange | undefined> {
    const result = await this.transaction.execute<Omit<ProjectScopeChange, 'changeId' | 'submittedAt'> & { submittedAt: string | Date }>(sql`
      SELECT plan_id AS "planId", deliverable, impacts, submitted_at AS "submittedAt"
      FROM projects.project_scope_changes
      WHERE organization_id = ${context.organizationId} AND id = ${changeId} AND submitted_at <= ${context.now}
    `);
    const row = result.rows[0];
    if (row) return { ...row, changeId, submittedAt: new Date(row.submittedAt) };
  }

  async read(context: ExecutionContext, planId: string): Promise<ProjectPlan | undefined> {
    const result = await this.transaction.execute<
      { proposal: Omit<SubmitProjectPlanInput, 'planId'>; submittedAt: string | Date } & (
        | { outcome: null; reasons: null; recordedAt: null }
        | { outcome: ProjectPlanDecisionInput['outcome']; reasons: string[]; recordedAt: string | Date }
      )
    >(sql`
      SELECT plan.proposal, plan.submitted_at AS "submittedAt", decision.outcome, decision.reasons,
        decision.recorded_at AS "recordedAt"
      FROM projects.project_plans plan
      LEFT JOIN projects.project_plan_decisions decision
        ON (decision.organization_id, decision.plan_id) = (plan.organization_id, plan.id)
        AND decision.recorded_at <= ${context.now}
      WHERE plan.organization_id = ${context.organizationId} AND plan.id = ${planId} AND plan.submitted_at <= ${context.now}
    `);
    const row = result.rows[0];
    if (row) return {
      ...row.proposal, planId, submittedAt: new Date(row.submittedAt), status: row.outcome ?? 'pending_approval',
      decision: row.outcome ? { reasons: row.reasons, recordedAt: new Date(row.recordedAt) } : null,
    };
  }

  async applyDecision(context: ExecutionContext, input: ProjectPlanDecisionInput) {
    const reasons = JSON.stringify(input.reasons);
    const inserted = await this.transaction.execute(sql`
      INSERT INTO projects.project_plan_decisions (organization_id, plan_id, outcome, reasons, recorded_at)
      SELECT organization_id, id, ${input.outcome}, ${reasons}::jsonb, ${context.now}
      FROM projects.project_plans
      WHERE organization_id = ${context.organizationId} AND id = ${input.planId} AND submitted_at <= ${context.now}
      ON CONFLICT (organization_id, plan_id) DO NOTHING RETURNING plan_id
    `);
    if (inserted.rows.length) return true;

    const existing = await this.transaction.execute(sql`
      SELECT 1 FROM projects.project_plan_decisions
      WHERE organization_id = ${context.organizationId} AND plan_id = ${input.planId}
        AND outcome = ${input.outcome} AND reasons = ${reasons}::jsonb AND recorded_at <= ${context.now}
    `);
    return existing.rows.length > 0;
  }
}
