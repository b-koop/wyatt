import { randomUUID } from 'node:crypto';
import { createDatabase, processClaimedWork, withOrganization, type ClaimedWork, type Database } from '@wyatt/db';
import type { ReviewUsContractorReportingInput, ReviewUsWageReportingInput, ReviewPayrollInputsInput, SubmitExpenseClaimInput } from '@wyatt/finance';
import { migrate, migrateModule } from '@wyatt/db/migrate';
import type { ExecutionContext, Result } from '@wyatt/kernel';
import { organizationMigrations } from '@wyatt/organization/migrations';
import { financeMigrations } from '@wyatt/finance/migrations';
import { workflowMigrations } from '@wyatt/workflow/migrations';
import { createWyattApplication, type WyattApplication } from '@wyatt/service';
import { handlers } from '../../apps/worker/src/handlers.js';
 
export class FinanceScenario {
  private ownerDatabase?: Database;
  private database?: Database;
  private wyatt?: WyattApplication;
  private context?: ExecutionContext;
  private created = false;
  private correctionResult?: Result<unknown>;
  private returnResult?: Result<unknown>;
  private reviewClaimId?: string;
  private approverId?: ExecutionContext['principal']['id'];
  private approvalRequestId?: string;
  private selfApprovalResult?: Result<unknown>;
  private selfApprovalAssignments?: readonly {
    readonly approverPrincipalId?: unknown;
    readonly actionable?: unknown;
    readonly decision?: unknown;
    readonly requestDecision?: unknown;
  }[];
  private selfApprovalClaim?: Result<unknown>;
  readonly expense = {
    amount: 42.75,
    transactionDate: '2026-01-14',
    currency: 'USD',
    purpose: 'Parking for a customer site visit',
    receiptReference: 'receipts/expense-001',
  };
  readonly returnReason = 'Please update the receipt evidence to match the submitted expense.';
  readonly correctedExpense = {
    purpose: 'Parking for the customer visit at the corrected location',
    receiptReference: 'receipts/expense-001-corrected',
  };

  readonly possibleDuplicateExpense = {
    ...this.expense,
    purpose: 'Taxi fare after the customer visit',
    receiptReference: 'receipts/expense-002',
  };


  readonly expenseWithoutReceipt = {
    amount: 42.75,
    transactionDate: '2026-01-14',
    currency: 'USD',
    purpose: 'Parking for a customer site visit',
    missingReceiptExplanation: 'The supplier did not provide a receipt for the parking purchase.',
  };
  readonly foreignExpense = {
    ...this.expense,
    currency: 'EUR',
  };

  async prepareDeliveryBillingAccounts() {
    await this.setUpFinancePrincipal(['finance.delivery.record', 'finance.delivery.handoff']);
    const { wyatt, context } = this;
    if (!wyatt || !context) throw new Error('Expected delivery billing accounts');
    const billing = {
      ...context, principal: { ...context.principal, id: randomUUID() as ExecutionContext['principal']['id'],
        permissions: ['finance.delivery.review'] },
    };
    return { finance: wyatt.modules.finance, delivery: context, billing };
  }

  async prepareCustomerBillingAccounts() {
    const { finance, delivery, billing } = await this.prepareDeliveryBillingAccounts();
    const customer = {
      ...delivery, principal: { ...delivery.principal, id: randomUUID() as ExecutionContext['principal']['id'],
        permissions: ['finance.customer_invoice.dispute'] },
    };
    return {
      finance, delivery, customer,
      billing: { ...billing, principal: { ...billing.principal,
        permissions: ['finance.customer_invoice.record', 'finance.customer_invoice.review_dispute'],
      } },
    };
  }

  async preparePayrollResultAccounts() {
    await this.setUpFinancePrincipal(['finance.payroll.results.review']);
    const { wyatt, context } = this;
    if (!wyatt || !context) throw new Error('Expected payroll result review accounts');
    const approver = {
      ...context, principal: { ...context.principal, id: randomUUID() as ExecutionContext['principal']['id'],
        permissions: ['finance.payroll.results.decide', 'finance.payroll.results.read'] },
    };
    return { finance: wyatt.modules.finance, reviewer: context, approver };
  }

  async setUpContractorReportingReview() {
    await this.setUpFinancePrincipal(['finance.payroll.us_contractor_reporting.review']);
  }

  async reviewUsContractorReporting(input: ReviewUsContractorReportingInput, authorized = true) {
    const { wyatt, context } = this;
    if (!wyatt || !context) throw new Error('Expected a contractor reporting reviewer');
    const actor = authorized ? context : { ...context, principal: { ...context.principal, permissions: [] } };
    return wyatt.modules.finance.reviewUsContractorReporting(actor, input);
  }

