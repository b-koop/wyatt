import { expect } from '@playwright/test';
import { Given, When, Then } from '../../support/fixtures';

Given('an employee has incurred a work expense under an applicable organizational process', async ({ financeScenario }) => {
  await financeScenario.setUpEmployee();
});

When('the employee submits the amount, transaction date, currency, purpose, along with any available receipt', async ({ financeScenario }) => {
  await financeScenario.submitExpense();
});

Then('the employee can see the submitted claim plus its review status', async ({ financeScenario }) => {
  expect(financeScenario.submittedClaim).toMatchObject({
    ok: true,
    value: {
      ...financeScenario.expense,
      reviewStatus: 'pending_review',
    },
  });
});

Given('an employee has incurred a work expense but cannot provide a receipt', async ({ financeScenario }) => {
  await financeScenario.setUpEmployee();
});

When('the employee submits the claim with an explanation', async ({ financeScenario }) => {
  await financeScenario.submitExpenseWithoutReceipt();
});

Then('the employee can see whether the claim is accepted for review or needs more information', async ({ financeScenario }) => {
  expect(financeScenario.submittedClaim).toMatchObject({
    ok: true,
    value: {
      ...financeScenario.expenseWithoutReceipt,
      reviewStatus: 'pending_review',
    },
  });
});

Given('an employee has already submitted a claim with a transaction date, currency, and amount', async ({ financeScenario }) => {
  await financeScenario.setUpEmployee();
  await financeScenario.submitExpense();
});

When('the employee submits another claim with the same transaction date, currency, and amount', async ({ financeScenario }) => {
  await financeScenario.submitExpense(financeScenario.possibleDuplicateExpense);
});

Then('the employee can see the new claim flagged as a possible duplicate while it remains pending review', async ({ financeScenario }) => {
  expect(financeScenario.submittedClaim).toMatchObject({
    ok: true,
    value: {
      possibleDuplicate: true,
      reviewStatus: 'pending_review',
    },
  });
});

Given('the claimant is assigned as an approver for their own claim alongside an authorized reviewer', async ({ financeScenario }) => {
  await financeScenario.setUpSelfApprovalConflict();
});

When('the claimant attempts to approve their claim', async ({ financeScenario }) => {
  await financeScenario.attemptClaimantApproval();
});

Then('the attempt is denied and the claim remains pending for the authorized reviewer', async ({ financeScenario }) => {
  expect(financeScenario.selfApprovalOutcome.result).toMatchObject({ ok: false, error: { code: 'forbidden' } });
  expect(financeScenario.selfApprovalOutcome.assignments).toEqual([
    expect.objectContaining({
      actionable: true,
      decision: null,
      requestDecision: null,
    }),
  ]);
  expect(financeScenario.selfApprovalOutcome.claim).toMatchObject({ ok: true, value: { reviewStatus: 'pending_review' } });
});

Given('an authorized approver has a submitted claim with its supporting evidence', async ({ financeScenario }) => {
  await financeScenario.setUpClaimForWorkflowReview();
});

When('the approver {word} the claim with the reason {string}', async ({ financeScenario }, decision: 'approves' | 'rejects', reason: string) => {
  await financeScenario.decideExpenseClaim(decision === 'approves' ? 'approved' : 'rejected', reason);
});

Then('the claimant can see the {string} decision with reason {string} in the claim history', async ({ financeScenario }, status: 'approved' | 'rejected', reason: string) => {
  await financeScenario.reviewExpenseDecision();
  expect(financeScenario.reviewedClaim).toMatchObject({
    ok: true,
    value: {
      reviewStatus: status,
      decisionHistory: [
        expect.objectContaining({
          eventType: 'submitted',
          purpose: financeScenario.expense.purpose,
          receiptReference: financeScenario.expense.receiptReference,
        }),
        expect.objectContaining({
          eventType: status,
          reasons: [reason],
          reviewStatus: status,
        }),
      ],
    },
  });
});


