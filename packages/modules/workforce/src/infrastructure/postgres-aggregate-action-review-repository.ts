import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  AggregateActionReviewRepository, PresentAggregateTrendInput, RecordAggregateActionReviewInput, SolelyAutomatedAssessment, StoredAggregateActionReview,
} from '../application/aggregate-action-review.ts';

function scope(context: ExecutionContext, reportId: string) {
  return sql`organization_id = ${context.organizationId}::uuid AND report_id = ${reportId}::uuid AND submitted_at <= ${context.now}`;
}

export class PostgresAggregateActionReviewRepository implements AggregateActionReviewRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async submit(context: ExecutionContext, reportId: string, reference: string, decisionReview?: PresentAggregateTrendInput['decisionReview']) {
    const reviewContext = decisionReview ? JSON.stringify(decisionReview) : null;
    const result = await this.transaction.execute(sql`
      INSERT INTO workforce.aggregate_action_reviews (organization_id, report_id, proposal_reference, submitted_by, submitted_at, decision_context)
      VALUES (${context.organizationId}::uuid, ${reportId}::uuid, ${reference}, ${context.principal.id}, ${context.now}, ${reviewContext}::jsonb)
      ON CONFLICT (organization_id, report_id) DO NOTHING RETURNING report_id
    `);
    if (result.rows.length > 0) return true;
    const existing = await this.transaction.execute(sql`
      SELECT 1 FROM workforce.aggregate_action_reviews
      WHERE ${scope(context, reportId)} AND submitted_by = ${context.principal.id} AND proposal_reference = ${reference}
        AND decision_context IS NOT DISTINCT FROM ${reviewContext}::jsonb
    `);
    return existing.rows.length > 0;
  }

  async read(context: ExecutionContext, reportId: string, forReview: boolean) {
    const submitterScope = forReview
      ? sql`submitted_by <> ${context.principal.id} AND decision_context IS NOT NULL`
      : sql`submitted_by = ${context.principal.id}`;
    const result = await this.transaction.execute<StoredAggregateActionReview>(sql`
      SELECT proposal_reference AS "proposalReference", human_review_reference AS "humanReviewReference", legal_review_reference AS "legalReviewReference", decision_context AS "decisionReview",
        CASE WHEN automated_assessed_at <= ${context.now} THEN automated_assessment END AS "automatedAssessment"
      FROM workforce.aggregate_action_reviews WHERE ${scope(context, reportId)} AND ${submitterScope}
    `);
    return result.rows[0];
  }

  async recordAutomatedAssessment(context: ExecutionContext, reportId: string, assessment: SolelyAutomatedAssessment) {
    const result = await this.transaction.execute(sql`
      UPDATE workforce.aggregate_action_reviews
      SET automated_assessment = ${JSON.stringify(assessment)}::jsonb, automated_assessed_at = ${context.now}
      WHERE ${scope(context, reportId)} AND submitted_by <> ${context.principal.id}
        AND human_reviewer IS DISTINCT FROM ${context.principal.id}
        AND (legal_reviewer IS NULL OR legal_reviewer = ${context.principal.id})
        AND decision_context @> '{"source":"automated_score","solelyAutomatedSignificantEffects":true}'::jsonb
        AND automated_assessment IS NULL
      RETURNING report_id
    `);
    return result.rows.length > 0;
  }

  async record(context: ExecutionContext, input: RecordAggregateActionReviewInput) {
    const columns = input.kind === 'human'
      ? { reference: sql`human_review_reference`, reviewer: sql`human_reviewer`, other: sql`legal_reviewer` }
      : { reference: sql`legal_review_reference`, reviewer: sql`legal_reviewer`, other: sql`human_reviewer` };
    const assessmentReviewerScope = input.kind === 'human'
      ? sql`(automated_assessment ->> 'assessedBy') IS DISTINCT FROM ${context.principal.id}`
      : sql`(automated_assessment IS NULL OR automated_assessment ->> 'assessedBy' = ${context.principal.id})`;
    const result = await this.transaction.execute(sql`
      UPDATE workforce.aggregate_action_reviews
      SET ${columns.reference} = ${input.reviewReference}, ${columns.reviewer} = ${context.principal.id}
      WHERE ${scope(context, input.reportId)} AND submitted_by <> ${context.principal.id}
        AND ${columns.other} IS DISTINCT FROM ${context.principal.id}
        AND ${assessmentReviewerScope}
        AND (${columns.reference} IS NULL OR (${columns.reference} = ${input.reviewReference} AND ${columns.reviewer} = ${context.principal.id}))
      RETURNING report_id
    `);
    return result.rows.length > 0;
  }
}
