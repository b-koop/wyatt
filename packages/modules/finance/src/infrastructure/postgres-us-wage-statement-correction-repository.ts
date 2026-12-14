import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  ConfirmUsWageStatementCorrectionInput, RecordUsWageStatementCorrectionFilingInput,
  UsWageStatementCorrection, UsWageStatementCorrectionRepository,
} from '../application/us-wage-statement-correction.ts';

function scope(context: ExecutionContext, correctionId: string) {
  return sql`organization_id = ${context.organizationId}::uuid AND id = ${correctionId}::uuid AND confirmed_at <= ${context.now}`;
}

type Row = {
  correctionId: string; filedStatementReference: string; previouslyReportedMinor: string; correctedMinor: string;
  confirmedBy: string; confirmedAt: string; approvedBy: string | null; approvedAt: string | null;
  filedBy: string | null; filedAt: string | null; filingReference: string | null;
};

export class PostgresUsWageStatementCorrectionRepository implements UsWageStatementCorrectionRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async confirm(context: ExecutionContext, input: ConfirmUsWageStatementCorrectionInput) {
    const result = await this.transaction.execute(sql`
      INSERT INTO finance.us_wage_statement_corrections
        (organization_id, id, filed_statement_reference, previously_reported_minor, corrected_minor, confirmed_by, confirmed_at)
      VALUES (${context.organizationId}::uuid, ${input.correctionId}::uuid, ${input.filedStatementReference},
        ${input.previouslyReportedMinor}::bigint, ${input.correctedMinor}::bigint, ${context.principal.id}, ${context.now})
      ON CONFLICT (organization_id, id) DO NOTHING RETURNING id
    `);
    if (result.rows.length > 0) return true;
    const existing = await this.transaction.execute(sql`
      SELECT 1 FROM finance.us_wage_statement_corrections WHERE ${scope(context, input.correctionId)}
        AND confirmed_by = ${context.principal.id} AND filed_statement_reference = ${input.filedStatementReference}
        AND previously_reported_minor = ${input.previouslyReportedMinor}::bigint AND corrected_minor = ${input.correctedMinor}::bigint
    `);
    return existing.rows.length > 0;
  }

  async approve(context: ExecutionContext, correctionId: string) {
    const result = await this.transaction.execute(sql`
      UPDATE finance.us_wage_statement_corrections
      SET approved_by = ${context.principal.id}, approved_at = coalesce(approved_at, ${context.now})
      WHERE ${scope(context, correctionId)} AND confirmed_by <> ${context.principal.id}
        AND (approved_at IS NULL OR (approved_by = ${context.principal.id} AND approved_at <= ${context.now}))
      RETURNING id
    `);
    return result.rows.length > 0;
  }

  async recordFiling(context: ExecutionContext, input: RecordUsWageStatementCorrectionFilingInput) {
    const result = await this.transaction.execute(sql`
      UPDATE finance.us_wage_statement_corrections
      SET filed_by = ${context.principal.id}, filing_reference = ${input.filingReference}, filed_at = coalesce(filed_at, ${context.now})
      WHERE ${scope(context, input.correctionId)} AND approved_at <= ${context.now} AND confirmed_by = ${context.principal.id}
        AND (filed_at IS NULL OR (filing_reference = ${input.filingReference} AND filed_at <= ${context.now}))
      RETURNING id
    `);
    return result.rows.length > 0;
  }

  async read(context: ExecutionContext, correctionId: string): Promise<UsWageStatementCorrection | undefined> {
    const result = await this.transaction.execute<Row>(sql`
      SELECT id AS "correctionId", filed_statement_reference AS "filedStatementReference",
        previously_reported_minor::text AS "previouslyReportedMinor", corrected_minor::text AS "correctedMinor",
        confirmed_by AS "confirmedBy", confirmed_at AS "confirmedAt",
        CASE WHEN approved_at <= ${context.now} THEN approved_by END AS "approvedBy",
        CASE WHEN approved_at <= ${context.now} THEN approved_at END AS "approvedAt",
        CASE WHEN filed_at <= ${context.now} THEN filed_by END AS "filedBy",
        CASE WHEN filed_at <= ${context.now} THEN filed_at END AS "filedAt",
        CASE WHEN filed_at <= ${context.now} THEN filing_reference END AS "filingReference"
      FROM finance.us_wage_statement_corrections WHERE ${scope(context, correctionId)}
    `);
    const row = result.rows[0];
    if (!row) return undefined;
    return {
      correctionId: row.correctionId, filedStatementReference: row.filedStatementReference,
      previouslyReportedMinor: Number(row.previouslyReportedMinor), correctedMinor: Number(row.correctedMinor),
      taxYear: 2025, form: 'W-2c', box: 1, instructionsUrl: 'https://www.irs.gov/pub/irs-prior/iw2w3--2025.pdf',
      confirmation: { principalId: row.confirmedBy, at: new Date(row.confirmedAt) },
      approval: row.approvedBy && row.approvedAt ? { principalId: row.approvedBy, at: new Date(row.approvedAt) } : null,
      filing: row.filedBy && row.filedAt && row.filingReference
        ? { principalId: row.filedBy, at: new Date(row.filedAt), reference: row.filingReference } : null,
    };
  }
}