  async setUpWageReportingReview() {
    await this.setUpFinancePrincipal(['finance.payroll.us_wage_reporting.review']);
  }

  async reviewUsWageReporting(input: ReviewUsWageReportingInput, authorized = true) {
    const { wyatt, context } = this;
    if (!wyatt || !context) throw new Error('Expected a wage reporting reviewer');
    const actor = authorized ? context : { ...context, principal: { ...context.principal, permissions: [] } };
    return wyatt.modules.finance.reviewUsWageReporting(actor, input);
  }

  async setUpPayrollReview() {
    await this.setUpFinancePrincipal(['finance.payroll.inputs.review']);
  }

  async reviewPayrollInputs(input: ReviewPayrollInputsInput, authorized = true) {
    const { wyatt, context } = this;
    if (!wyatt || !context) throw new Error('Expected a payroll review actor');
    const actor = authorized ? context : { ...context, principal: { ...context.principal, permissions: [] } };
    return wyatt.modules.finance.reviewPayrollInputs(actor, input);
  }

  async setUpEmployee(): Promise<void> {
    await this.setUpFinancePrincipal(['finance.expense.submit', 'finance.expense.read.own']);
  }

  private async setUpFinancePrincipal(permissions: readonly string[]): Promise<void> {
    const ownerUrl = process.env.DATABASE_OWNER_URL;
    const appUrl = process.env.DATABASE_APP_URL;
    if (!ownerUrl || !appUrl) throw new Error('DATABASE_OWNER_URL and DATABASE_APP_URL are required for finance scenarios');
    await migrate(ownerUrl);
    await migrateModule(ownerUrl, 'organization', organizationMigrations);
    await migrateModule(ownerUrl, 'workflow', workflowMigrations);
    await migrateModule(ownerUrl, 'finance', financeMigrations);
    this.ownerDatabase = createDatabase(ownerUrl);
    this.database = createDatabase(appUrl);
    this.wyatt = createWyattApplication({ database: this.database, organizationBaseDomain: 'example.test' });
    const creator = {
      id: randomUUID() as ExecutionContext['principal']['id'],
      kind: 'user' as const,
      permissions: ['organization.create'],
    };
    const workspace = await this.wyatt.bootstrap.organization.createWorkspace(creator, {
      name: 'Finance Workspace',
      primaryOperatingJurisdiction: 'United States',
    });
    if (!workspace.ok) throw new Error('Given step must create the finance organization');
    this.created = true;
    this.context = {
      organizationId: workspace.value.id,
      principal: {
        id: randomUUID() as ExecutionContext['principal']['id'],
        kind: 'user',
        permissions,
      },
      now: new Date('2026-01-20T00:00:00.000Z'),
    };
  }

  readonly workAsset = {
    assetReference: 'ASSET-704',
    description: 'Site inspection camera',
    amountMinor: 34500,
    currency: 'USD',
    accountingClassification: 'Field equipment',
    custodianReference: 'FIELD-OPERATIONS',
  };
  private workAssetId?: string;

  async setUpWorkAssetAcquisition() {
    await this.setUpFinancePrincipal(['finance.work_asset.record']);
  }

  async recordWorkAsset(authorized = true, custodianReference = this.workAsset.custodianReference) {
    const { wyatt, context } = this;
    if (!wyatt || !context) throw new Error('Expected an organization for the work asset');
    const result = await wyatt.modules.finance.recordWorkAssetAcquisition(authorized ? context : {
      ...context,
      principal: { ...context.principal, permissions: ['finance.work_asset.read'] },
    }, { ...this.workAsset, custodianReference });
    if (result.ok) this.workAssetId = result.value;
    return result;
  }

  async readWorkAsset(authorized = true) {
    const { wyatt, context, workAssetId } = this;
    if (!wyatt || !context || !workAssetId) throw new Error('Expected the work asset acquisition first');
    return wyatt.modules.finance.getWorkAssetAcquisition(authorized ? {
      ...context,
      principal: { ...context.principal, permissions: ['finance.work_asset.read'] },
    } : context, { assetId: workAssetId });
  }

  readonly financialReportSelection = { periodStart: '2026-01-01', periodEnd: '2026-01-31', currency: 'USD' };
  financialReport?: Result<unknown>;

  async setUpFinancialReportSources() {
    await this.recordPostedEntry();
    const corrected = await this.correctPostedEntry();
    if (!corrected.ok) throw new Error('Expected the source correction to be recorded');
    const { wyatt, context } = this;
    if (!wyatt || !context) throw new Error('Expected a financial report source recorder');
    const otherCurrency = await wyatt.modules.finance.recordPostedAccountingEntry(context, {
      ...this.postedEntry, ledgerReference: 'LEDGER-EUR', currency: 'EUR',
    });
    const afterPeriod = await wyatt.modules.finance.recordPostedAccountingEntry({
      ...context, now: new Date('2026-02-01T00:00:00.000Z'),
    }, { ...this.postedEntry, ledgerReference: 'LEDGER-FEB' });
    if (!otherCurrency.ok || !afterPeriod.ok) throw new Error('Expected source entries outside the selection');
  }

