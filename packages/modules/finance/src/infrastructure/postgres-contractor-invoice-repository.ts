import { randomUUID } from 'node:crypto';
import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type { ContractorInvoice, CorrectContractorInvoiceInput, RecordContractorInvoicePaymentRejectionInput, ReturnContractorInvoiceInput, SubmitContractorInvoiceInput } from '../contracts.js';
import type { ContractorInvoiceRepository, ContractorInvoiceReview, ContractorCommercialTermsSubject, ContractorCommercialTermsReadiness, RecordContractorCommercialTermsInput } from '../application/contractor-invoice.js';

export class PostgresContractorInvoiceRepository implements ContractorInvoiceRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async lockCommercialTerms(context: ExecutionContext, input: ContractorCommercialTermsSubject) {
    const lockKey = JSON.stringify([context.organizationId, input.contractorPrincipalId, input.agreementReference, 'contractor_commercial_terms']);
    await this.transaction.execute(sql`SELECT pg_advisory_xact_lock(hashtextextended(${lockKey}, 0))`);
  }

  async recordCommercialTerms(context: ExecutionContext, input: RecordContractorCommercialTermsInput) {
    const result = await this.transaction.execute(sql`
      INSERT INTO finance.contractor_commercial_terms
        (organization_id, contractor_principal_id, agreement_reference, rate_minor, payment_basis, recorded_at, recorded_by)
      VALUES (${context.organizationId}::uuid, ${input.contractorPrincipalId}, ${input.agreementReference},
        ${input.rateMinor}::bigint, ${input.paymentBasis}, ${context.now}, ${context.principal.id})
      ON CONFLICT DO NOTHING RETURNING agreement_reference
    `);
    return result.rows.length > 0;
  }

  async findCommercialTermsReadiness(context: ExecutionContext, input: ContractorCommercialTermsSubject) {
    const result = await this.transaction.execute<ContractorCommercialTermsReadiness>(sql`
      SELECT array_remove(ARRAY[CASE WHEN rate_minor IS NULL THEN 'rate' END,
        CASE WHEN payment_basis IS NULL THEN 'payment_basis' END], NULL) AS "missingTerms"
      FROM finance.contractor_commercial_terms
      WHERE organization_id = ${context.organizationId}::uuid AND contractor_principal_id = ${input.contractorPrincipalId}
        AND agreement_reference = ${input.agreementReference} AND recorded_at <= ${context.now}
      ORDER BY recorded_at DESC LIMIT 1
    `);
    return result.rows[0];
  }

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

  private async lockReview(context: ExecutionContext, invoiceId: string): Promise<void> {
    // A return and an approval write separate records, so serialize decisions for the same invoice.
    await this.transaction.execute(sql`
      SELECT pg_advisory_xact_lock(hashtextextended(
        ${context.organizationId}::uuid::text || ':' || ${invoiceId}::uuid::text, 0
      ))
    `);
  }

  async returnForCorrection(context: ExecutionContext, input: ReturnContractorInvoiceInput): Promise<boolean> {
    await this.lockReview(context, input.invoiceId);
    const result = await this.transaction.execute(sql`
      INSERT INTO finance.contractor_invoice_returns (organization_id, invoice_id, reviewer_principal_id, reason, decided_at)
      SELECT organization_id, id, ${context.principal.id}, ${input.reason}, ${context.now}
      FROM finance.contractor_invoices invoice
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${input.invoiceId}::uuid
        AND contractor_principal_id <> ${context.principal.id}
        AND NOT EXISTS (
          SELECT 1 FROM finance.contractor_invoice_approvals approval
          WHERE approval.organization_id = invoice.organization_id AND approval.invoice_id = invoice.id
        )
      ON CONFLICT DO NOTHING
      RETURNING invoice_id
    `);
    return result.rows.length > 0;
  }

  async correctOwn(context: ExecutionContext, input: CorrectContractorInvoiceInput): Promise<boolean> {
    const result = await this.transaction.execute(sql`
      INSERT INTO finance.contractor_invoice_corrections (organization_id, invoice_id, work_description, amount_minor, submitted_at)
      SELECT invoice.organization_id, invoice.id, ${input.workDescription}, ${input.amountMinor}::bigint, ${context.now}
      FROM finance.contractor_invoices invoice
      JOIN finance.contractor_invoice_returns decision
        ON decision.organization_id = invoice.organization_id AND decision.invoice_id = invoice.id
      WHERE invoice.organization_id = ${context.organizationId}::uuid AND invoice.id = ${input.invoiceId}::uuid
        AND invoice.contractor_principal_id = ${context.principal.id}
      ON CONFLICT DO NOTHING
      RETURNING invoice_id
    `);
    return result.rows.length > 0;
  }

  async approve(context: ExecutionContext, invoiceId: string): Promise<boolean> {
    await this.lockReview(context, invoiceId);
    const result = await this.transaction.execute(sql`
      INSERT INTO finance.contractor_invoice_approvals (organization_id, invoice_id, reviewer_principal_id, approved_at)
      SELECT invoice.organization_id, invoice.id, ${context.principal.id}, ${context.now}
      FROM finance.contractor_invoices invoice
      LEFT JOIN finance.contractor_invoice_returns decision
        ON decision.organization_id = invoice.organization_id AND decision.invoice_id = invoice.id
      LEFT JOIN finance.contractor_invoice_corrections correction
        ON correction.organization_id = invoice.organization_id AND correction.invoice_id = invoice.id
      WHERE invoice.organization_id = ${context.organizationId}::uuid AND invoice.id = ${invoiceId}::uuid
        AND invoice.contractor_principal_id <> ${context.principal.id}
        AND (decision.invoice_id IS NULL OR correction.invoice_id IS NOT NULL)
      ON CONFLICT DO NOTHING
      RETURNING invoice_id
    `);
    return result.rows.length > 0;
  }

  async recordPaymentRejection(context: ExecutionContext, input: RecordContractorInvoicePaymentRejectionInput): Promise<boolean> {
    const result = await this.transaction.execute(sql`
      INSERT INTO finance.contractor_invoice_payment_rejections
        (organization_id, invoice_id, recorder_principal_id, next_action, recorded_at)
      SELECT organization_id, invoice_id, ${context.principal.id}, ${input.nextAction ?? null}, ${context.now}
      FROM finance.contractor_invoice_approvals
      WHERE organization_id = ${context.organizationId}::uuid AND invoice_id = ${input.invoiceId}::uuid
      ON CONFLICT DO NOTHING
      RETURNING invoice_id
    `);
    return result.rows.length > 0;
  }

  async findOwn(context: ExecutionContext, id: string): Promise<ContractorInvoice | undefined> {
    return (await this.findInvoice(context, id, true))?.invoice;
  }

  async findForReview(context: ExecutionContext, id: string): Promise<ContractorInvoiceReview | undefined> {
    return this.findInvoice(context, id, false);
  }

  private async findInvoice(context: ExecutionContext, id: string, own: boolean): Promise<ContractorInvoiceReview | undefined> {
    const principalFilter = own
      ? sql`invoice.contractor_principal_id = ${context.principal.id}`
      : sql`invoice.contractor_principal_id <> ${context.principal.id} AND invoice.received_at <= ${context.now}`;
    const result = await this.transaction.execute<
      Omit<ContractorInvoice, 'amountMinor' | 'receivedAt' | 'priorDecision' | 'correctedAt' | 'payment'> & {
        amountMinor: string;
        receivedAt: string;
        reason: string | null;
        decidedAt: string | null;
        correctedAt: string | null;
        paymentRejectedAt: string | null;
        nextAction: string | null;
        termsReference: string | null;
        rateMinor: string | null;
        paymentBasis: string | null;
      }
    >(sql`
      SELECT invoice.id, invoice.invoice_reference AS "invoiceReference", invoice.agreement_reference AS "agreementReference",
        COALESCE(correction.work_description, invoice.work_description) AS "workDescription",
        COALESCE(correction.amount_minor, invoice.amount_minor)::text AS "amountMinor", invoice.currency,
        CASE WHEN approval.invoice_id IS NOT NULL THEN 'approved'
             WHEN correction.invoice_id IS NOT NULL THEN 'corrected_pending_review'
             WHEN decision.invoice_id IS NOT NULL THEN 'returned_for_correction'
             ELSE invoice.status END AS status,
        invoice.received_at AS "receivedAt", decision.reason, decision.decided_at AS "decidedAt",
        correction.submitted_at AS "correctedAt", payment.recorded_at AS "paymentRejectedAt", payment.next_action AS "nextAction",
        terms.agreement_reference AS "termsReference", terms.rate_minor::text AS "rateMinor", terms.payment_basis AS "paymentBasis"
      FROM finance.contractor_invoices invoice
      LEFT JOIN finance.contractor_invoice_returns decision
        ON decision.organization_id = invoice.organization_id AND decision.invoice_id = invoice.id
        AND (${own} OR decision.decided_at <= ${context.now})
      LEFT JOIN finance.contractor_invoice_corrections correction
        ON correction.organization_id = invoice.organization_id AND correction.invoice_id = invoice.id
        AND (${own} OR correction.submitted_at <= ${context.now})
      LEFT JOIN finance.contractor_invoice_approvals approval
        ON approval.organization_id = invoice.organization_id AND approval.invoice_id = invoice.id
        AND (${own} OR approval.approved_at <= ${context.now})
      LEFT JOIN finance.contractor_invoice_payment_rejections payment
        ON payment.organization_id = invoice.organization_id AND payment.invoice_id = invoice.id
        AND (${own} OR payment.recorded_at <= ${context.now})
      LEFT JOIN LATERAL (
        SELECT agreement_reference, rate_minor, payment_basis
        FROM finance.contractor_commercial_terms terms
        WHERE NOT ${own} AND terms.organization_id = invoice.organization_id AND terms.contractor_principal_id = invoice.contractor_principal_id
          AND terms.agreement_reference = invoice.agreement_reference AND terms.recorded_at <= invoice.received_at
        ORDER BY terms.recorded_at DESC LIMIT 1
      ) terms ON true
      WHERE invoice.organization_id = ${context.organizationId}::uuid AND invoice.id = ${id}::uuid
        AND ${principalFilter}
    `);
    if (!result.rows[0]) return undefined;
    const { amountMinor, receivedAt, reason, decidedAt, correctedAt, paymentRejectedAt, nextAction, termsReference, rateMinor, paymentBasis, ...invoice } = result.rows[0];
    const details: ContractorInvoice = {
      ...invoice,
      amountMinor: Number(amountMinor),
      receivedAt: new Date(receivedAt),
      ...(reason && decidedAt ? { priorDecision: { reason, decidedAt: new Date(decidedAt) } } : {}),
      ...(paymentRejectedAt ? { payment: {
        status: 'rejected',
        recordedAt: new Date(paymentRejectedAt),
        ...(nextAction ? { nextAction } : {}),
      } } : {}),
      ...(correctedAt ? { correctedAt: new Date(correctedAt) } : {}),
    };
    return {
      invoice: details,
      commercialTerms: termsReference === null ? null : { rateMinor: rateMinor === null ? null : Number(rateMinor), paymentBasis },
    };
  }
}
