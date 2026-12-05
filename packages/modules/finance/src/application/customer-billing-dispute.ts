import { err, ok, type ExecutionContext } from '@wyatt/kernel';

export type IssuedCustomerInvoiceInput = {
  completionId: string;
  invoiceReference: string;
  customerPrincipalId: string;
  amountMinor: number;
  currency: string;
};

export type CustomerBillingDisputeInput = {
  disputeReference: string;
  invoiceReference: string;
  reason: string;
  disputedAmountMinor?: number;
};

export type CustomerBillingDisputeReceipt = {
  disputeReference: string;
  disputedAmountMinor: number;
  currency: string;
};

export type CustomerBillingDisputeReview = CustomerBillingDisputeReceipt & {
  reason: string;
  submittedAt: Date;
  invoice: { invoiceReference: string; amountMinor: number };
  delivery: { completionId: string; orderReference: string; terms: string; evidenceReference: string };
};

export interface CustomerBillingDisputeRepository {
  recordInvoice(context: ExecutionContext, input: IssuedCustomerInvoiceInput): Promise<'recorded' | 'not_found' | 'conflict'>;
  readOwnInvoice(context: ExecutionContext, invoiceReference: string): Promise<{ amountMinor: number; currency: string } | undefined>;
  submit(context: ExecutionContext, input: Required<CustomerBillingDisputeInput>): Promise<boolean>;
  read(context: ExecutionContext, disputeReference: string): Promise<CustomerBillingDisputeReview | undefined>;
}

function permitted(context: ExecutionContext, permission: string) {
  return context.principal.kind === 'user' && context.principal.permissions.includes(permission);
}

function fields(input: unknown) {
  return input && typeof input === 'object' ? input as Record<string, unknown> : {};
}

function readId(value: unknown) {
  return typeof value === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value)
    ? value.toLowerCase() : undefined;
}

function readText(value: unknown, maximumLength: number) {
  if (typeof value !== 'string' || value.length > maximumLength || value.includes('\0')) return undefined;
  return value.trim();
}

function validAmount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}

export async function recordIssuedCustomerInvoice(context: ExecutionContext, input: unknown, repository: CustomerBillingDisputeRepository) {
  if (!permitted(context, 'finance.customer_invoice.record')) return err({ code: 'forbidden' });
  const data = fields(input);
  const completionId = readId(data.completionId);
  const invoiceReference = readText(data.invoiceReference, 200);
  const customerPrincipalId = readText(data.customerPrincipalId, 200);
  const { amountMinor, currency } = data;
  if (!completionId || !invoiceReference || !customerPrincipalId || !validAmount(amountMinor)
    || typeof currency !== 'string' || !/^[A-Z]{3}$/.test(currency)) {
    return err({ code: 'invalid_input' });
  }

  const outcome = await repository.recordInvoice(context, { completionId, invoiceReference, customerPrincipalId, amountMinor, currency });
  return outcome === 'recorded' ? ok(true as const) : err({ code: outcome });
}

export async function submitCustomerBillingDispute(context: ExecutionContext, input: unknown, repository: CustomerBillingDisputeRepository) {
  if (!permitted(context, 'finance.customer_invoice.dispute')) return err({ code: 'forbidden' });
  const data = fields(input);
  const disputeReference = readId(data.disputeReference);
  const invoiceReference = readText(data.invoiceReference, 200);
  const reason = readText(data.reason, 4000);
  const requestedAmount = data.disputedAmountMinor;
  if (!disputeReference || !invoiceReference || !reason || (requestedAmount !== undefined && !validAmount(requestedAmount))) {
    return err({ code: 'invalid_input' });
  }

  const invoice = await repository.readOwnInvoice(context, invoiceReference);
  if (!invoice) return err({ code: 'not_found' });
  const disputedAmountMinor = requestedAmount ?? invoice.amountMinor;
  if (disputedAmountMinor > invoice.amountMinor) return err({ code: 'invalid_input' });
  return await repository.submit(context, { disputeReference, invoiceReference, reason, disputedAmountMinor })
    ? ok({ disputeReference, disputedAmountMinor, currency: invoice.currency })
    : err({ code: 'conflict' });
}

export async function getCustomerBillingDispute(context: ExecutionContext, input: unknown, repository: CustomerBillingDisputeRepository) {
  if (!permitted(context, 'finance.customer_invoice.review_dispute')) return err({ code: 'forbidden' });
  const disputeReference = readId(fields(input).disputeReference);
  if (!disputeReference) return err({ code: 'invalid_input' });
  const dispute = await repository.read(context, disputeReference);
  return dispute ? ok(dispute) : err({ code: 'not_found' });
}
