import { randomUUID } from 'node:crypto';
import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { OrganizationId, PrincipalId } from '@wyatt/kernel';
import type { ExpenseClaim, SubmitExpenseClaimInput } from '../contracts.js';
import type { ExpenseClaimRepository } from '../application/ports.js';

export class PostgresExpenseClaimRepository implements ExpenseClaimRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async create(
    organizationId: OrganizationId,
    employeePrincipalId: PrincipalId,
    input: SubmitExpenseClaimInput,
    submittedAt: Date,
  ): Promise<ExpenseClaim> {
    const result = await this.transaction.execute(sql`
      INSERT INTO finance.expense_claims (
        organization_id, id, employee_principal_id, amount, transaction_date,
        currency, purpose, receipt_reference, review_status, submitted_at
      ) VALUES (
        ${organizationId}::uuid, ${randomUUID()}::uuid, ${employeePrincipalId}, ${input.amount},
        ${input.transactionDate}::date, ${input.currency}, ${input.purpose},
        ${input.receiptReference ?? null}, 'pending_review', ${submittedAt}
      )
      RETURNING organization_id, id, employee_principal_id, amount,
        to_char(transaction_date, 'YYYY-MM-DD') AS transaction_date, currency, purpose,
        receipt_reference, review_status, submitted_at
    `);
    const row = result.rows[0];
    if (!row) throw new Error('Submitted expense claim was not returned by PostgreSQL');
    const receiptReference = row.receipt_reference == null ? undefined : String(row.receipt_reference);
    return {
      id: String(row.id),
      organizationId: String(row.organization_id) as OrganizationId,
      employeePrincipalId: String(row.employee_principal_id) as PrincipalId,
      amount: Number(row.amount),
      transactionDate: String(row.transaction_date),
      currency: String(row.currency),
      purpose: String(row.purpose),
      ...(receiptReference === undefined ? {} : { receiptReference }),
      reviewStatus: 'pending_review',
      submittedAt: row.submitted_at instanceof Date ? row.submitted_at : new Date(String(row.submitted_at)),
    };
  }
}
