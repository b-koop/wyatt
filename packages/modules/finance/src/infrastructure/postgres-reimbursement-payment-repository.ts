import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type { ReimbursementPaymentRejection, RecordReimbursementPaymentRejectionInput } from '../contracts.js';
import type { ReimbursementPaymentRepository } from '../application/reimbursement-payment.js';

export class PostgresReimbursementPaymentRepository implements ReimbursementPaymentRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async recordRejection(context: ExecutionContext, input: RecordReimbursementPaymentRejectionInput): Promise<boolean> {
    const result = await this.transaction.execute(sql`
      INSERT INTO finance.reimbursement_payment_rejections
        (organization_id, claim_id, recorder_principal_id, reason, recorded_at)
      SELECT claim.organization_id, claim.id, ${context.principal.id}, ${input.reason}, ${context.now}
      FROM finance.expense_claims claim
      JOIN LATERAL (
        SELECT review_status
        FROM finance.expense_claim_history history
        WHERE history.organization_id = claim.organization_id AND history.claim_id = claim.id
        ORDER BY event_sequence DESC
        LIMIT 1
      ) latest ON latest.review_status = 'approved'
      WHERE claim.organization_id = ${context.organizationId}::uuid AND claim.id = ${input.claimId}::uuid
      ON CONFLICT DO NOTHING
      RETURNING claim_id
    `);
    return result.rows.length > 0;
  }

  async findRejection(context: ExecutionContext, claimId: string): Promise<ReimbursementPaymentRejection | undefined> {
    const result = await this.transaction.execute<{ claimId: string; reason: string; recordedAt: string }>(sql`
      SELECT claim_id AS "claimId", reason, recorded_at AS "recordedAt"
      FROM finance.reimbursement_payment_rejections
      WHERE organization_id = ${context.organizationId}::uuid AND claim_id = ${claimId}::uuid
    `);
    const row = result.rows[0];
    if (!row) return undefined;
    return { ...row, status: 'rejected', recordedAt: new Date(row.recordedAt) };
  }
}
