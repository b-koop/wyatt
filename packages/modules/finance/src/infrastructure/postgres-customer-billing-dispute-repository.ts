import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  CustomerBillingDisputeInput, CustomerBillingDisputeRepository, CustomerBillingDisputeReview, IssuedCustomerInvoiceInput,
} from '../application/customer-billing-dispute.ts';

function ownInvoice(context: ExecutionContext, invoiceReference: string) {
  return sql`organization_id = ${context.organizationId} AND invoice_reference = ${invoiceReference}
    AND customer_principal_id = ${context.principal.id} AND recorded_at <= ${context.now}`;
}

type ReviewRow = CustomerBillingDisputeReview['delivery'] & {
  disputeReference: string;
  reason: string;
  disputedAmountMinor: string;
  currency: string;
  submittedAt: string | Date;
  invoiceReference: string;
  invoiceAmountMinor: string;
};

export class PostgresCustomerBillingDisputeRepository implements CustomerBillingDisputeRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async recordInvoice(context: ExecutionContext, input: IssuedCustomerInvoiceInput) {
    const handoff = sql`organization_id = ${context.organizationId} AND completion_id = ${input.completionId}
      AND submitted_at <= ${context.now}`;
    const result = await this.transaction.execute(sql`
      INSERT INTO finance.issued_customer_invoices
        (organization_id, invoice_reference, completion_id, customer_principal_id, amount_minor, currency, recorded_at, recorded_by)
      SELECT organization_id, ${input.invoiceReference}, completion_id, ${input.customerPrincipalId}, ${input.amountMinor},
        ${input.currency}, ${context.now}, ${context.principal.id}
      FROM finance.delivery_billing_handoffs WHERE ${handoff}
      ON CONFLICT (organization_id, invoice_reference) DO NOTHING
      RETURNING invoice_reference
    `);
    if (result.rows.length) return 'recorded' as const;
    const source = await this.transaction.execute(sql`SELECT 1 FROM finance.delivery_billing_handoffs WHERE ${handoff}`);
    if (!source.rows.length) return 'not_found' as const;
    const existing = await this.transaction.execute(sql`
      SELECT 1 FROM finance.issued_customer_invoices
      WHERE organization_id = ${context.organizationId} AND invoice_reference = ${input.invoiceReference}
        AND completion_id = ${input.completionId} AND customer_principal_id = ${input.customerPrincipalId}
        AND amount_minor = ${input.amountMinor} AND currency = ${input.currency} AND recorded_at <= ${context.now}
    `);
    return existing.rows.length ? 'recorded' as const : 'conflict' as const;
  }

  async readOwnInvoice(context: ExecutionContext, invoiceReference: string) {
    const result = await this.transaction.execute<{ amountMinor: string; currency: string }>(sql`
      SELECT amount_minor AS "amountMinor", currency FROM finance.issued_customer_invoices
      WHERE ${ownInvoice(context, invoiceReference)}
    `);
    const row = result.rows[0];
    if (row) return { amountMinor: Number(row.amountMinor), currency: row.currency };
  }

  async submit(context: ExecutionContext, input: Required<CustomerBillingDisputeInput>) {
    const result = await this.transaction.execute(sql`
      INSERT INTO finance.customer_billing_disputes
        (organization_id, id, invoice_reference, reason, disputed_amount_minor, submitted_at, submitted_by)
      SELECT organization_id, ${input.disputeReference}, invoice_reference, ${input.reason}, ${input.disputedAmountMinor},
        ${context.now}, ${context.principal.id}
      FROM finance.issued_customer_invoices
      WHERE ${ownInvoice(context, input.invoiceReference)} AND amount_minor >= ${input.disputedAmountMinor}
      ON CONFLICT (organization_id, id) DO NOTHING
      RETURNING id
    `);
    if (result.rows.length) return true;
    const existing = await this.transaction.execute(sql`
      SELECT 1 FROM finance.customer_billing_disputes
      WHERE organization_id = ${context.organizationId} AND id = ${input.disputeReference}
        AND invoice_reference = ${input.invoiceReference} AND submitted_by = ${context.principal.id}
        AND reason = ${input.reason} AND disputed_amount_minor = ${input.disputedAmountMinor} AND submitted_at <= ${context.now}
    `);
    return existing.rows.length > 0;
  }

  async read(context: ExecutionContext, disputeReference: string): Promise<CustomerBillingDisputeReview | undefined> {
    const result = await this.transaction.execute<ReviewRow>(sql`
      SELECT dispute.id AS "disputeReference", dispute.reason, dispute.disputed_amount_minor AS "disputedAmountMinor",
        dispute.submitted_at AS "submittedAt", invoice.invoice_reference AS "invoiceReference",
        invoice.amount_minor AS "invoiceAmountMinor", invoice.currency, delivery.id AS "completionId",
        delivery.order_reference AS "orderReference", delivery.terms, delivery.evidence_reference AS "evidenceReference"
      FROM finance.customer_billing_disputes dispute
      JOIN finance.issued_customer_invoices invoice
        ON (invoice.organization_id, invoice.invoice_reference) = (dispute.organization_id, dispute.invoice_reference)
      JOIN finance.delivery_completions delivery
        ON (delivery.organization_id, delivery.id) = (invoice.organization_id, invoice.completion_id)
      WHERE dispute.organization_id = ${context.organizationId} AND dispute.id = ${disputeReference} AND dispute.submitted_at <= ${context.now}
    `);
    const row = result.rows[0];
    if (row) return {
      disputeReference: row.disputeReference, reason: row.reason, disputedAmountMinor: Number(row.disputedAmountMinor),
      currency: row.currency, submittedAt: new Date(row.submittedAt),
      invoice: { invoiceReference: row.invoiceReference, amountMinor: Number(row.invoiceAmountMinor) },
      delivery: { completionId: row.completionId, orderReference: row.orderReference, terms: row.terms, evidenceReference: row.evidenceReference },
    };
  }
}
