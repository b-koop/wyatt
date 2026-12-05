import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import { Given, When, Then } from '../../support/fixtures';

const draftTerms = {
  proposedRole: 'Inventory coordinator',
  workLocation: 'South office',
  proposedTerms: 'Proposed schedule of 35 hours per week, with responsibilities listed in the role description.',
};

Given('a people operations administrator needs an employee agreement for a stated work location', async ({ workforceScenario }) => {
  await workforceScenario.prepareOwnEmployeeProfile();
});

When('the administrator records worker details, role, location, then proposed terms', async ({ workforceScenario }) => {
  const { employeeProfileId } = workforceScenario;
  if (!employeeProfileId) throw new Error('Expected a recorded employee profile');
  const input = { employeeProfileId, ...draftTerms };
  expect(await workforceScenario.recordEmployeeAgreementDraft(input, false)).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await workforceScenario.recordEmployeeAgreementDraft({ ...input, employeeProfileId: randomUUID() })).toEqual({
    ok: false, error: { code: 'not_found' },
  });
  expect(await workforceScenario.recordEmployeeAgreementDraft({ ...input, workLocation: ' ' })).toEqual({
    ok: false, error: { code: 'invalid_input' },
  });
  expect(await workforceScenario.recordEmployeeAgreementDraft(input)).toEqual({ ok: true, value: expect.any(String) });
});

Then('the agreement is available for review before it is sent or signed', async ({ workforceScenario }) => {
  expect(await workforceScenario.readEmployeeAgreementDraft('progress_only')).toEqual({
    ok: false, error: { code: 'forbidden' },
  });
  expect(await workforceScenario.readEmployeeAgreementDraft('other_organization')).toEqual({
    ok: false, error: { code: 'not_found' },
  });
  expect(await workforceScenario.readEmployeeAgreementDraft()).toEqual({
    ok: true, value: {
      ...draftTerms, agreementId: workforceScenario.employeeAgreementId, employeeProfileId: workforceScenario.employeeProfileId,
      status: 'draft',
    },
  });
  expect(await workforceScenario.readEmployeeAgreementProgress()).toEqual({
    ok: true, value: {
      agreementId: workforceScenario.employeeAgreementId, employeeProfileId: workforceScenario.employeeProfileId,
      reviewStatus: 'preparing', responseStatus: 'unknown', revision: 1,
    },
  });
});
