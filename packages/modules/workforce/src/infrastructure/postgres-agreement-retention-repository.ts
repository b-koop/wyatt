import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type { AgreementRetentionRepository, ScheduleAgreementRetentionInput } from '../application/agreement-retention-review.ts';

export class PostgresAgreementRetentionRepository implements AgreementRetentionRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async schedule(context: ExecutionContext, input: ScheduleAgreementRetentionInput) {
    const result = await this.transaction.execute(sql`
      INSERT INTO workforce.agreement_retention_schedules AS schedule
        (organization_id, document_id, review_on, policy_reference, preservation, recorded_at, recorded_by)
      SELECT organization_id, id, ${input.reviewOn}::date, ${input.policyReference}, ${input.preservation},
        ${context.now}, ${context.principal.id}
      FROM workforce.agreement_documents
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${input.documentId}::uuid
        AND recorded_at <= ${context.now}
      ON CONFLICT (organization_id, document_id) DO UPDATE SET
        review_on = EXCLUDED.review_on, policy_reference = EXCLUDED.policy_reference,
        preservation = EXCLUDED.preservation, recorded_at = EXCLUDED.recorded_at, recorded_by = EXCLUDED.recorded_by
      WHERE schedule.recorded_at <= EXCLUDED.recorded_at
      RETURNING document_id
    `);
    return result.rows.length > 0;
  }

  async find(context: ExecutionContext, documentId: string) {
    const result = await this.transaction.execute<ScheduleAgreementRetentionInput>(sql`
      SELECT document_id AS "documentId", review_on::text AS "reviewOn",
        policy_reference AS "policyReference", preservation
      FROM workforce.agreement_retention_schedules
      WHERE organization_id = ${context.organizationId}::uuid AND document_id = ${documentId}::uuid
        AND recorded_at <= ${context.now}
    `);
    return result.rows[0];
  }
}