Given('an employee has submitted an expense claim for review', async ({ financeScenario }) => {
  await financeScenario.setUpEmployee();
  await financeScenario.submitExpense();
});

When('a reviewer returns the claim with a reason', async ({ financeScenario }) => {
  await financeScenario.returnExpenseForReview();
});

Then('the employee can see the claim returned with the reason in its decision history', async ({ financeScenario }) => {
  await financeScenario.reviewReturnedExpense();
  expect(financeScenario.reviewedClaim).toMatchObject({
    ok: true,
    value: {
      reviewStatus: 'returned',
      decisionHistory: [
        expect.objectContaining({
          eventType: 'submitted',
          purpose: financeScenario.expense.purpose,
          reviewStatus: 'pending_review',
        }),
        expect.objectContaining({
          eventType: 'returned',
          reason: financeScenario.returnReason,
          reviewStatus: 'returned',
        }),
      ],
    },
  });
});
Given('a reviewer has returned an employee\'s expense claim with a reason', async ({ financeScenario }) => {
  await financeScenario.setUpReturnedExpense();
});

When('the employee corrects the claim\'s purpose and receipt evidence', async ({ financeScenario }) => {
  await financeScenario.correctReturnedExpense();
});

Then('the employee can see the revised claim pending review with its original submission and return reason in the decision history', async ({ financeScenario }) => {
  await financeScenario.reviewCorrectedExpense();
  expect(financeScenario.reviewedClaim).toMatchObject({
    ok: true,
    value: {
      amount: financeScenario.expense.amount,
      currency: financeScenario.expense.currency,
      transactionDate: financeScenario.expense.transactionDate,
      purpose: financeScenario.correctedExpense.purpose,
      receiptReference: financeScenario.correctedExpense.receiptReference,
      reviewStatus: 'pending_review',
      decisionHistory: [
        expect.objectContaining({
          eventType: 'submitted',
          amount: financeScenario.expense.amount,
          transactionDate: financeScenario.expense.transactionDate,
          currency: financeScenario.expense.currency,
          purpose: financeScenario.expense.purpose,
          receiptReference: financeScenario.expense.receiptReference,
        }),
        expect.objectContaining({
          eventType: 'returned',
          reason: financeScenario.returnReason,
          reviewStatus: 'returned',
        }),
        expect.objectContaining({
          eventType: 'corrected',
          amount: financeScenario.expense.amount,
          transactionDate: financeScenario.expense.transactionDate,
          currency: financeScenario.expense.currency,
          purpose: financeScenario.correctedExpense.purpose,
          receiptReference: financeScenario.correctedExpense.receiptReference,
          reviewStatus: 'pending_review',
        }),
      ],
    },
  });
});



Given('an employee submits a claim in a currency different from the organization\'s reporting currency', async ({ financeScenario }) => {
  await financeScenario.setUpEmployee();
  await financeScenario.submitExpense(financeScenario.foreignExpense);
});

When('the employee reviews the claim details', async ({ financeScenario }) => {
  await financeScenario.reviewExpenseDetails();
});

Then('the employee can see the original amount, currency, transaction date, plus any confirmed conversion basis', async ({ financeScenario }) => {
  expect(financeScenario.reviewedClaim).toMatchObject({
    ok: true,
    value: {
      amount: financeScenario.foreignExpense.amount,
      currency: financeScenario.foreignExpense.currency,
      transactionDate: financeScenario.foreignExpense.transactionDate,
      conversionBasis: null,
    },
  });
});

Given('a contractor has completed work covered by an agreement', async ({ financeScenario }) => {
  await financeScenario.setUpContractorInvoice();
});

When('the contractor submits an invoice with the agreed identifying details', async ({ financeScenario }) => {
  await financeScenario.submitContractorInvoice();
});

