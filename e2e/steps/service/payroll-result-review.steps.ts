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

const paymentStatuses = new WeakMap<FinanceScenario, Awaited<ReturnType<Accounts['finance']['getPayrollPaymentStatus']>>>();

Given('approved payroll is awaiting payment confirmation', async ({ financeScenario }) => {
  const accounts = await financeScenario.preparePayrollResultAccounts();
  const { finance, reviewer, approver } = accounts;
  const payrollId = randomUUID();
  const observer = { ...reviewer, principal: { ...reviewer.principal, permissions: ['finance.payroll.payment.observe'] } };
  expect(await finance.recordPayrollResultReview(reviewer, { payrollId, resultReference })).toEqual({ ok: true, value: true });
  expect(await finance.recordPayrollPaymentObservation(observer, {
    payrollId, outcome: 'completed', sourceReference: 'Unapproved payroll observation',
  })).toEqual(conflict);
  expect(await finance.decidePayrollResult(approver, { payrollId, decision: 'approved' })).toEqual({ ok: true, value: true });
  reviews.set(financeScenario, { ...accounts, payrollId });
});

When('an administrator checks its payment status', async ({ financeScenario }) => {
  const { finance, reviewer, approver, payrollId } = reviewFor(financeScenario);
  const reader = { ...approver, principal: { ...approver.principal, permissions: ['finance.payroll.payment.read'] } };
  expect(await finance.getPayrollPaymentStatus(reviewer, { payrollId })).toEqual(forbidden);
  expect(await finance.getPayrollPaymentStatus({
    ...reader, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, { payrollId })).toEqual(notFound);
  paymentStatuses.set(financeScenario, await finance.getPayrollPaymentStatus(reader, { payrollId }));
});

Then('the status distinguishes pending, completed, unresolved payment outcomes', async ({ financeScenario }) => {
  const { finance, reviewer, approver, payrollId } = reviewFor(financeScenario);
  expect(paymentStatuses.get(financeScenario)).toEqual({ ok: true, value: { payrollId, status: 'pending' } });
  const observer = { ...reviewer, principal: { ...reviewer.principal, permissions: ['finance.payroll.payment.observe'] } };
  const unresolved = { payrollId, outcome: 'unresolved' as const, sourceReference: 'Provider notice 71' };
  expect(await finance.recordPayrollPaymentObservation(approver, unresolved)).toEqual(forbidden);
  expect(await finance.recordPayrollPaymentObservation(observer, unresolved)).toEqual({ ok: true, value: true });
  const reader = { ...approver, principal: { ...approver.principal, permissions: ['finance.payroll.payment.read'] } };
  expect(await finance.getPayrollPaymentStatus(reader, { payrollId })).toEqual({
    ok: true, value: { payrollId, status: 'unresolved', sourceReference: unresolved.sourceReference, observedAt: observer.now },
  });

  const later = new Date(observer.now.getTime() + 60000);
  const completed = { payrollId, outcome: 'completed' as const, sourceReference: 'Provider confirmation 72' };
  expect(await finance.recordPayrollPaymentObservation({ ...observer, now: later }, completed)).toEqual({ ok: true, value: true });
  expect(await finance.recordPayrollPaymentObservation({ ...observer, now: later }, completed)).toEqual({ ok: true, value: true });
  expect(await finance.recordPayrollPaymentObservation({ ...observer, now: later }, { ...completed, sourceReference: 'Different confirmation' }))
    .toEqual(conflict);
  expect(await finance.getPayrollPaymentStatus({ ...reader, now: later }, { payrollId })).toEqual({
    ok: true, value: { payrollId, status: 'completed', sourceReference: completed.sourceReference, observedAt: later },
  });
});

Then('no transfer or recovery behavior is assumed', async ({ financeScenario }) => {
  const { finance, approver, reviewer, payrollId } = reviewFor(financeScenario);
  expect(paymentStatuses.get(financeScenario)).toEqual({ ok: true, value: { payrollId, status: 'pending' } });
  expect(await finance.getPayrollResultReview(approver, { payrollId })).toEqual({
    ok: true, value: {
      payrollId, resultReference, reviewedBy: reviewer.principal.id, reviewedAt: reviewer.now,
      decision: { outcome: 'approved', decidedBy: approver.principal.id, decidedAt: approver.now },
    },
  });
});
