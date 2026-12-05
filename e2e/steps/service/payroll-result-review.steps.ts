import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { FinanceScenario } from '../../support/finance-scenario';
import { Given, When, Then } from '../../support/fixtures';

type Accounts = Awaited<ReturnType<FinanceScenario['preparePayrollResultAccounts']>>;
const reviews = new WeakMap<FinanceScenario, Accounts & { payrollId: string }>();
const resultReference = 'Calculated payroll results, January 1–15, revision 2';
const conflict = { ok: false, error: { code: 'conflict' } };
const forbidden = { ok: false, error: { code: 'forbidden' } };
const notFound = { ok: false, error: { code: 'not_found' } };

function reviewFor(scenario: FinanceScenario) {
  const review = reviews.get(scenario);
  if (!review) throw new Error('Expected a recorded payroll result review');
  return review;
}

Given('calculated payroll results have completed review', async ({ financeScenario }) => {
  const accounts = await financeScenario.preparePayrollResultAccounts();
  const { finance, reviewer, approver } = accounts;
  const payrollId = randomUUID();
  expect(await finance.decidePayrollResult(approver, { payrollId, decision: 'approved' })).toEqual(conflict);
  expect(await finance.recordPayrollResultReview(approver, { payrollId, resultReference })).toEqual(forbidden);
  expect(await finance.recordPayrollResultReview(reviewer, { payrollId, resultReference })).toEqual({ ok: true, value: true });
  expect(await finance.recordPayrollResultReview(reviewer, { payrollId, resultReference: 'Different revision' })).toEqual(conflict);
  expect(await finance.getPayrollResultReview(approver, { payrollId })).toEqual({
    ok: true, value: { payrollId, resultReference, reviewedBy: reviewer.principal.id, reviewedAt: reviewer.now, decision: null },
  });
  reviews.set(financeScenario, { ...accounts, payrollId });
});

When('an authorized approver records a decision', async ({ financeScenario }) => {
  const { finance, reviewer, approver, payrollId } = reviewFor(financeScenario);
  const input = { payrollId, decision: 'approved' as const };
  const selfApprover = {
    ...reviewer, principal: { ...reviewer.principal, permissions: ['finance.payroll.results.decide'] },
  };
  expect(await finance.decidePayrollResult(reviewer, input)).toEqual(forbidden);
  expect(await finance.decidePayrollResult(selfApprover, input)).toEqual(conflict);
  expect(await finance.decidePayrollResult({
    ...approver, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, input)).toEqual(conflict);
  expect(await finance.decidePayrollResult(approver, input)).toEqual({ ok: true, value: true });
  const later = { ...approver, now: new Date(approver.now.getTime() + 60000) };
  expect(await finance.decidePayrollResult(later, input)).toEqual({ ok: true, value: true });
  expect(await finance.decidePayrollResult(later, { ...input, decision: 'declined' })).toEqual(conflict);
});

Then('the decision is distinguishable from payment execution', async ({ financeScenario }) => {
  const { finance, reviewer, approver, payrollId } = reviewFor(financeScenario);
  expect(await finance.getPayrollResultReview(approver, { payrollId })).toEqual({
    ok: true, value: {
      payrollId, resultReference, reviewedBy: reviewer.principal.id, reviewedAt: reviewer.now,
      decision: { outcome: 'approved', decidedBy: approver.principal.id, decidedAt: approver.now },
    },
  });
  expect(await finance.getPayrollResultReview(reviewer, { payrollId })).toEqual(forbidden);
  expect(await finance.getPayrollResultReview({
    ...approver, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, { payrollId })).toEqual(notFound);
});