Then('the contractor can see whether the invoice is received, with review pending', async ({ financeScenario }) => {
  expect(financeScenario.submittedContractorInvoice).toMatchObject({
    ok: true,
    value: { ...financeScenario.contractorInvoice, status: 'pending_review', receivedAt: expect.any(Date) },
  });
  expect(financeScenario.duplicateContractorInvoice).toEqual({ ok: false, error: { code: 'conflict' } });
  await financeScenario.readContractorInvoiceStatus();
  expect(financeScenario.ownContractorInvoice).toEqual(financeScenario.submittedContractorInvoice);
  expect(financeScenario.otherContractorInvoice).toEqual({ ok: false, error: { code: 'not_found' } });
});

Given('an invoice reviewer has returned an invoice with a reason', async ({ financeScenario }) => {
  await financeScenario.setUpContractorInvoice();
  await financeScenario.submitContractorInvoice();
  expect(await financeScenario.correctContractorInvoice()).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await financeScenario.returnContractorInvoice('Missing details', false)).toEqual({
    ok: false, error: { code: 'forbidden' },
  });
  expect(await financeScenario.returnContractorInvoice(' ')).toEqual({ ok: false, error: { code: 'invalid_input' } });
  expect(await financeScenario.returnContractorInvoice()).toEqual({ ok: true, value: true });
  expect(await financeScenario.returnContractorInvoice('Replacement reason')).toEqual({
    ok: false, error: { code: 'conflict' },
  });
  await financeScenario.readContractorInvoiceStatus();
  expect(financeScenario.ownContractorInvoice).toMatchObject({
    ok: true,
    value: { status: 'returned_for_correction', priorDecision: { reason: financeScenario.invoiceReturnReason } },
  });
});

When('the contractor submits a corrected invoice', async ({ financeScenario }) => {
  expect(await financeScenario.correctContractorInvoice(true)).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await financeScenario.correctContractorInvoice()).toEqual({ ok: true, value: true });
  expect(await financeScenario.correctContractorInvoice()).toEqual({ ok: false, error: { code: 'conflict' } });
});

Then('the contractor can see the corrected invoice status, plus the prior decision', async ({ financeScenario }) => {
  await financeScenario.readContractorInvoiceStatus();
  expect(financeScenario.ownContractorInvoice).toMatchObject({
    ok: true,
    value: {
      ...financeScenario.contractorInvoice,
      ...financeScenario.invoiceCorrection,
      status: 'corrected_pending_review',
      correctedAt: expect.any(Date),
      priorDecision: { reason: financeScenario.invoiceReturnReason, decidedAt: expect.any(Date) },
    },
  });
  expect(financeScenario.otherContractorInvoice).toEqual({ ok: false, error: { code: 'not_found' } });
});

Given('an approved invoice has a rejected payment result', async ({ financeScenario }) => {
  await financeScenario.setUpContractorInvoice();
  await financeScenario.submitContractorInvoice();
  expect(await financeScenario.recordInvoicePaymentRejection()).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await financeScenario.returnContractorInvoice()).toEqual({ ok: true, value: true });
  expect(await financeScenario.approveContractorInvoice()).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await financeScenario.correctContractorInvoice()).toEqual({ ok: true, value: true });
  expect(await financeScenario.approveContractorInvoice()).toEqual({ ok: true, value: true });
  expect(await financeScenario.returnContractorInvoice()).toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await financeScenario.recordInvoicePaymentRejection(false)).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await financeScenario.recordInvoicePaymentRejection()).toEqual({ ok: true, value: true });
  expect(await financeScenario.recordInvoicePaymentRejection()).toEqual({ ok: false, error: { code: 'conflict' } });
});

When('the contractor checks the invoice payment status', async ({ financeScenario }) => {
  await financeScenario.readContractorInvoiceStatus();
});

Then('the contractor can see that payment has not completed, plus any next action communicated to them', async ({ financeScenario }) => {
  expect(financeScenario.ownContractorInvoice).toMatchObject({
    ok: true,
    value: {
      status: 'approved',
      amountMinor: financeScenario.invoiceCorrection.amountMinor,
      payment: {
        status: 'rejected',
        nextAction: financeScenario.invoicePaymentNextAction,
        recordedAt: expect.any(Date),
      },
    },
  });
  expect(financeScenario.otherContractorInvoice).toEqual({ ok: false, error: { code: 'not_found' } });
});

