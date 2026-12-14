import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  BillingCompletion, DeliveryBillingRepository, RecordBillingCompletionInput,
} from '../application/delivery-billing.ts';

type CompletionRow = RecordBillingCompletionInput & { submittedAt: string | Date; submittedBy: string };

export class PostgresDeliveryBillingRepository implements DeliveryBillingRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async record(context: ExecutionContext, input: RecordBillingCompletionInput) {
    const result = await this.transaction.execute(sql`
      INSERT INTO finance.delivery_completions
        (organization_id, id, order_reference, terms, evidence_reference, recorded_at, recorded_by)
      VALUES (${context.organizationId}, ${input.completionId}, ${input.orderReference}, ${input.terms},
        ${input.evidenceReference}, ${context.now}, ${context.principal.id})
      ON CONFLICT (organization_id, id) DO NOTHING
      RETURNING id
    `);
    if (result.rows.length) return true;
    const existing = await this.transaction.execute(sql`
      SELECT 1 FROM finance.delivery_completions
      WHERE organization_id = ${context.organizationId} AND id = ${input.completionId}
        AND order_reference = ${input.orderReference} AND terms = ${input.terms}
        AND evidence_reference = ${input.evidenceReference} AND recorded_at <= ${context.now}
    `);
    return existing.rows.length > 0;
  }

  async handoff(context: ExecutionContext, completionId: string) {
    const result = await this.transaction.execute(sql`
      INSERT INTO finance.delivery_billing_handoffs (organization_id, completion_id, submitted_at, submitted_by)
      SELECT organization_id, id, ${context.now}, ${context.principal.id}
      FROM finance.delivery_completions
      WHERE organization_id = ${context.organizationId} AND id = ${completionId} AND recorded_at <= ${context.now}
      ON CONFLICT (organization_id, completion_id) DO NOTHING
      RETURNING completion_id
    `);
    if (result.rows.length) return true;
    const existing = await this.transaction.execute(sql`
      SELECT 1 FROM finance.delivery_billing_handoffs
      WHERE organization_id = ${context.organizationId} AND completion_id = ${completionId} AND submitted_at <= ${context.now}
    `);
    return existing.rows.length > 0;
  }

  async read(context: ExecutionContext, completionId: string): Promise<BillingCompletion | undefined> {
    const result = await this.transaction.execute<CompletionRow>(sql`
      SELECT completion.id AS "completionId", completion.order_reference AS "orderReference", completion.terms,
        completion.evidence_reference AS "evidenceReference", handoff.submitted_at AS "submittedAt",
        handoff.submitted_by AS "submittedBy"
      FROM finance.delivery_billing_handoffs handoff
      JOIN finance.delivery_completions completion
        ON (completion.organization_id, completion.id) = (handoff.organization_id, handoff.completion_id)
      WHERE handoff.organization_id = ${context.organizationId} AND handoff.completion_id = ${completionId}
        AND handoff.submitted_at <= ${context.now}
    `);
    const row = result.rows[0];
    if (row) return { ...row, kind: 'delivery_completion', status: 'pending_billing_review', submittedAt: new Date(row.submittedAt) };
  }
}
