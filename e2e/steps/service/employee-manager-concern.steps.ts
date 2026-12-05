import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import { Given, When, Then } from '../../support/fixtures';

const concernText = 'I would like to discuss a concern about the way my manager handles scheduling requests.';

Given('an employee has a concern about their manager', async ({ workforceScenario }) => {
  await workforceScenario.prepareOwnEmployeeProfile();
  expect(await workforceScenario.designateEmployeeConcernContact()).toEqual({ ok: true, value: true });
  expect(await workforceScenario.designateEmployeeConcernContact(workforceScenario.employeeProfileDetails.managerId)).toEqual({
    ok: true, value: true,
  });
});

When('the employee sends the concern to a designated people-operations contact', async ({ workforceScenario }) => {
  expect(await workforceScenario.submitEmployeeManagerConcern(concernText, workforceScenario.employeeProfileDetails.managerId)).toEqual({
    ok: false, error: { code: 'conflict' },
  });
  expect(await workforceScenario.submitEmployeeManagerConcern(concernText, randomUUID())).toEqual({
    ok: false, error: { code: 'not_found' },
  });
  expect(await workforceScenario.submitEmployeeManagerConcern(concernText)).toEqual({ ok: true, value: expect.any(String) });
});

Then('the concern is received without requiring the manager to accept it', async ({ workforceScenario }) => {
  expect(await workforceScenario.readEmployeeManagerConcernForTriage('manager')).toEqual({
    ok: false, error: { code: 'not_found' },
  });
  expect(await workforceScenario.readEmployeeManagerConcernForTriage('contact', false)).toEqual({
    ok: false, error: { code: 'forbidden' },
  });
  expect(await workforceScenario.readEmployeeManagerConcernForTriage('other_organization')).toEqual({
    ok: false, error: { code: 'not_found' },
  });
  expect(await workforceScenario.readEmployeeManagerConcernForTriage()).toEqual({
    ok: true, value: {
      concernId: expect.any(String), concernText, evidence: [], receivedAt: expect.any(Date),
      contactName: workforceScenario.employeeConcernContact.name,
      contactPrincipalId: workforceScenario.employeeConcernContact.principalId, intakeStatus: 'received',
    },
  });
});

Then('the employee can see that the concern was received', async ({ workforceScenario }) => {
  expect(await workforceScenario.readOwnEmployeeManagerConcern('manager')).toEqual({
    ok: false, error: { code: 'not_found' },
  });
  expect(await workforceScenario.readOwnEmployeeManagerConcern()).toEqual({
    ok: true, value: {
      concernId: expect.any(String), receivedAt: expect.any(Date),
      contactName: workforceScenario.employeeConcernContact.name,
      contactPrincipalId: workforceScenario.employeeConcernContact.principalId, intakeStatus: 'received',
    },
  });
});
