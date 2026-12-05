import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import { Given, When, Then } from '../../support/fixtures';

const content = 'The agreement specifies 35 hours per week and confidential compensation terms.\n';

Given("an administrator is not authorized to access a worker's agreement", async ({ workforceScenario }) => {
  await workforceScenario.prepareAgreementRenewalTerms('2027-12-31');
  const agreementTermId = workforceScenario.renewalTerms?.employeeTermId;
  if (!agreementTermId) throw new Error('Expected an employee agreement term');

  const input = { agreementTermId, content };
  expect(await workforceScenario.recordAgreementDocument(input, false)).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await workforceScenario.recordAgreementDocument({ ...input, agreementTermId: randomUUID() })).toEqual({
    ok: false, error: { code: 'not_found' },
  });
  const document = await workforceScenario.recordAgreementDocument(input);
  if (!document.ok) throw new Error('Expected a recorded agreement document');
  workforceScenario.agreementDocumentId = document.value;
});

When('the administrator requests the agreement', async ({ workforceScenario }) => {
  expect(await workforceScenario.readEmployeeAgreementProgress()).toMatchObject({ ok: true });
  expect(await workforceScenario.readAgreementDocument('progress_only')).toEqual({ ok: false, error: { code: 'forbidden' } });
});

Then('the agreement content is not disclosed to that administrator; the authorization rule alongside the exception process remains to be established.', async ({ workforceScenario }) => {
  expect(await workforceScenario.readAgreementDocument('other_organization')).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await workforceScenario.readAgreementDocument()).toEqual({
    ok: true, value: {
      documentId: workforceScenario.agreementDocumentId,
      agreementTermId: workforceScenario.renewalTerms?.employeeTermId,
      content,
    },
  });
});