  async prepareFinancialReport(permissions: readonly string[]) {
    const { wyatt, context } = this;
    if (!wyatt || !context) throw new Error('Expected financial report sources first');
    return wyatt.modules.finance.prepareFinancialReport({
      ...context,
      principal: { ...context.principal, permissions },
    }, this.financialReportSelection);
  }

  readonly postedEntry = {
    ledgerReference: 'LEDGER-2026-110',
    amountMinor: 12500,
    currency: 'USD',
    approvalReference: 'POSTING-110',
  };
  readonly accountingCorrection = {
    correctedAmountMinor: 12000,
    reason: 'The entry used an outdated supplier amount',
    policyReference: 'ACCOUNTING-POLICY-4',
    approvalReference: 'CORRECTION-110',
  };
  private postedEntryId?: string;

  async recordPostedEntry() {
    await this.setUpFinancePrincipal(['finance.accounting.entry.record']);
    const { wyatt, context } = this;
    if (!wyatt || !context) throw new Error('Expected a posted accounting entry recorder');
    const result = await wyatt.modules.finance.recordPostedAccountingEntry(context, this.postedEntry);
    if (!result.ok) throw new Error('Expected the original posting to be recorded');
    this.postedEntryId = result.value;
  }

  async correctPostedEntry(authorized = true, correctedAmountMinor = this.accountingCorrection.correctedAmountMinor) {
    const { wyatt, context, postedEntryId } = this;
    if (!wyatt || !context || !postedEntryId) throw new Error('Original posting must be recorded first');
    return wyatt.modules.finance.recordAccountingCorrection(authorized ? {
      ...context,
      principal: {
        ...context.principal,
        id: randomUUID() as ExecutionContext['principal']['id'],
        permissions: ['finance.accounting.correction.record'],
      },
    } : context, { entryId: postedEntryId, ...this.accountingCorrection, correctedAmountMinor });
  }

  async readPostedEntryHistory() {
    const { wyatt, context, postedEntryId } = this;
    if (!wyatt || !context || !postedEntryId) throw new Error('Original posting must be recorded first');
    return wyatt.modules.finance.getAccountingEntryHistory({
      ...context,
      principal: { ...context.principal, permissions: ['finance.accounting.history.read'] },
    }, { entryId: postedEntryId });
  }

  readonly reconciliationPeriod = { periodStart: '2026-01-01', periodEnd: '2026-01-31' };
  readonly matchedPayment = { reference: 'PAY-301', date: '2026-01-18', amountMinor: 12500, currency: 'USD' };
  readonly matchedAccounting = { ...this.matchedPayment, date: '2026-01-19' };
  readonly unmatchedPayment = { ...this.matchedPayment, reference: 'PAY-302' };
  readonly mismatchedPayment = { ...this.matchedPayment, reference: 'PAY-303' };
  readonly mismatchedAccounting = { ...this.mismatchedPayment, amountMinor: 12501 };
  readonly unmatchedAccounting = { ...this.matchedAccounting, reference: 'PAY-304' };
  private reconciliationId?: string;

  async recordReconciliationSources() {
    await this.setUpFinancePrincipal(['finance.reconciliation.sources.record']);
    const { wyatt, context } = this;
    if (!wyatt || !context) throw new Error('Expected a reconciliation source recorder');
    const result = await wyatt.modules.finance.recordPaymentReconciliationSources(context, {
      ...this.reconciliationPeriod,
      payments: [this.matchedPayment, this.unmatchedPayment, this.mismatchedPayment],
      accounting: [this.matchedAccounting, this.mismatchedAccounting, this.unmatchedAccounting],
    });
    if (!result.ok) throw new Error('Expected the reconciliation sources to be recorded');
    this.reconciliationId = result.value;
  }

  async reconcilePayments(authorized = true) {
    const { wyatt, context, reconciliationId } = this;
    if (!wyatt || !context || !reconciliationId) throw new Error('Reconciliation sources must be recorded first');
    return wyatt.modules.finance.reconcilePaymentRecords(authorized ? {
      ...context,
      principal: { ...context.principal, permissions: ['finance.reconciliation.perform'] },
    } : context, { reconciliationId });
  }

  async readPaymentReconciliation() {
    const { wyatt, context, reconciliationId } = this;
    if (!wyatt || !context || !reconciliationId) throw new Error('Reconciliation sources must be recorded first');
    return wyatt.modules.finance.getPaymentReconciliation({
      ...context,
      principal: { ...context.principal, permissions: ['finance.reconciliation.read'] },
    }, { reconciliationId });
  }

