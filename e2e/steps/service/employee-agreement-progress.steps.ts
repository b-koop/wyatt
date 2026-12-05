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

const correctedTerms = [
  { term: 'Work location', draftValue: 'North office', proposedValue: 'South office' },
  { term: 'Weekly hours', draftValue: '35', proposedValue: '37.5' },
];

Given('a proposed employee agreement contains information that may need correction', async ({ workforceScenario }) => {
  await workforceScenario.prepareOwnEmployeeProfile();
  const { employeeProfileId } = workforceScenario;
  if (!employeeProfileId) throw new Error('Expected a recorded employee');
  const agreement = await workforceScenario.recordEmployeeAgreementProgress({ employeeProfileId, reviewStatus: 'preparing' });
  if (!agreement.ok) throw new Error('Expected a draft agreement progress record');
  const { agreementId } = agreement.value;
  workforceScenario.employeeAgreementId = agreementId;

  const input = { agreementId, affectedTerms: correctedTerms };
  expect(await workforceScenario.proposeEmployeeAgreementCorrection(input, false)).toEqual({
    ok: false, error: { code: 'forbidden' },
  });
  expect(await workforceScenario.proposeEmployeeAgreementCorrection({ ...input, agreementId: randomUUID() })).toEqual({
    ok: false, error: { code: 'not_found' },
  });
  expect(await workforceScenario.proposeEmployeeAgreementCorrection({ ...input, affectedTerms: [...correctedTerms, correctedTerms[0]] })).toEqual({
    ok: false, error: { code: 'invalid_input' },
  });
  const correction = await workforceScenario.proposeEmployeeAgreementCorrection(input);
  if (!correction.ok) throw new Error('Expected a recorded correction proposal');
  workforceScenario.employeeAgreementCorrectionId = correction.value;
});

When('a people operations administrator reviews the proposed change', async ({ workforceScenario }) => {
  expect(await workforceScenario.readEmployeeAgreementCorrection('unauthorized')).toEqual({
    ok: false, error: { code: 'forbidden' },
  });
  expect(await workforceScenario.readEmployeeAgreementCorrection('other_organization')).toEqual({
    ok: false, error: { code: 'not_found' },
  });
});

Then('the administrator can identify the affected terms for review; approval or signature requirements remain unknown, as does effective timing.', async ({ workforceScenario }) => {
  expect(await workforceScenario.readEmployeeAgreementCorrection()).toEqual({
    ok: true, value: {
      agreementId: workforceScenario.employeeAgreementId,
      correctionId: workforceScenario.employeeAgreementCorrectionId,
      affectedTerms: correctedTerms,
      approvalRequirement: 'unknown',
      signatureRequirement: 'unknown',
      effectiveTiming: 'unknown',
    },
  });
  expect(await workforceScenario.readEmployeeAgreementProgress()).toMatchObject({
    ok: true, value: { reviewStatus: 'preparing', responseStatus: 'unknown', revision: 1 },
  });
});
