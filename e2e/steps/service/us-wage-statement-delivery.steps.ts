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