  readonly supplierInvoice = {
    invoiceReference: 'INV-SUP-104',
    supplierReference: 'SUP-220',
    reviewReference: 'REVIEW-230',
  };
  readonly supplierInvoiceAccountCode = '6100';
  private supplierInvoiceId?: string;

  async approveSupplierInvoice() {
    await this.setUpFinancePrincipal(['finance.supplier_invoice.approval.record']);
    const { wyatt, context } = this;
    if (!wyatt || !context) throw new Error('Expected a supplier invoice approver');
    const approved = await wyatt.modules.finance.recordSupplierInvoiceApproval(context, this.supplierInvoice);
    if (!approved.ok) throw new Error('Expected the invoice approval to be recorded');
    this.supplierInvoiceId = approved.value;
  }

  async accountForSupplierInvoice(authorized = true) {
    const { wyatt, context, supplierInvoiceId } = this;
    if (!wyatt || !context || !supplierInvoiceId) throw new Error('Invoice approval must be recorded first');
    const actor = authorized ? {
      ...context,
      principal: {
        id: randomUUID() as ExecutionContext['principal']['id'],
        kind: 'user' as const,
        permissions: ['finance.supplier_invoice.accounting.record'],
      },
    } : context;
    return wyatt.modules.finance.recordSupplierInvoiceAccounting(actor, {
      invoiceId: supplierInvoiceId,
      accountCode: this.supplierInvoiceAccountCode,
    });
  }

  async readSupplierInvoiceAccounting() {
    const { wyatt, context, supplierInvoiceId } = this;
    if (!wyatt || !context || !supplierInvoiceId) throw new Error('Invoice approval must be recorded first');
    return wyatt.modules.finance.getSupplierInvoiceAccounting({
      ...context,
      principal: {
        id: randomUUID() as ExecutionContext['principal']['id'],
        kind: 'user',
        permissions: ['finance.supplier_invoice.accounting.read'],
      },
    }, { invoiceId: supplierInvoiceId });
  }

  readonly contractorInvoice = {
    invoiceReference: 'INV-104',
    agreementReference: 'CON-220',
    workDescription: 'Completed site inspection under the service agreement',
    amountMinor: 87500,
    currency: 'USD',
  };
  private contractorInvoiceId?: string;
  submittedContractorInvoice?: Result<unknown>;
  duplicateContractorInvoice?: Result<unknown>;
  ownContractorInvoice?: Result<unknown>;
  otherContractorInvoice?: Result<unknown>;

  async setUpContractorInvoice(): Promise<void> {
    await this.setUpFinancePrincipal(['finance.invoice.submit.own', 'finance.invoice.read.own']);
  }

  async submitContractorInvoice(): Promise<void> {
    const { wyatt, context } = this;
    if (!wyatt || !context) throw new Error('Given steps must establish a contractor');
    const result = await wyatt.modules.finance.submitContractorInvoice(context, this.contractorInvoice);
    this.submittedContractorInvoice = result;
    if (result.ok) this.contractorInvoiceId = result.value.id;
    this.duplicateContractorInvoice = await wyatt.modules.finance.submitContractorInvoice(context, this.contractorInvoice);
  }

  readonly invoiceReturnReason = 'Please itemize the site inspection work';
  readonly invoiceCorrection = { workDescription: 'Site inspection and documented findings', amountMinor: 85000 };

  async returnContractorInvoice(reason = this.invoiceReturnReason, authorized = true) {
    const { wyatt, context, contractorInvoiceId } = this;
    if (!wyatt || !context || !contractorInvoiceId) throw new Error('Invoice must be submitted before review');
    return wyatt.modules.finance.returnContractorInvoiceForCorrection({
      ...context,
      principal: {
        ...context.principal,
        id: randomUUID() as ExecutionContext['principal']['id'],
        permissions: authorized ? ['finance.invoice.review'] : [],
      },
    }, { invoiceId: contractorInvoiceId, reason });
  }

  async correctContractorInvoice(asOtherContractor = false) {
    const { wyatt, context, contractorInvoiceId } = this;
    if (!wyatt || !context || !contractorInvoiceId) throw new Error('Invoice must be submitted before correction');
    const actor = asOtherContractor ? {
      ...context,
      principal: { ...context.principal, id: randomUUID() as ExecutionContext['principal']['id'] },
    } : context;
    return wyatt.modules.finance.correctOwnContractorInvoice(actor, { invoiceId: contractorInvoiceId, ...this.invoiceCorrection });
  }

  readonly invoicePaymentNextAction = 'Contact finance to confirm your payment details';

