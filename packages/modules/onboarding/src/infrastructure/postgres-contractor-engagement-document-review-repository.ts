import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext, PrincipalId } from '@wyatt/kernel';
import type { ContractorDocumentReview, ContractorDocumentReviewRepository, AssignContractorDocumentReviewInput } from '../application/contractor-engagement-document-review.ts';

type ReviewRow = {
  id: string;
  onboardingId: string;
  engagementId: string;
  contractorPrincipalId: PrincipalId;
  documentIds: string[];
  instructions: string;
};
function fromRow(row: ReviewRow): ContractorDocumentReview {
  return { ...row, status: 'outstanding' };
}

export class PostgresContractorEngagementDocumentReviewRepository implements ContractorDocumentReviewRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async assign(context: ExecutionContext, input: AssignContractorDocumentReviewInput) {
    const documentIds = sql.join(input.documentIds.map((id) => sql`${id}::uuid`), sql`, `);
    const result = await this.transaction.execute<ReviewRow>(sql`
      WITH assigned AS (
        INSERT INTO onboarding.contractor_document_reviews (
          organization_id, id, contractor_onboarding_id, engagement_id, document_ids, instructions, assigned_by
        )
        SELECT onboarding.organization_id, gen_random_uuid(), onboarding.id, ${input.engagementId}::uuid,
          ARRAY[${documentIds}], ${input.instructions}, ${context.principal.id}
        FROM onboarding.contractor_onboardings onboarding
        WHERE onboarding.organization_id = ${context.organizationId}::uuid
          AND onboarding.id = ${input.onboardingId}::uuid
        RETURNING id, organization_id, contractor_onboarding_id, engagement_id, document_ids, instructions
      )
      SELECT assigned.id, assigned.contractor_onboarding_id AS "onboardingId", assigned.engagement_id AS "engagementId",
        onboarding.contractor_principal_id AS "contractorPrincipalId", assigned.document_ids AS "documentIds", assigned.instructions
      FROM assigned
      JOIN onboarding.contractor_onboardings onboarding
        ON onboarding.organization_id = assigned.organization_id AND onboarding.id = assigned.contractor_onboarding_id
    `);
    const row = result.rows[0];
    return row ? fromRow(row) : undefined;
  }

  async listOwn(context: ExecutionContext) {
    const result = await this.transaction.execute<ReviewRow>(sql`
      SELECT review.id, review.contractor_onboarding_id AS "onboardingId", review.engagement_id AS "engagementId",
        onboarding.contractor_principal_id AS "contractorPrincipalId", review.document_ids AS "documentIds", review.instructions
      FROM onboarding.contractor_document_reviews review
      JOIN onboarding.contractor_onboardings onboarding
        ON onboarding.organization_id = review.organization_id AND onboarding.id = review.contractor_onboarding_id
      WHERE review.organization_id = ${context.organizationId}::uuid
        AND onboarding.contractor_principal_id = ${context.principal.id}
      ORDER BY review.created_at, review.id
    `);
    return result.rows.map(fromRow);
  }

  async findOwn(context: ExecutionContext, reviewId: string) {
    const result = await this.transaction.execute<ReviewRow>(sql`
      SELECT review.id, review.contractor_onboarding_id AS "onboardingId", review.engagement_id AS "engagementId",
        onboarding.contractor_principal_id AS "contractorPrincipalId", review.document_ids AS "documentIds", review.instructions
      FROM onboarding.contractor_document_reviews review
      JOIN onboarding.contractor_onboardings onboarding
        ON onboarding.organization_id = review.organization_id AND onboarding.id = review.contractor_onboarding_id
      WHERE review.organization_id = ${context.organizationId}::uuid
        AND review.id = ${reviewId}::uuid AND onboarding.contractor_principal_id = ${context.principal.id}
    `);
    const row = result.rows[0];
    return row ? fromRow(row) : undefined;
  }
}