Given('an approved reimbursement has a rejected payment result', async ({ financeScenario }) => {
  await financeScenario.setUpClaimForWorkflowReview();
  expect(await financeScenario.recordReimbursementRejection()).toEqual({ ok: false, error: { code: 'conflict' } });
  await financeScenario.decideExpenseClaim('approved', 'The expense is eligible for reimbursement');
  expect(await financeScenario.recordReimbursementRejection()).toEqual({ ok: true, value: true });
  expect(await financeScenario.recordReimbursementRejection()).toEqual({ ok: false, error: { code: 'conflict' } });
});

When('finance reviews the payment exception', async ({ financeScenario }) => {
  expect(await financeScenario.readReimbursementException(false)).toEqual({ ok: false, error: { code: 'forbidden' } });
  financeScenario.reimbursementPaymentException = await financeScenario.readReimbursementException(true);
});

Then('the payment status plus reason are visible; the reimbursement is not shown as successfully paid', async ({ financeScenario }) => {
  expect(financeScenario.reimbursementPaymentException).toMatchObject({
    ok: true,
    value: {
      status: 'rejected',
      reason: financeScenario.reimbursementRejectionReason,
      recordedAt: expect.any(Date),
    },
  });
  await financeScenario.reviewExpenseDecision();
  expect(financeScenario.reviewedClaim).toMatchObject({ ok: true, value: { reviewStatus: 'approved' } });
});

Given("an invoice has passed the organization's required review", async ({ financeScenario }) => {
  await financeScenario.approveSupplierInvoice();
  const invoice = await financeScenario.readSupplierInvoiceAccounting();
  expect(invoice).toMatchObject({ ok: true, value: { ...financeScenario.supplierInvoice, status: 'approved' } });
  if (invoice.ok) expect(invoice.value.accounting).toBeUndefined();
});

When('an authorized finance user records its accounting treatment', async ({ financeScenario }) => {
  expect(await financeScenario.accountForSupplierInvoice(false)).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await financeScenario.accountForSupplierInvoice()).toEqual({ ok: true, value: true });
  expect(await financeScenario.accountForSupplierInvoice()).toEqual({ ok: false, error: { code: 'conflict' } });
});

Then('the invoice status alongside the resulting accounting record can be reviewed', async ({ financeScenario }) => {
  expect(await financeScenario.readSupplierInvoiceAccounting()).toMatchObject({
    ok: true,
    value: {
      ...financeScenario.supplierInvoice,
      status: 'approved',
      accounting: { accountCode: financeScenario.supplierInvoiceAccountCode, recordedAt: expect.any(Date) },
    },
  });
});

Given('payment activity alongside accounting records exists for a reporting period', async ({ financeScenario }) => {
  await financeScenario.recordReconciliationSources();
  expect(await financeScenario.readPaymentReconciliation()).toEqual({ ok: false, error: { code: 'not_found' } });
});

When('an authorized finance user reconciles the records', async ({ financeScenario }) => {
  expect(await financeScenario.reconcilePayments(false)).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await financeScenario.reconcilePayments()).toEqual({ ok: true, value: true });
  expect(await financeScenario.reconcilePayments()).toEqual({ ok: false, error: { code: 'conflict' } });
});

Then('unmatched items plus reconciliation results are visible for follow-up', async ({ financeScenario }) => {
  expect(await financeScenario.readPaymentReconciliation()).toEqual({
    ok: true,
    value: {
      ...financeScenario.reconciliationPeriod,
      reconciledAt: expect.any(Date),
      matched: [{ payment: financeScenario.matchedPayment, accounting: financeScenario.matchedAccounting }],
      unmatchedPayments: [financeScenario.unmatchedPayment, financeScenario.mismatchedPayment],
      unmatchedAccounting: [financeScenario.mismatchedAccounting, financeScenario.unmatchedAccounting],
    },
  });
});

