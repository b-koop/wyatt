import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { AlternateConcernContact } from '@wyatt/workforce';
import { Given, When, Then } from '../../support/fixtures';

const options = new WeakMap<object, AlternateConcernContact>();

Given('an employee cannot use the standard reporting format', async ({ workforceScenario }) => {
  await workforceScenario.prepareOwnEmployeeProfile();
  const { workforce, employee } = workforceScenario.employeeRelationsActors();
  expect(await workforce.getAlternateConcernContact(employee, {})).toEqual({
    ok: false, error: { code: 'not_found' },
  });
  expect(await workforceScenario.designateEmployeeConcernContact()).toEqual({ ok: true, value: true });
});

When('the employee asks for another accessible reporting option', async ({ workforceScenario }) => {
  const { workforce, employee } = workforceScenario.employeeRelationsActors();
  const option = await workforce.getAlternateConcernContact(employee, {});
  if (!option.ok) throw new Error('Expected a reporting option');
  options.set(workforceScenario, option.value);
});

Then('the employee is shown an available alternative contact method', async ({ workforceScenario }) => {
  expect(options.get(workforceScenario)).toEqual({
    method: 'plain_text_message',
    contactPrincipalId: workforceScenario.employeeConcernContact.principalId,
    contactName: workforceScenario.employeeConcernContact.name,
  });
});

Then('the concern can be submitted without requiring the inaccessible format', async ({ workforceScenario }) => {
  const option = options.get(workforceScenario);
  if (!option) throw new Error('Expected a reporting option');
  const { workforce, employee, assessor } = workforceScenario.employeeRelationsActors();
  const message = 'I want to report an incident that took place during my shift.';
  const result = await workforce.submitAccessibleConcern(employee, { contactPrincipalId: option.contactPrincipalId, message });
  if (!result.ok) throw new Error('Expected the plain-text report to be accepted');
  const contact = {
    ...assessor, principal: { ...assessor.principal, permissions: ['workforce.accessible_concern.triage'] },
  };
  expect(await workforce.listAccessibleConcernsForTriage(contact, {})).toEqual({
    ok: true, value: [{ reportId: result.value, message, receivedAt: expect.any(Date) }],
  });
  expect(await workforce.listAccessibleConcernsForTriage(assessor, {})).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await workforce.listAccessibleConcernsForTriage({
    ...contact, organizationId: randomUUID() as typeof contact.organizationId,
  }, {})).toEqual({ ok: true, value: [] });
});
