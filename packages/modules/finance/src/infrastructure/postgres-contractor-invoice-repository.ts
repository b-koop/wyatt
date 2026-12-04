import { randomUUID } from 'node:crypto';
import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type { ContractorInvoice, SubmitContractorInvoiceInput } from '../contracts.js';
import type { ContractorInvoiceRepository } from '../application/contractor-invoice.js';

export class PostgresContractorInvoiceRepository implements ContractorInvoiceRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async submit(context: ExecutionContext, input: SubmitContractorInvoiceInput): Promise<ContractorInvoice | undefined> {
    const id = randomUUID();
    const result = await this.transaction.execute(sql`
      INSERT INTO finance.contractor_invoices
        (organization_id, id, contractor_principal_id, invoice_reference, agreement_reference,
         work_description, amount_minor, currency, status, received_at)
      VALUES (${context.organizationId}::uuid, ${id}::uuid, ${context.principal.id}, ${input.invoiceReference},
        ${input.agreementReference}, ${input.workDescription}, ${input.amountMinor}::bigint,
        ${input.currency}, 'pending_review', ${context.now})
      ON CONFLICT (organization_id, contractor_principal_id, invoice_reference) DO NOTHING
      RETURNING id
    `);
    return result.rows.length ? { ...input, id, status: 'pending_review', receivedAt: context.now } : undefined;
  }

  async findOwn(context: ExecutionContext, id: string): Promise<ContractorInvoice | undefined> {
    const result = await this.transaction.execute<
      Omit<ContractorInvoice, 'amountMinor' | 'receivedAt'> & { amountMinor: string; receivedAt: Date | string }
    >(sql`
      SELECT id, invoice_reference AS "invoiceReference", agreement_reference AS "agreementReference",
        work_description AS "workDescription", amount_minor::text AS "amountMinor", currency, status,
        received_at AS "receivedAt"
      FROM finance.contractor_invoices
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${id}::uuid
        AND contractor_principal_id = ${context.principal.id}
    `);
    const row = result.rows[0];
    return row && {
      ...row,
      amountMinor: Number(row.amountMinor),
      receivedAt: row.receivedAt instanceof Date ? row.receivedAt : new Date(row.receivedAt),
    };
  }
}
