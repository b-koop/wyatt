import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  ProjectPlan, ProjectPlanDecisionInput, ProjectPlansRepository, SubmitProjectPlanInput,
} from '../application/project-plans.ts';

export class PostgresProjectPlansRepository implements ProjectPlansRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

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