  async approveContractorInvoice() {
    const { wyatt, context, contractorInvoiceId } = this;
    if (!wyatt || !context || !contractorInvoiceId) throw new Error('Invoice must be submitted before approval');
    return wyatt.modules.finance.approveContractorInvoice({
      ...context,
      principal: {
        ...context.principal,
        id: randomUUID() as ExecutionContext['principal']['id'],
        permissions: ['finance.invoice.review'],
      },
    }, { invoiceId: contractorInvoiceId });
  }

  async recordInvoicePaymentRejection(authorized = true) {
    const { wyatt, context, contractorInvoiceId } = this;
    if (!wyatt || !context || !contractorInvoiceId) throw new Error('Invoice must be submitted before recording payment');
    return wyatt.modules.finance.recordContractorInvoicePaymentRejection({
      ...context,
      principal: {
        ...context.principal,
        id: randomUUID() as ExecutionContext['principal']['id'],
        permissions: authorized ? ['finance.invoice.payment.record'] : ['finance.invoice.review'],
      },
    }, { invoiceId: contractorInvoiceId, nextAction: this.invoicePaymentNextAction });
  }

  async readContractorInvoiceStatus(): Promise<void> {
    const { wyatt, context, contractorInvoiceId } = this;
    if (!wyatt || !context || !contractorInvoiceId) throw new Error('When step must record the contractor invoice');
    const input = { invoiceId: contractorInvoiceId };
    this.ownContractorInvoice = await wyatt.modules.finance.getOwnContractorInvoice(context, input);
    this.otherContractorInvoice = await wyatt.modules.finance.getOwnContractorInvoice({
      ...context,
      principal: { ...context.principal, id: randomUUID() as ExecutionContext['principal']['id'] },
    }, input);
  }

  async submitExpense(expense: SubmitExpenseClaimInput = this.expense): Promise<void> {
    if (!this.wyatt || !this.context) throw new Error('Given steps must establish an employee expense context first');
    this.result = await this.wyatt.modules.finance.submitExpenseClaim(this.context, expense);
  }

  async setUpClaimForWorkflowReview(): Promise<void> {
    await this.setUpEmployee();
    if (!this.wyatt || !this.context) throw new Error('Given step must establish an employee expense context first');
    const workflow = this.wyatt.modules.workflow as unknown as Record<string, (context: ExecutionContext, input: unknown) => Promise<Result<unknown>>>;
    const reviewerId = randomUUID() as ExecutionContext['principal']['id'];
    const policyContext: ExecutionContext = {
      ...this.context,
      principal: {
        ...this.context.principal,
        permissions: [...this.context.principal.permissions, 'organization.approval-policy.manage'],
      },
    };
    const group = await workflow.configureApprovalGroup(policyContext, {
      name: 'Expense claim reviewers',
      approverPrincipalIds: [reviewerId],
    });
    if (!group.ok || typeof group.value !== 'object' || group.value === null || !('id' in group.value) || typeof group.value.id !== 'string') {
      throw new Error('Expected an expense claim approver group to be configured');
    }
    const policy = await workflow.configureApprovalPolicy(policyContext, {
      action: 'finance.expense_claim.review',
      expression: { allOf: [{ groupId: group.value.id, mode: 'oneOf' }] },
    });
    if (!policy.ok) throw new Error('Expected an expense claim approval policy to be configured');
    await this.submitExpense();
    const claim = this.result?.ok ? this.result.value as { readonly id?: unknown } : undefined;
    if (!claim || typeof claim.id !== 'string') throw new Error('Expected the expense claim to be submitted');
    this.reviewClaimId = claim.id;
    this.approverId = reviewerId;
    const reviewerContext: ExecutionContext = {
      ...this.context,
      principal: { id: reviewerId, kind: 'user', permissions: ['finance.expense.review.read'] },
    };
    const reviewerClaim = await this.wyatt.modules.finance.getExpenseClaimForReview(reviewerContext, { claimId: claim.id });
    if (!reviewerClaim.ok || reviewerClaim.value.receiptReference !== this.expense.receiptReference) {
      throw new Error('Expected the authorized reviewer to read the submitted claim and supporting evidence');
    }
    const workflowReviewerContext: ExecutionContext = {
      ...reviewerContext,
      principal: {
        ...reviewerContext.principal,
        permissions: [...reviewerContext.principal.permissions, 'workflow.approval.decide'],
      },
    };
    const requests = await this.wyatt.modules.workflow.listApprovalRequestsForSubject(workflowReviewerContext, {
      action: 'finance.expense_claim.review',
      subjectId: claim.id,
    });
    if (!requests.ok || !Array.isArray(requests.value)) throw new Error('Expected a workflow approval request for the submitted expense claim');
    const request = requests.value.find((candidate) => typeof candidate === 'object' && candidate !== null && 'approverPrincipalId' in candidate && candidate.approverPrincipalId === reviewerId);
    if (!request || typeof request !== 'object' || !('id' in request) || typeof request.id !== 'string') {
      throw new Error('Expected an approval request assigned to the configured reviewer');
    }
    this.approvalRequestId = request.id;
  }

