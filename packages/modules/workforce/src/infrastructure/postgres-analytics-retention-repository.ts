import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  AnalyticsRetentionDecision, AnalyticsRetentionDecisionInput, AnalyticsRetentionRepository, AnalyticsRetentionRule,
} from '../application/analytics-retention.ts';

type DecisionRow = Omit<AnalyticsRetentionDecision, 'outcome'> & {
  outcome: AnalyticsRetentionDecision['outcome'];
  exceptionReason: string | null;
  nextReviewOn: string | null;
};

export class PostgresAnalyticsRetentionRepository implements AnalyticsRetentionRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async register(context: ExecutionContext, rule: AnalyticsRetentionRule) {
    const result = await this.transaction.execute(sql`
      INSERT INTO workforce.analytics_retention_rules
        (organization_id, dataset_id, purpose, policy_reference, owner_principal_id, retention_ends_on, registered_at)
      VALUES (${context.organizationId}::uuid, ${rule.datasetId}::uuid, ${rule.purpose}, ${rule.policyReference},
        ${rule.ownerPrincipalId}, ${rule.retentionEndsOn}::date, ${context.now})
      ON CONFLICT (organization_id, dataset_id) DO NOTHING RETURNING dataset_id
    `);
    return result.rows.length > 0;
  }

  async findOwnedRule(context: ExecutionContext, datasetId: string) {
    const result = await this.transaction.execute<AnalyticsRetentionRule>(sql`
      SELECT dataset_id AS "datasetId", purpose, policy_reference AS "policyReference",
        owner_principal_id AS "ownerPrincipalId", retention_ends_on::text AS "retentionEndsOn"
      FROM workforce.analytics_retention_rules
      WHERE organization_id = ${context.organizationId}::uuid AND dataset_id = ${datasetId}::uuid
        AND owner_principal_id = ${context.principal.id} AND registered_at <= ${context.now}
    `);
    return result.rows[0];
  }

  async latestDecision(context: ExecutionContext, datasetId: string): Promise<AnalyticsRetentionDecision | null> {
    const result = await this.transaction.execute<DecisionRow>(sql`
      SELECT dataset_id AS "datasetId", review_on::text AS "reviewOn", legal_basis AS "legalBasis", safeguards, outcome,
        exception_reason AS "exceptionReason", next_review_on::text AS "nextReviewOn",
        reviewed_by AS "reviewedBy", reviewed_at AS "reviewedAt"
      FROM workforce.analytics_retention_decisions
      WHERE organization_id = ${context.organizationId}::uuid AND dataset_id = ${datasetId}::uuid
        AND reviewed_at <= ${context.now}
      ORDER BY review_on DESC LIMIT 1
    `);
    const row = result.rows[0];
    if (!row) return null;
    const { exceptionReason, nextReviewOn, outcome, ...decision } = row;
    const common = { ...decision, reviewedAt: new Date(decision.reviewedAt) };
    return outcome === 'retain_exception'
      ? { ...common, outcome, exceptionReason: exceptionReason!, nextReviewOn: nextReviewOn! }
      : { ...common, outcome };
  }

  async record(context: ExecutionContext, decision: AnalyticsRetentionDecisionInput) {
    const { datasetId, reviewOn, legalBasis, safeguards, outcome } = decision;
    const { exceptionReason, nextReviewOn } = outcome === 'retain_exception' ? decision : {};
    const result = await this.transaction.execute(sql`
      INSERT INTO workforce.analytics_retention_decisions
        (organization_id, dataset_id, review_on, legal_basis, safeguards, outcome, exception_reason, next_review_on, reviewed_by, reviewed_at)
      VALUES (${context.organizationId}::uuid, ${datasetId}::uuid, ${reviewOn}::date, ${legalBasis}, ${safeguards}, ${outcome},
        ${exceptionReason ?? null}, ${nextReviewOn ?? null}::date, ${context.principal.id}, ${context.now})
      ON CONFLICT (organization_id, dataset_id, review_on) DO NOTHING RETURNING dataset_id
    `);
    return result.rows.length > 0;
  }
}
