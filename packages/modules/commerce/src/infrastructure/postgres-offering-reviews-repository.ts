import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  CollectOfferingReviewEvidenceInput, OfferingReview, OfferingReviewsRepository, RecordOfferingReviewDecisionInput,
} from '../application/offering-reviews.ts';

export class PostgresOfferingReviewsRepository implements OfferingReviewsRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async collect(context: ExecutionContext, input: CollectOfferingReviewEvidenceInput): ReturnType<OfferingReviewsRepository['collect']> {
    const inserted = await this.transaction.execute(sql`
      INSERT INTO commerce.offering_reviews
        (organization_id, id, offer_id, customer_feedback, delivery_outcomes, collected_at, collected_by)
      SELECT organization_id, ${input.reviewReference}, id, ${input.customerFeedback}, ${input.deliveryOutcomes},
        ${context.now}, ${context.principal.id}
      FROM commerce.order_offers
      WHERE organization_id = ${context.organizationId} AND id = ${input.offerId}
        AND published_by = ${context.principal.id} AND published_at <= ${context.now}
      ON CONFLICT (organization_id, id) DO NOTHING
      RETURNING id
    `);
    if (inserted.rows.length) return 'recorded';
    const existing = await this.transaction.execute<{ matches: boolean }>(sql`
      SELECT (offer_id = ${input.offerId} AND customer_feedback = ${input.customerFeedback}
        AND delivery_outcomes = ${input.deliveryOutcomes} AND collected_at <= ${context.now}) AS matches
      FROM commerce.offering_reviews
      WHERE organization_id = ${context.organizationId} AND id = ${input.reviewReference} AND collected_by = ${context.principal.id}
    `);
    const review = existing.rows[0];
    if (!review) return 'not_found';
    return review.matches ? 'recorded' : 'conflict';
  }

  async decide(context: ExecutionContext, input: RecordOfferingReviewDecisionInput): ReturnType<OfferingReviewsRepository['decide']> {
    const inserted = await this.transaction.execute(sql`
      INSERT INTO commerce.offering_review_decisions (organization_id, review_id, outcome, decided_at, decided_by)
      SELECT organization_id, id, ${input.outcome}, ${context.now}, ${context.principal.id}
      FROM commerce.offering_reviews
      WHERE organization_id = ${context.organizationId} AND id = ${input.reviewReference}
        AND collected_by = ${context.principal.id} AND collected_at <= ${context.now}
      ON CONFLICT (organization_id, review_id) DO NOTHING
      RETURNING review_id
    `);
    if (inserted.rows.length) return 'recorded';
    const existing = await this.transaction.execute<{ matches: boolean }>(sql`
      SELECT (outcome = ${input.outcome} AND decided_at <= ${context.now}) AS matches
      FROM commerce.offering_review_decisions
      WHERE organization_id = ${context.organizationId} AND review_id = ${input.reviewReference}
        AND decided_by = ${context.principal.id}
    `);
    const decision = existing.rows[0];
    if (!decision) return 'not_found';
    return decision.matches ? 'recorded' : 'conflict';
  }

  async read(context: ExecutionContext, reviewReference: string, assignedOwnerOnly: boolean): Promise<OfferingReview | undefined> {
    const result = await this.transaction.execute<CollectOfferingReviewEvidenceInput & { collectedAt: string | Date } & (
      | { outcome: null; decidedAt: null }
      | { outcome: RecordOfferingReviewDecisionInput['outcome']; decidedAt: string | Date }
    )>(sql`
      SELECT review.id AS "reviewReference", review.offer_id AS "offerId", review.customer_feedback AS "customerFeedback",
        review.delivery_outcomes AS "deliveryOutcomes", review.collected_at AS "collectedAt",
        decision.outcome, decision.decided_at AS "decidedAt"
      FROM commerce.offering_reviews review
      LEFT JOIN commerce.offering_review_decisions decision
        ON (decision.organization_id, decision.review_id) = (review.organization_id, review.id)
        AND decision.decided_at <= ${context.now}
      WHERE review.organization_id = ${context.organizationId} AND review.id = ${reviewReference} AND review.collected_at <= ${context.now}
        ${assignedOwnerOnly ? sql`AND review.collected_by = ${context.principal.id}` : sql``}
    `);
    const row = result.rows[0];
    if (!row) return undefined;
    const { collectedAt, outcome, decidedAt, ...evidence } = row;
    return {
      ...evidence, collectedAt: new Date(collectedAt), decision: outcome ? { outcome, decidedAt: new Date(decidedAt) } : null,
    };
  }
}
