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