  async setUpSelfApprovalConflict(): Promise<void> {
    await this.setUpEmployee();
    if (!this.wyatt || !this.context) throw new Error('Given step must establish an employee expense context first');
    const claimantId = this.context.principal.id;
    const reviewerId = randomUUID() as ExecutionContext['principal']['id'];
    const policyContext: ExecutionContext = {
      ...this.context,
      principal: {
        ...this.context.principal,
        permissions: [...this.context.principal.permissions, 'organization.approval-policy.manage'],
      },
    };
    const workflow = this.wyatt.modules.workflow as unknown as Record<string, (context: ExecutionContext, input: unknown) => Promise<Result<unknown>>>;
    const group = await workflow.configureApprovalGroup(policyContext, {
      name: 'Expense claimant and authorized reviewer',
      approverPrincipalIds: [claimantId, reviewerId],
    });
    if (!group.ok || typeof group.value !== 'object' || group.value === null || !('id' in group.value) || typeof group.value.id !== 'string') {
      throw new Error('Expected an expense claim approver group to be configured');
    }
    const policy = await workflow.configureApprovalPolicy(policyContext, {
      action: 'finance.expense_claim.review',
      expression: { allOf: [{ groupId: group.value.id, mode: 'oneOf' }] },
    });
    if (!policy.ok) throw new Error('Expected an expense claim approval policy to be configured');
    await this.submitExpense();
    const claim = this.result?.ok ? this.result.value as { readonly id?: unknown } : undefined;
    if (!claim || typeof claim.id !== 'string') throw new Error('Expected the expense claim to be submitted');
    this.reviewClaimId = claim.id;
    this.approverId = reviewerId;
    const reviewerContext: ExecutionContext = {
      ...this.context,
      principal: { id: reviewerId, kind: 'user', permissions: ['workflow.approval.decide'] },
    };
    const requests = await this.wyatt.modules.workflow.listApprovalRequestsForSubject(reviewerContext, {
      action: 'finance.expense_claim.review',
      subjectId: claim.id,
    });
    if (!requests.ok || !Array.isArray(requests.value)) throw new Error('Expected a workflow approval request for the submitted expense claim');
    const request = requests.value.find((candidate) => typeof candidate === 'object' && candidate !== null && 'approverPrincipalId' in candidate && candidate.approverPrincipalId === reviewerId);
    if (!request || typeof request !== 'object' || !('id' in request) || typeof request.id !== 'string') {
      throw new Error('Expected an approval request assigned to the authorized reviewer');
    }
    this.approvalRequestId = request.id;
    const claimantContext: ExecutionContext = {
      ...this.context,
      principal: { ...this.context.principal, permissions: [...this.context.principal.permissions, 'workflow.approval.decide'] },
    };
    const claimantRequests = await this.wyatt.modules.workflow.listApprovalRequestsForSubject(claimantContext, {
      action: 'finance.expense_claim.review',
      subjectId: claim.id,
    });
    if (!claimantRequests.ok || !Array.isArray(claimantRequests.value)
      || !claimantRequests.value.some((candidate) => typeof candidate === 'object' && candidate !== null
        && 'approverPrincipalId' in candidate && candidate.approverPrincipalId === claimantId
        && 'actionable' in candidate && candidate.actionable === true
        && 'decision' in candidate && candidate.decision === null)) {
      throw new Error('Expected an actionable approval request assigned to the claimant');
    }
  }

  async attemptClaimantApproval(): Promise<void> {
    if (!this.wyatt || !this.context || !this.approvalRequestId || !this.reviewClaimId || !this.approverId) {
      throw new Error('Given step must configure self-approval and submit the claim first');
    }
    this.selfApprovalResult = await this.wyatt.modules.workflow.decideApprovalRequest({
      ...this.context,
      principal: { ...this.context.principal, permissions: [...this.context.principal.permissions, 'workflow.approval.decide'] },
    }, { requestId: this.approvalRequestId, decision: 'approved', reason: 'Claimant attempted self-approval' });
    const reviewerContext: ExecutionContext = {
      ...this.context,
      principal: { id: this.approverId, kind: 'user', permissions: ['workflow.approval.decide'] },
    };
    const requests = await this.wyatt.modules.workflow.listApprovalRequestsForSubject(reviewerContext, {
      action: 'finance.expense_claim.review',
      subjectId: this.reviewClaimId,
    });
    if (!requests.ok || !Array.isArray(requests.value)) throw new Error('Expected the authorized reviewer to retain access to the approval assignment');
    this.selfApprovalAssignments = requests.value.filter((candidate) =>
      typeof candidate === 'object' && candidate !== null && 'approverPrincipalId' in candidate
      && candidate.approverPrincipalId === this.approverId,
    ) as readonly {
      readonly approverPrincipalId?: unknown;
      readonly actionable?: unknown;
      readonly decision?: unknown;
      readonly requestDecision?: unknown;
    }[];
    this.selfApprovalClaim = await this.wyatt.modules.finance.getOwnExpenseClaim(this.context, { claimId: this.reviewClaimId });
  }