Given('a posted accounting entry is found to be incorrect', async ({ financeScenario }) => {
  await financeScenario.recordPostedEntry();
  expect(await financeScenario.readPostedEntryHistory()).toEqual({
    ok: true,
    value: { original: { ...financeScenario.postedEntry, recordedAt: expect.any(Date) } },
  });
});

When('an authorized finance user records a correction under the applicable accounting policy', async ({ financeScenario }) => {
  expect(await financeScenario.correctPostedEntry(false)).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await financeScenario.correctPostedEntry(true, financeScenario.postedEntry.amountMinor)).toEqual({
    ok: false, error: { code: 'conflict' },
  });
  expect(await financeScenario.correctPostedEntry()).toEqual({ ok: true, value: true });
  expect(await financeScenario.correctPostedEntry(true, 11000)).toEqual({ ok: false, error: { code: 'conflict' } });
});

Then('the original entry, correction, reason, alongside approval history remain reviewable', async ({ financeScenario }) => {
  expect(await financeScenario.readPostedEntryHistory()).toEqual({
    ok: true,
    value: {
      original: { ...financeScenario.postedEntry, recordedAt: expect.any(Date) },
      correction: { ...financeScenario.accountingCorrection, recordedAt: expect.any(Date) },
    },
  });
});

Given('an authorized finance user selects a reporting period alongside a reporting currency', async ({ financeScenario }) => {
  await financeScenario.setUpFinancialReportSources();
});

When('the user prepares a financial report', async ({ financeScenario }) => {
  expect(await financeScenario.prepareFinancialReport(['finance.accounting.history.read'])).toEqual({
    ok: false, error: { code: 'forbidden' },
  });
  expect(await financeScenario.prepareFinancialReport(['finance.report.prepare'])).toEqual({
    ok: true,
    value: { ...financeScenario.financialReportSelection, currencyBasis: 'recorded_currency', sources: [] },
  });
  financeScenario.financialReport = await financeScenario.prepareFinancialReport([
    'finance.report.prepare', 'finance.accounting.history.read',
  ]);
});

Then('the report shows its period, currency basis, plus source records available to that user', async ({ financeScenario }) => {
  expect(financeScenario.financialReport).toEqual({
    ok: true,
    value: {
      ...financeScenario.financialReportSelection,
      currencyBasis: 'recorded_currency',
      sources: [
        {
          kind: 'original_posting',
          ledgerReference: financeScenario.postedEntry.ledgerReference,
          approvalReference: financeScenario.postedEntry.approvalReference,
          amountMinor: financeScenario.postedEntry.amountMinor,
          recordedAt: expect.any(Date),
        },
        {
          kind: 'posting_correction',
          ledgerReference: financeScenario.postedEntry.ledgerReference,
          approvalReference: financeScenario.accountingCorrection.approvalReference,
          amountMinor: financeScenario.accountingCorrection.correctedAmountMinor,
          recordedAt: expect.any(Date),
        },
      ],
    },
  });
});

Given('an organization acquires an asset for work use', async ({ financeScenario }) => {
  await financeScenario.setUpWorkAssetAcquisition();
});

When('an authorized user records its acquisition with the assigned custodian', async ({ financeScenario }) => {
  expect(await financeScenario.recordWorkAsset(false)).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await financeScenario.recordWorkAsset(true, ' ')).toEqual({ ok: false, error: { code: 'invalid_input' } });
  expect(await financeScenario.recordWorkAsset()).toEqual({ ok: true, value: expect.any(String) });
  expect(await financeScenario.recordWorkAsset(true, 'OTHER-CUSTODIAN')).toEqual({ ok: false, error: { code: 'conflict' } });
});

Then("the asset's accounting classification alongside its custody record can be reviewed", async ({ financeScenario }) => {
  expect(await financeScenario.readWorkAsset(false)).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await financeScenario.readWorkAsset()).toEqual({
    ok: true,
    value: { ...financeScenario.workAsset, id: expect.any(String), recordedAt: expect.any(Date) },
  });
});
