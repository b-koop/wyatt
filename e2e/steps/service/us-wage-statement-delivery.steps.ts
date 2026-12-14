import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { WorkforceScenario } from '../../support/workforce-scenario';
import { Given, When, Then } from '../../support/fixtures';

type Accounts = Awaited<ReturnType<WorkforceScenario['prepareEmployeePayStatementAccounts']>>;
const deliveries = new WeakMap<WorkforceScenario, Accounts & { documentReference: string }>();
const disclosureReference = '2025 W-2 electronic access and consent disclosure, PDF edition';
const accessThrough = '2026-10-15';
const expectedConsent = { disclosureReference, consent: true, formatAccessConfirmed: true };
const furnishedAt = new Date('2026-01-28T16:00:00Z');
const conflict = { ok: false, error: { code: 'conflict' } };
const notFound = { ok: false, error: { code: 'not_found' } };

function deliveryFor(scenario: WorkforceScenario) {
  const fixture = deliveries.get(scenario);
  if (!fixture) throw new Error('Expected a prepared 2025 wage statement');
  return fixture;
}

Given('a person is an employee for U.S. federal tax reporting for tax year {int}', async ({ workforceScenario }, taxYear: number) => {
  expect(taxYear).toBe(2025);
  const { finance, administrator, employee } = await workforceScenario.prepareEmployeePayStatementAccounts();
  const publisher = {
    ...administrator, now: new Date('2026-01-20T16:00:00Z'),
    principal: { ...administrator.principal, permissions: ['finance.payroll.wage_statement.furnish'] },
  };
  const recipient = { ...employee, now: new Date('2026-01-22T16:00:00Z') };
  expect(await finance.prepareUsWageStatementDelivery(publisher, {
    employeePrincipalId: employee.principal.id, disclosureReference, accessThrough,
  })).toEqual({ ok: true, value: true });
  expect(await finance.getOwnUsWageStatementDelivery(recipient, {})).toMatchObject({
    ok: true, value: { disclosureReference, accessThrough, consent: 'not_given', documentReference: null },
  });
  deliveries.set(workforceScenario, { finance, administrator: publisher, employee: recipient, documentReference: randomUUID() });
});

When('the employer furnishes the applicable wage statement', async ({ workforceScenario }) => {
  const { finance, administrator, employee, documentReference } = deliveryFor(workforceScenario);
  const publisher = { ...administrator, now: furnishedAt };
  const input = { employeePrincipalId: employee.principal.id, documentReference, noticeReference: 'Employee availability notice 2025-77' };
  expect(await finance.furnishUsWageStatement(publisher, input)).toEqual(conflict);
  expect(await finance.setOwnUsWageStatementConsent(employee, { ...expectedConsent, formatAccessConfirmed: false }))
    .toEqual({ ok: false, error: { code: 'invalid_input' } });
  expect(await finance.setOwnUsWageStatementConsent(employee, { ...expectedConsent, disclosureReference: 'Different disclosure' }))
    .toEqual(conflict);
  expect(await finance.setOwnUsWageStatementConsent(employee, expectedConsent)).toEqual({ ok: true, value: true });
  const withdrawal = { ...employee, now: new Date('2026-01-23T16:00:00Z') };
  expect(await finance.setOwnUsWageStatementConsent(withdrawal, { disclosureReference, consent: false })).toEqual({ ok: true, value: true });
  expect(await finance.furnishUsWageStatement(publisher, input)).toEqual(conflict);
  expect(await finance.setOwnUsWageStatementConsent({
    ...employee, now: new Date('2026-01-24T16:00:00Z'),
  }, expectedConsent)).toEqual({ ok: true, value: true });
  expect(await finance.furnishUsWageStatement(publisher, input)).toEqual({ ok: true, value: true });
  expect(await finance.furnishUsWageStatement(publisher, input)).toEqual({ ok: true, value: true });
});

Then('the person receives Form W-{int} under the applicable IRS instructions', async ({ workforceScenario }, formNumber: number) => {
  const { finance, employee, documentReference } = deliveryFor(workforceScenario);
  expect(formNumber).toBe(2);
  expect(await finance.getOwnUsWageStatementDelivery({ ...employee, now: furnishedAt }, {})).toEqual({
    ok: true, value: { taxYear: 2025, form: 'W-2', disclosureReference, accessThrough, consent: 'granted', documentReference, furnishedAt },
  });
});