  get selfApprovalOutcome(): {
    readonly result?: Result<unknown>;
    readonly assignments?: readonly {
      readonly approverPrincipalId?: unknown;
      readonly actionable?: unknown;
      readonly decision?: unknown;
      readonly requestDecision?: unknown;
    }[];
    readonly claim?: Result<unknown>;
  } {
    return { result: this.selfApprovalResult, assignments: this.selfApprovalAssignments, claim: this.selfApprovalClaim };
  }


  async decideExpenseClaim(decision: 'approved' | 'rejected', reason: string): Promise<void> {
    if (!this.wyatt || !this.context || !this.approverId || !this.approvalRequestId || !this.reviewClaimId) {
      throw new Error('Given step must configure review and submit the claim before deciding');
    }
    const reviewerContext: ExecutionContext = {
      ...this.context,
      principal: { id: this.approverId, kind: 'user', permissions: ['workflow.approval.decide'] },
    };
    const result = await this.wyatt.modules.workflow.decideApprovalRequest(reviewerContext, {
      requestId: this.approvalRequestId,
      decision,
      reason,
    });
    if (!result.ok) throw new Error('Expected the configured approver to decide the expense claim');
    await this.processWorkflowDecisionEvent();
  }

  readonly reimbursementRejectionReason = 'The bank rejected the destination account';
  reimbursementPaymentException?: Result<unknown>;

  async recordReimbursementRejection() {
    const { wyatt, context, reviewClaimId } = this;
    if (!wyatt || !context || !reviewClaimId) throw new Error('An expense claim must exist before recording a payment result');
    return wyatt.modules.finance.recordReimbursementPaymentRejection({
      ...context,
      principal: {
        id: randomUUID() as ExecutionContext['principal']['id'],
        kind: 'user',
        permissions: ['finance.reimbursement.payment.record'],
      },
    }, { claimId: reviewClaimId, reason: this.reimbursementRejectionReason });
  }

  async readReimbursementException(authorized: boolean) {
    const { wyatt, context, reviewClaimId } = this;
    if (!wyatt || !context || !reviewClaimId) throw new Error('An expense claim must exist before reviewing a payment result');
    return wyatt.modules.finance.getReimbursementPaymentException(authorized ? {
      ...context,
      principal: {
        id: randomUUID() as ExecutionContext['principal']['id'],
        kind: 'user',
        permissions: ['finance.reimbursement.payment.read'],
      },
    } : context, { claimId: reviewClaimId });
  }

  async reviewExpenseDecision(): Promise<void> {
    if (!this.wyatt || !this.context || !this.reviewClaimId) throw new Error('Given step must submit the claim before claimant history is reviewed');
    this.reviewResult = await this.wyatt.modules.finance.getOwnExpenseClaim(this.context, { claimId: this.reviewClaimId });
  }

  private async processWorkflowDecisionEvent(): Promise<void> {
    const ownerDatabase = this.ownerDatabase;
    const database = this.database;
    const context = this.context;
    const subjectId = this.reviewClaimId;
    if (!ownerDatabase || !database || !context || !subjectId) throw new Error('Given step must establish and submit the expense claim first');
    const event = await withOrganization(ownerDatabase, context, async (_transaction, client) => {
      const result = await client.query<{ readonly id: string; readonly eventId: string; readonly name: string; readonly payload: unknown; readonly attempts: number }>(
        `SELECT id, event_id AS "eventId", event_type AS name, payload, attempts
         FROM platform.outbox
         WHERE organization_id=$1 AND aggregate_id=$2 AND event_type='workflow.RequestDecided' AND completed_at IS NULL
         ORDER BY occurred_at, id LIMIT 1`,
        [context.organizationId, subjectId],
      );
      return result.rows[0];
    });
    if (!event) throw new Error('Expected workflow.RequestDecided in the outbox after the reviewer decision');
    const work: ClaimedWork = { kind: 'outbox', organizationId: context.organizationId, ...event };
    const handler = handlers[work.name];
    if (!handler) throw new Error(`No worker handler is registered for ${work.name}`);
    const workerContext: ExecutionContext = {
      organizationId: context.organizationId,
      principal: { id: 'worker' as ExecutionContext['principal']['id'], kind: 'client', permissions: [] },
      now: new Date(),
    };
    await processClaimedWork(database, work, (transaction, client) => handler(work, workerContext, transaction, client));
  }

