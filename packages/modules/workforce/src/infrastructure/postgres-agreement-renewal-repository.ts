import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  AgreementRenewalRepository, AgreementRenewalReview, RecordAgreementTermInput, ReviewAgreementRenewalInput,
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
