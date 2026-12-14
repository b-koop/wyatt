import { expect } from '@playwright/test';
import type { FinanceScenario } from '../../support/finance-scenario';
import { Given, When, Then } from '../../support/fixtures';

const payments = { taxYear: 2025, paidAmountMinor: 60_000, backupWithholdingMinor: 0, paymentScope: 'direct_us_individual_business_services' as const };
const relationshipReview = {
  determination: 'independent_contractor' as const,
  behavioralControlReference: 'Review of who directs the work methods',
  financialControlReference: 'Review of who supplies equipment and sets fees',
  relationshipReference: 'Review of work duration and actual ongoing arrangements',
};

Given('a payer made payments to a worker in the United States during tax year {int}', async ({ financeScenario }, taxYear: number) => {
  expect(taxYear).toBe(payments.taxYear);
  await financeScenario.setUpContractorReportingReview();
});

When('the payer determines federal information reporting', async ({ financeScenario }) => {
  const submitted = { ...payments, contractLabel: 'contractor', accountType: 'contractor', relationshipReview: null };
  expect(await financeScenario.reviewUsContractorReporting(submitted, false)).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await financeScenario.reviewUsContractorReporting(submitted)).toMatchObject({
    ok: true, value: { outcome: 'relationship_review_required' },
  });
});

Then('the payer considers the actual working relationship plus current tax-year instructions; neither a contract label nor an account type alone determines worker status or form', async ({ financeScenario }) => {
  const reviewed = { ...payments, relationshipReview };
  expect(await financeScenario.reviewUsContractorReporting(reviewed)).toEqual({
    ok: true, value: {
      taxYear: 2025, outcome: 'form_1099_nec', instructionsUrl: 'https://www.irs.gov/pub/irs-prior/i1099mec--2025.pdf',
      classificationGuidanceUrl: 'https://www.irs.gov/businesses/small-businesses-self-employed/independent-contractor-self-employed-or-employee',
    },
  });
  expect(await financeScenario.reviewUsContractorReporting({ ...reviewed, paidAmountMinor: 59_999 })).toMatchObject({
    ok: true, value: { outcome: 'below_1099_nec_threshold' },
  });
  expect(await financeScenario.reviewUsContractorReporting({ ...reviewed, paidAmountMinor: 59_999, backupWithholdingMinor: 1 })).toMatchObject({
    ok: true, value: { outcome: 'form_1099_nec' },
  });
  expect(await financeScenario.reviewUsContractorReporting({
    ...reviewed, relationshipReview: { ...relationshipReview, determination: 'employee' },
  })).toMatchObject({ ok: true, value: { outcome: 'wage_reporting_review' } });
  expect(await financeScenario.reviewUsContractorReporting({ ...reviewed, paymentScope: 'other_or_unknown' })).toMatchObject({
    ok: true, value: { outcome: 'payment_review_required' },
  });
  expect(await financeScenario.reviewUsContractorReporting({ ...reviewed, taxYear: 2026 })).toEqual({
    ok: false, error: { code: 'invalid_input' },
  });
});