  async submitExpenseWithoutReceipt(): Promise<void> {
    await this.submitExpense(this.expenseWithoutReceipt);
  }
  async returnExpenseForReview(): Promise<void> {
    if (!this.wyatt || !this.context || !this.result?.ok) {
      throw new Error('Given steps must submit an expense claim before a reviewer can return it');
    }
    const claim = this.result.value as { readonly id?: unknown };
    if (typeof claim.id !== 'string') throw new Error('The submitted claim must have an identifier');
    this.returnResult = await this.wyatt.modules.finance.returnExpenseClaim({
      ...this.context,
      principal: {
        id: randomUUID() as ExecutionContext['principal']['id'],
        kind: 'user',
        permissions: ['finance.expense.review.return'],
      },
    }, {
      claimId: claim.id,
      reason: this.returnReason,
    });
  }

  async reviewReturnedExpense(): Promise<void> {
    if (!this.wyatt || !this.context || !this.returnResult?.ok) {
      throw new Error('Given steps must have a reviewer return the claim before it can be reviewed by the employee');
    }
    const returnedClaim = this.returnResult.value as { readonly id?: unknown };
    if (typeof returnedClaim.id !== 'string') throw new Error('The returned claim must have an identifier');
    this.reviewResult = await this.wyatt.modules.finance.getOwnExpenseClaim(this.context, {
      claimId: returnedClaim.id,
    });
  }
  async setUpReturnedExpense(): Promise<void> {
    await this.setUpEmployee();
    await this.submitExpense();
    await this.returnExpenseForReview();
  }

  async correctReturnedExpense(): Promise<void> {
    if (!this.wyatt || !this.context || !this.returnResult?.ok) {
      throw new Error('Given steps must have a reviewer return the claim before it can be corrected');
    }
    const returnedClaim = this.returnResult.value as { readonly id?: unknown };
    if (typeof returnedClaim.id !== 'string') throw new Error('The returned claim must have an identifier');
    this.correctionResult = await this.wyatt.modules.finance.correctReturnedExpenseClaim({
      ...this.context,
      principal: {
        ...this.context.principal,
        permissions: [...this.context.principal.permissions, 'finance.expense.correct.own'],
      },
    }, {
      claimId: returnedClaim.id,
      ...this.correctedExpense,
    });
  }

  async reviewCorrectedExpense(): Promise<void> {
    if (!this.wyatt || !this.context || !this.correctionResult?.ok) {
      throw new Error('When steps must correct the returned claim before the employee reviews it');
    }
    const correctedClaim = this.correctionResult.value as { readonly id?: unknown };
    if (typeof correctedClaim.id !== 'string') throw new Error('The corrected claim must have an identifier');
    this.reviewResult = await this.wyatt.modules.finance.getOwnExpenseClaim(this.context, {
      claimId: correctedClaim.id,
    });
  }


  async reviewExpenseDetails(): Promise<void> {
    if (!this.wyatt || !this.context || !this.result?.ok) {
      throw new Error('Given steps must submit an expense claim before it can be reviewed');
    }
    const submittedClaim = this.result.value as { readonly id?: unknown };
    if (typeof submittedClaim.id !== 'string') throw new Error('The submitted claim must have an identifier');
    this.reviewResult = await this.wyatt.modules.finance.getOwnExpenseClaim(this.context, {
      claimId: submittedClaim.id,
    });
  }

  get reviewedClaim(): Result<unknown> | undefined {
    return this.reviewResult;
  }

  get submittedClaim(): Result<unknown> | undefined {
    return this.result;
  }

  async close(): Promise<void> {
    const ownerDatabase = this.ownerDatabase;
    const database = this.database;
    const context = this.context;
    try {
      if (ownerDatabase && context && this.created) {
        await withOrganization(ownerDatabase, context, async (_transaction, client) => {
          await client.query('DELETE FROM platform.inbox WHERE organization_id=$1', [context.organizationId]);
          await client.query('DELETE FROM platform.outbox WHERE organization_id=$1', [context.organizationId]);
          await client.query('DELETE FROM workflow.approval_policy_requests WHERE organization_id=$1', [context.organizationId]);
          await client.query('DELETE FROM workflow.approval_policies WHERE organization_id=$1', [context.organizationId]);
          await client.query('DELETE FROM workflow.approval_groups WHERE organization_id=$1', [context.organizationId]);
        });
        await ownerDatabase.pool.query('DELETE FROM organization.workspaces WHERE organization_id=$1', [context.organizationId]);
      }
    } finally {
      await Promise.all([ownerDatabase?.close(), database?.close()]);
    }
  }
}
