import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type { FinancialReportSource, PrepareFinancialReportInput } from '../contracts.js';
import type { FinancialReportRepository } from '../application/financial-report.js';

export class PostgresFinancialReportRepository implements FinancialReportRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async findAccountingSources(context: ExecutionContext, input: PrepareFinancialReportInput): Promise<FinancialReportSource[]> {
    const result = await this.transaction.execute<
      Omit<FinancialReportSource, 'amountMinor' | 'recordedAt'> & { amountMinor: string; recordedAt: string }
    >(sql`
      WITH accounting_sources AS (
        SELECT 'original_posting' AS kind, original.ledger_reference AS "ledgerReference",
          original.approval_reference AS "approvalReference", original.amount_minor::text AS "amountMinor",
          original.recorded_at AS "recordedAt"
        FROM finance.posted_accounting_entries original
        WHERE original.organization_id = ${context.organizationId}::uuid AND original.currency = ${input.currency}
        UNION ALL
        SELECT 'posting_correction', original.ledger_reference, correction.approval_reference,
          correction.corrected_amount_minor::text, correction.recorded_at
        FROM finance.accounting_entry_corrections correction
        JOIN finance.posted_accounting_entries original
          ON original.organization_id = correction.organization_id AND original.id = correction.entry_id
        WHERE correction.organization_id = ${context.organizationId}::uuid AND original.currency = ${input.currency}
      )
      SELECT kind, "ledgerReference", "approvalReference", "amountMinor", "recordedAt"
      FROM accounting_sources
      WHERE "recordedAt" >= (${input.periodStart}::date::timestamp AT TIME ZONE 'UTC')
        AND "recordedAt" < ((${input.periodEnd}::date + 1)::timestamp AT TIME ZONE 'UTC')
      ORDER BY "recordedAt", "ledgerReference", kind
    `);
    return result.rows.map(row => ({ ...row, amountMinor: Number(row.amountMinor), recordedAt: new Date(row.recordedAt) }));
  }
}