Then('electronic furnishing follows applicable consent rules, plus access rules', async ({ workforceScenario }) => {
  const { finance, employee, administrator, documentReference } = deliveryFor(workforceScenario);
  expect(await finance.getOwnUsWageStatementDelivery({ ...administrator, now: furnishedAt }, {})).toEqual(notFound);
  expect(await finance.getOwnUsWageStatementDelivery({
    ...employee, now: furnishedAt, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, {})).toEqual(notFound);
  expect(await finance.getOwnUsWageStatementDelivery({ ...employee, now: new Date('2026-10-15T23:59:00Z') }, {}))
    .toMatchObject({ ok: true, value: { documentReference } });
  expect(await finance.getOwnUsWageStatementDelivery({ ...employee, now: new Date('2026-10-16T00:00:00Z') }, {}))
    .toMatchObject({ ok: true, value: { documentReference: null } });
});

const wageIssues = new WeakMap<WorkforceScenario, { issueId: string; correctionId: string }>();
const issue = 'The wages in box 1 are lower than the amount shown in the employer payroll records.';
const forbidden = { ok: false, error: { code: 'forbidden' } };

function issueFor(scenario: WorkforceScenario) {
  const identifiers = wageIssues.get(scenario);
  if (!identifiers) throw new Error('Expected a wage statement issue');
  return identifiers;
}

Given('an employee finds a possible error on a filed U.S. Form W-{int}', async ({ workforceScenario }, formNumber: number) => {
  expect(formNumber).toBe(2);
  const fixture = await workforceScenario.prepareEmployeePayStatementAccounts();
  const { finance, administrator, employee } = fixture;
  const filer = {
    ...administrator, now: new Date('2026-02-01T16:00:00Z'),
    principal: { ...administrator.principal, permissions: [
      'finance.payroll.wage_statement.furnish', 'finance.payroll.wage_correction.file', 'finance.payroll.wage_correction.read',
    ] },
  };
  const recipient = { ...employee, now: filer.now };
  const employeePrincipalId = employee.principal.id;
  const documentReference = randomUUID();
  const issueId = randomUUID();
  expect(await finance.reportOwnUsWageStatementIssue(recipient, { issueId, issue })).toEqual(conflict);
  expect(await finance.prepareUsWageStatementDelivery(filer, { employeePrincipalId, disclosureReference, accessThrough }))
    .toEqual({ ok: true, value: true });
  expect(await finance.setOwnUsWageStatementConsent(recipient, expectedConsent)).toEqual({ ok: true, value: true });
  expect(await finance.furnishUsWageStatement(filer, { employeePrincipalId, documentReference, noticeReference: 'Availability notice 81' }))
    .toEqual({ ok: true, value: true });
  deliveries.set(workforceScenario, { finance, administrator: filer, employee: recipient, documentReference });
  wageIssues.set(workforceScenario, { issueId, correctionId: randomUUID() });
});

When('the employee contacts the employer or payer', async ({ workforceScenario }) => {
  const { finance, employee } = deliveryFor(workforceScenario);
  const { issueId } = issueFor(workforceScenario);
  expect(await finance.reportOwnUsWageStatementIssue(employee, { issueId, issue })).toEqual({ ok: true, value: true });
  expect(await finance.reportOwnUsWageStatementIssue(employee, { issueId, issue })).toEqual({ ok: true, value: true });
  expect(await finance.getOwnUsWageStatementIssue(employee, { issueId })).toMatchObject({
    ok: true, value: { issueId, issue, decision: 'pending_review', correctionId: null },
  });
});

Then('the responsible filer reviews whether correction is required', async ({ workforceScenario }) => {
  const { finance, administrator, employee, documentReference } = deliveryFor(workforceScenario);
  const { issueId, correctionId } = issueFor(workforceScenario);
  const decision = { issueId, decision: 'correction_required' as const, correctionId };
  expect(await finance.listPendingUsWageStatementIssues(employee, {})).toEqual(forbidden);
  expect(await finance.listPendingUsWageStatementIssues(administrator, {})).toEqual({
    ok: true, value: [{ issueId, issue, employeePrincipalId: employee.principal.id, decision: 'pending_review', correctionId: null }],
  });
  const otherOrganization = { ...administrator, organizationId: randomUUID() as ExecutionContext['organizationId'] };
  expect(await finance.listPendingUsWageStatementIssues(otherOrganization, {})).toEqual({ ok: true, value: [] });
  expect(await finance.reviewUsWageStatementIssue(administrator, decision)).toEqual(conflict);
  expect(await finance.confirmUsWageStatementCorrection(administrator, {
    correctionId, taxYear: 2025, filedStatementReference: documentReference, previouslyReportedMinor: 4000000, correctedMinor: 4050000,
  })).toEqual({ ok: true, value: true });
  expect(await finance.reviewUsWageStatementIssue(administrator, decision)).toEqual({ ok: true, value: true });
  expect(await finance.reviewUsWageStatementIssue(administrator, { issueId, decision: 'no_correction' })).toEqual(conflict);
});

Then('any correction follows applicable IRS instructions', async ({ workforceScenario }) => {
  const { finance, administrator, employee, documentReference } = deliveryFor(workforceScenario);
  const { issueId, correctionId } = issueFor(workforceScenario);
  expect(await finance.getOwnUsWageStatementIssue(employee, { issueId })).toMatchObject({
    ok: true, value: { decision: 'correction_required', correctionId },
  });
  expect(await finance.getUsWageStatementCorrection(administrator, { correctionId })).toMatchObject({
    ok: true, value: {
      filedStatementReference: documentReference, taxYear: 2025, form: 'W-2c',
      instructionsUrl: 'https://www.irs.gov/pub/irs-prior/iw2w3--2025.pdf', approval: null, filing: null,
    },
  });
});
