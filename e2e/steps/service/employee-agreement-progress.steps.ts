import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import { Given, When, Then } from '../../support/fixtures';

Given('an employee agreement is being prepared or reviewed', async ({ workforceScenario }) => {
  await workforceScenario.prepareOwnEmployeeProfile();
  const { employeeProfileId } = workforceScenario;
  if (!employeeProfileId) throw new Error('Expected a recorded employee');
  const input = { employeeProfileId, reviewStatus: 'in_review' } as const;
  expect(await workforceScenario.recordEmployeeAgreementProgress(input, false)).toEqual({
    ok: false, error: { code: 'forbidden' },
  });
  expect(await workforceScenario.recordEmployeeAgreementProgress({ ...input, employeeProfileId: randomUUID() })).toEqual({
    ok: false, error: { code: 'not_found' },
  });
  const progress = await workforceScenario.recordEmployeeAgreementProgress(input);
  if (!progress.ok) throw new Error('Expected an agreement progress record');
  workforceScenario.employeeAgreementId = progress.value.agreementId;
});

When('a people operations administrator checks its recorded progress', async ({ workforceScenario }) => {
  expect(await workforceScenario.readEmployeeAgreementProgress('unauthorized')).toEqual({
    ok: false, error: { code: 'forbidden' },
  });
  expect(await workforceScenario.readEmployeeAgreementProgress('other_organization')).toEqual({
    ok: false, error: { code: 'not_found' },
  });
});

Then('the administrator can distinguish known review or response status from unknown steps', async ({ workforceScenario }) => {
  const { employeeAgreementId: agreementId, employeeProfileId } = workforceScenario;
  if (!agreementId) throw new Error('Expected an agreement progress record');
  const recorded = { agreementId, employeeProfileId, reviewStatus: 'in_review', responseStatus: 'unknown', revision: 1 };
  expect(await workforceScenario.readEmployeeAgreementProgress()).toEqual({ ok: true, value: recorded });

  const update = { agreementId, expectedRevision: 1, responseStatus: 'awaiting_response' } as const;
  expect(await workforceScenario.recordEmployeeAgreementProgress(update)).toMatchObject({ ok: true });
  expect(await workforceScenario.recordEmployeeAgreementProgress({ ...update, responseStatus: 'response_received' })).toEqual({
    ok: false, error: { code: 'conflict' },
  });
  expect(await workforceScenario.readEmployeeAgreementProgress()).toEqual({
    ok: true, value: { ...recorded, responseStatus: 'awaiting_response', revision: 2 },
  });
});
