import { randomUUID } from 'node:crypto';
import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type { PaymentReconciliationSources } from '../contracts.js';
import type { PaymentReconciliationRepository } from '../application/payment-reconciliation.js';

export class PostgresPaymentReconciliationRepository implements PaymentReconciliationRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async recordSources(context: ExecutionContext, input: PaymentReconciliationSources): Promise<string> {
    const id = randomUUID();
    await this.transaction.execute(sql`
      INSERT INTO finance.payment_reconciliations (organization_id, id, period_start, period_end, payments, accounting)
      VALUES (${context.organizationId}::uuid, ${id}::uuid, ${input.periodStart}::date, ${input.periodEnd}::date,
        ${JSON.stringify(input.payments)}::jsonb, ${JSON.stringify(input.accounting)}::jsonb)
    `);
    return id;
  }

  async reconcile(context: ExecutionContext, id: string): Promise<boolean> {
    const result = await this.transaction.execute(sql`
      UPDATE finance.payment_reconciliations
      SET reconciled_at = ${context.now}, reconciled_by = ${context.principal.id}
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${id}::uuid AND reconciled_at IS NULL
      RETURNING id
    `);
    return result.rows.length > 0;
  }

  async findReconciled(context: ExecutionContext, id: string) {
    const result = await this.transaction.execute<
      Pick<PaymentReconciliationSources, keyof PaymentReconciliationSources> & { reconciledAt: string }
    >(sql`
      SELECT to_char(period_start, 'YYYY-MM-DD') AS "periodStart", to_char(period_end, 'YYYY-MM-DD') AS "periodEnd",
        payments, accounting, reconciled_at AS "reconciledAt"
      FROM finance.payment_reconciliations
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${id}::uuid AND reconciled_at IS NOT NULL
    `);
    const row = result.rows[0];
    return row && { ...row, reconciledAt: new Date(row.reconciledAt) };
  }
}
