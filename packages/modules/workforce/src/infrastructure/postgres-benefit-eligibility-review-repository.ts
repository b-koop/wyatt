import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  BenefitEligibilityReview, BenefitEligibilityReviewRepository, BenefitEligibilityReviewTarget, RecordBenefitEligibilityReviewInput,
} from '../application/benefit-eligibility-review.ts';

import type { HealthContinuationEvent } from '../application/health-continuation-review.ts';

type ReviewRow = Omit<BenefitEligibilityReview, 'reviewedAt' | 'coverageStatus'> & { reviewedAt: string };

export class PostgresBenefitEligibilityReviewRepository implements BenefitEligibilityReviewRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async findHealthContinuationEvent(context: ExecutionContext, target: BenefitEligibilityReviewTarget): Promise<HealthContinuationEvent | undefined> {
    const result = await this.transaction.execute<HealthContinuationEvent>(sql`
      SELECT event.effective_date::text AS "employmentEndedOn", offer.plan_document_reference AS "planDocumentReference"
      FROM workforce.employee_enrollment_offers offer
      JOIN workforce.employee_profile_status_history event
        ON event.organization_id = offer.organization_id AND event.profile_id = offer.employee_profile_id
      WHERE offer.organization_id = ${context.organizationId}::uuid AND offer.id = ${target.enrollmentId}::uuid
        AND event.id = ${target.statusChangeId}::uuid AND event.status = 'ended'
        AND event.recorded_at <= ${context.now} AND event.effective_date <= (${context.now}::timestamptz AT TIME ZONE 'UTC')::date
        AND offer.published_at <= ${context.now}
    `);
    return result.rows[0];
  }

  async record(context: ExecutionContext, input: RecordBenefitEligibilityReviewInput): Promise<boolean> {
    const result = await this.transaction.execute(sql`
      INSERT INTO workforce.benefit_eligibility_reviews
        (organization_id, enrollment_id, status_change_id, outcome, effective_on, rationale, reviewed_at, reviewed_by)
      SELECT offer.organization_id, offer.id, event.id, ${input.outcome}, ${input.effectiveOn}::date,
        ${input.rationale}, ${context.now}, ${context.principal.id}
      FROM workforce.employee_enrollment_offers offer
      JOIN workforce.employee_profile_status_history event
        ON event.organization_id = offer.organization_id AND event.profile_id = offer.employee_profile_id
      WHERE offer.organization_id = ${context.organizationId}::uuid AND offer.id = ${input.enrollmentId}::uuid
        AND event.id = ${input.statusChangeId}::uuid AND event.recorded_at <= ${context.now}
        AND offer.published_at <= ${context.now} AND ${input.effectiveOn}::date >= event.effective_date
      ON CONFLICT DO NOTHING
      RETURNING status_change_id
    `);
    return result.rows.length > 0;
  }

  async find(context: ExecutionContext, input: BenefitEligibilityReviewTarget): Promise<BenefitEligibilityReview | undefined> {
    const result = await this.transaction.execute<ReviewRow>(sql`
      SELECT review.enrollment_id AS "enrollmentId", review.status_change_id AS "statusChangeId", review.outcome,
        review.effective_on::text AS "effectiveOn", review.rationale, review.reviewed_at AS "reviewedAt",
        offer.plan_document_reference AS "planDocumentReference"
      FROM workforce.benefit_eligibility_reviews review
      JOIN workforce.employee_enrollment_offers offer
        ON offer.organization_id = review.organization_id AND offer.id = review.enrollment_id
      WHERE review.organization_id = ${context.organizationId}::uuid AND review.enrollment_id = ${input.enrollmentId}::uuid
        AND review.status_change_id = ${input.statusChangeId}::uuid
    `);
    const row = result.rows[0];
    return row && { ...row, reviewedAt: new Date(row.reviewedAt), coverageStatus: 'unconfirmed' };
  }
}
