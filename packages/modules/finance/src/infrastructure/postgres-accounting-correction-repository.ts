import { randomUUID } from 'node:crypto';
import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type { AccountingEntryHistory, RecordAccountingCorrectionInput, RecordPostedAccountingEntryInput } from '../contracts.js';
import type { AccountingCorrectionRepository } from '../application/accounting-correction.js';

export class PostgresAccountingCorrectionRepository implements AccountingCorrectionRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async recordOriginal(context: ExecutionContext, input: RecordPostedAccountingEntryInput): Promise<string | undefined> {
    const id = randomUUID();
    const result = await this.transaction.execute(sql`
      INSERT INTO finance.posted_accounting_entries
        (organization_id, id, ledger_reference, amount_minor, currency, approval_reference, recorded_by, recorded_at)
      VALUES (${context.organizationId}::uuid, ${id}::uuid, ${input.ledgerReference}, ${input.amountMinor}::bigint,
        ${input.currency}, ${input.approvalReference}, ${context.principal.id}, ${context.now})
      ON CONFLICT DO NOTHING
      RETURNING id
    `);
    return result.rows.length ? id : undefined;
  }

  async recordCorrection(context: ExecutionContext, input: RecordAccountingCorrectionInput): Promise<boolean> {
    const result = await this.transaction.execute(sql`
      INSERT INTO finance.accounting_entry_corrections
        (organization_id, entry_id, corrected_amount_minor, reason, policy_reference, approval_reference, recorded_by, recorded_at)
      SELECT organization_id, id, ${input.correctedAmountMinor}::bigint, ${input.reason}, ${input.policyReference},
        ${input.approvalReference}, ${context.principal.id}, ${context.now}
      FROM finance.posted_accounting_entries
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${input.entryId}::uuid
        AND amount_minor <> ${input.correctedAmountMinor}::bigint
      ON CONFLICT DO NOTHING
      RETURNING entry_id
    `);
    return result.rows.length > 0;
  }

  async findHistory(context: ExecutionContext, entryId: string): Promise<AccountingEntryHistory | undefined> {
    const result = await this.transaction.execute<{
      ledgerReference: string; amountMinor: string; currency: string; approvalReference: string; recordedAt: string;
      correctedAmountMinor: string | null; reason: string | null; policyReference: string | null;
      correctionApprovalReference: string | null; correctionRecordedAt: string | null;
    }>(sql`
      SELECT original.ledger_reference AS "ledgerReference", original.amount_minor::text AS "amountMinor",
        original.currency, original.approval_reference AS "approvalReference", original.recorded_at AS "recordedAt",
        correction.corrected_amount_minor::text AS "correctedAmountMinor", correction.reason,
        correction.policy_reference AS "policyReference", correction.approval_reference AS "correctionApprovalReference",
        correction.recorded_at AS "correctionRecordedAt"
      FROM finance.posted_accounting_entries original
      LEFT JOIN finance.accounting_entry_corrections correction
        ON correction.organization_id = original.organization_id AND correction.entry_id = original.id
      WHERE original.organization_id = ${context.organizationId}::uuid AND original.id = ${entryId}::uuid
    `);
    const row = result.rows[0];
    if (!row) return undefined;
    const { ledgerReference, amountMinor, currency, approvalReference, recordedAt,
      correctedAmountMinor, reason, policyReference, correctionApprovalReference, correctionRecordedAt } = row;
    return {
      original: { ledgerReference, amountMinor: Number(amountMinor), currency, approvalReference, recordedAt: new Date(recordedAt) },
      ...(correctedAmountMinor && reason && policyReference && correctionApprovalReference && correctionRecordedAt ? {
        correction: {
          correctedAmountMinor: Number(correctedAmountMinor), reason, policyReference,
          approvalReference: correctionApprovalReference, recordedAt: new Date(correctionRecordedAt),
        },
      } : {}),
    };
  }
}
