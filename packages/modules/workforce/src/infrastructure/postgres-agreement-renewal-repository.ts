import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  AgreementRenewalRepository, AgreementRenewalReview, OwnContractorRenewalProposal, RecordAgreementTermInput, ReviewAgreementRenewalInput,
} from '../application/agreement-renewal.ts';

export class PostgresAgreementRenewalRepository implements AgreementRenewalRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async recordTerm(context: ExecutionContext, input: RecordAgreementTermInput) {
    const eligibleRecord = input.employeeAgreementId !== undefined
      ? sql`
        SELECT id FROM workforce.employee_agreement_progress
        WHERE organization_id = ${context.organizationId}::uuid AND id = ${input.employeeAgreementId}::uuid
          AND recorded_at <= ${context.now}
      `
      : sql`
        SELECT id FROM workforce.contractor_profiles
        WHERE organization_id = ${context.organizationId}::uuid AND id = ${input.contractorProfileId}::uuid
      `;
    const result = await this.transaction.execute<{ id: string }>(sql`
      INSERT INTO workforce.agreement_terms
        (organization_id, employee_agreement_id, contractor_profile_id, ends_on, recorded_at, recorded_by)
      SELECT ${context.organizationId}::uuid, ${input.employeeAgreementId ?? null}::uuid,
        ${input.contractorProfileId ?? null}::uuid, ${input.endsOn}::date, ${context.now}, ${context.principal.id}
      WHERE EXISTS (${eligibleRecord})
      RETURNING id
    `);
    return result.rows[0]?.id;
  }

  async publishContractorRenewal(context: ExecutionContext, reviewId: string) {
    const result = await this.transaction.execute(sql`
      WITH eligible AS (
        SELECT review.organization_id, review.id
        FROM workforce.agreement_renewal_reviews review
        JOIN workforce.agreement_terms term
          ON term.organization_id = review.organization_id AND term.id = review.agreement_term_id
        JOIN workforce.contractor_profile_account_links link
          ON link.organization_id = term.organization_id AND link.contractor_profile_id = term.contractor_profile_id
        WHERE review.organization_id = ${context.organizationId}::uuid AND review.id = ${reviewId}::uuid
          AND review.proposed_ends_on IS NOT NULL
          AND review.reviewed_at <= ${context.now} AND link.linked_at <= ${context.now}
      ), published AS (
        INSERT INTO workforce.contractor_renewal_publications (organization_id, review_id, published_at, published_by)
        SELECT organization_id, id, ${context.now}, ${context.principal.id} FROM eligible
        ON CONFLICT (organization_id, review_id) DO NOTHING
        RETURNING review_id
      )
      SELECT id FROM eligible
    `);
    return result.rows.length > 0;
  }

  async findPublishedContractorRenewal(context: ExecutionContext, reviewId: string) {
    const result = await this.transaction.execute<Omit<OwnContractorRenewalProposal, 'renewalStatus'>>(sql`
      SELECT review.id AS "reviewId", term.id AS "agreementTermId", term.ends_on::text AS "recordedEndsOn",
        review.proposed_ends_on::text AS "proposedEndsOn"
      FROM workforce.contractor_renewal_publications publication
      JOIN workforce.agreement_renewal_reviews review
        ON review.organization_id = publication.organization_id AND review.id = publication.review_id
      JOIN workforce.agreement_terms term
        ON term.organization_id = review.organization_id AND term.id = review.agreement_term_id
      JOIN workforce.contractor_profile_account_links link
        ON link.organization_id = term.organization_id AND link.contractor_profile_id = term.contractor_profile_id
      WHERE publication.organization_id = ${context.organizationId}::uuid AND publication.review_id = ${reviewId}::uuid
        AND publication.published_at <= ${context.now} AND review.proposed_ends_on IS NOT NULL
        AND link.contractor_principal_id = ${context.principal.id} AND link.linked_at <= ${context.now}
    `);
    return result.rows[0];
  }

  async review(context: ExecutionContext, input: ReviewAgreementRenewalInput) {
    const result = await this.transaction.execute<Omit<AgreementRenewalReview, 'renewalStatus'>>(sql`
      WITH term AS (
        SELECT organization_id, id, ends_on
        FROM workforce.agreement_terms
        WHERE organization_id = ${context.organizationId}::uuid AND id = ${input.agreementTermId}::uuid
          AND recorded_at <= ${context.now}
      ), saved AS (
        INSERT INTO workforce.agreement_renewal_reviews
          (organization_id, agreement_term_id, proposed_ends_on, reminder_on, reviewed_at, reviewed_by)
        SELECT organization_id, id, ${input.proposedEndsOn ?? null}::date, ${input.reminderOn ?? null}::date,
          ${context.now}, ${context.principal.id}
        FROM term
        RETURNING id, agreement_term_id, proposed_ends_on, reminder_on
      )
      SELECT saved.id AS "reviewId", saved.agreement_term_id AS "agreementTermId",
        term.ends_on::text AS "recordedEndsOn", saved.proposed_ends_on::text AS "proposedEndsOn",
        saved.reminder_on::text AS "reminderOn"
      FROM saved JOIN term ON term.id = saved.agreement_term_id
    `);
    return result.rows[0];
  }
}
