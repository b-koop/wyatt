import { randomUUID } from 'node:crypto';
import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { OrganizationId, PrincipalId } from '@wyatt/kernel';
import type { ExpenseClaim, OwnExpenseClaimDetails, SubmitExpenseClaimInput } from '../contracts.js';
import type { ExpenseClaimReader, ExpenseClaimRepository } from '../application/ports.js';

export class PostgresExpenseClaimRepository implements ExpenseClaimRepository, ExpenseClaimReader {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async hasExactMatchingClaim(
    organizationId: OrganizationId,
    employeePrincipalId: PrincipalId,
    input: SubmitExpenseClaimInput,
  ): Promise<boolean> {
    // Serialize identical transactions until persistence so concurrent submissions cannot both miss a match.
    await this.transaction.execute(sql`
      SELECT pg_advisory_xact_lock(hashtextextended(
        jsonb_build_array(
          ${organizationId}::text, ${employeePrincipalId}::text, ${input.transactionDate}::text, ${input.currency}::text, ${input.amount}::numeric
        )::text,
        0
      ))
    `);
    const result = await this.transaction.execute(sql`
      SELECT EXISTS (
        SELECT 1
        FROM finance.expense_claims
        WHERE organization_id = ${organizationId}::uuid
          AND employee_principal_id = ${employeePrincipalId}
          AND transaction_date = ${input.transactionDate}::date
          AND currency = ${input.currency}
          AND amount = ${input.amount}
      ) AS matches
    `);
    const row = result.rows[0];
    if (!row) throw new Error('Expense claim duplicate lookup did not return a result');
    return row.matches === true;
  }

  async create(
    organizationId: OrganizationId,
    employeePrincipalId: PrincipalId,
    input: SubmitExpenseClaimInput,
    submittedAt: Date,
    possibleDuplicate: boolean,
  ): Promise<ExpenseClaim> {
    const result = await this.transaction.execute(sql`
      INSERT INTO finance.expense_claims (
        organization_id, id, employee_principal_id, amount, transaction_date,
        currency, purpose, receipt_reference, missing_receipt_explanation, possible_duplicate, review_status, submitted_at
      ) VALUES (
        ${organizationId}::uuid, ${randomUUID()}::uuid, ${employeePrincipalId}, ${input.amount},
        ${input.transactionDate}::date, ${input.currency}, ${input.purpose},
        ${input.receiptReference ?? null}, ${input.missingReceiptExplanation ?? null}, ${possibleDuplicate}, 'pending_review', ${submittedAt}
      )
      RETURNING organization_id, id, employee_principal_id, amount,
        to_char(transaction_date, 'YYYY-MM-DD') AS transaction_date, currency, purpose,
        receipt_reference, missing_receipt_explanation, possible_duplicate, review_status, submitted_at
    `);
    const row = result.rows[0];
    if (!row) throw new Error('Submitted expense claim was not returned by PostgreSQL');
    const receiptReference = row.receipt_reference == null ? undefined : String(row.receipt_reference);
    const missingReceiptExplanation = row.missing_receipt_explanation == null
      ? undefined
      : String(row.missing_receipt_explanation);
    return {
      id: String(row.id),
      organizationId: String(row.organization_id) as OrganizationId,
      employeePrincipalId: String(row.employee_principal_id) as PrincipalId,
      amount: Number(row.amount),
      transactionDate: String(row.transaction_date),
      currency: String(row.currency),
      purpose: String(row.purpose),
      ...(receiptReference === undefined ? {} : { receiptReference }),
      ...(missingReceiptExplanation === undefined ? {} : { missingReceiptExplanation }),
      possibleDuplicate: row.possible_duplicate === true,
      reviewStatus: 'pending_review',
      submittedAt: row.submitted_at instanceof Date ? row.submitted_at : new Date(String(row.submitted_at)),
    };
  }

  async findOwnClaim(
    organizationId: OrganizationId,
    employeePrincipalId: PrincipalId,
    claimId: string,
  ): Promise<OwnExpenseClaimDetails | undefined> {
    const result = await this.transaction.execute(sql`
      SELECT id, amount, to_char(transaction_date, 'YYYY-MM-DD') AS transaction_date, currency
      FROM finance.expense_claims
      WHERE organization_id = ${organizationId}::uuid
        AND employee_principal_id = ${employeePrincipalId}
        AND id = ${claimId}::uuid
    `);
    const row = result.rows[0];
    if (!row) return undefined;
    return {
      id: String(row.id),
      amount: Number(row.amount),
      currency: String(row.currency),
      transactionDate: String(row.transaction_date),
      conversionBasis: null,
    };
  }
}
