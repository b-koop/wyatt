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

const retentionPolicy = 'Organization records schedule HR-8';

Given('an agreement has reached its applicable retention review date', async ({ workforceScenario }) => {
  await workforceScenario.prepareAgreementRenewalTerms('2027-12-31');
  const agreementTermId = workforceScenario.renewalTerms?.employeeTermId;
  if (!agreementTermId) throw new Error('Expected an employee agreement term');
  const document = await workforceScenario.recordAgreementDocument({ agreementTermId, content });
  if (!document.ok) throw new Error('Expected a recorded agreement document');
  workforceScenario.agreementDocumentId = document.value;

  const input = {
    documentId: document.value, reviewOn: workforceScenario.agreementRetentionReviewDate,
    policyReference: retentionPolicy, preservation: 'required',
  } as const;
  expect(await workforceScenario.scheduleAgreementRetention(input, false)).toEqual({ ok: false, error: { code: 'forbidden' } });
  const future = new Date(input.reviewOn);
  future.setUTCDate(future.getUTCDate() + 1);
  const futureReviewOn = future.toISOString().slice(0, 10);
  expect(await workforceScenario.scheduleAgreementRetention({ ...input, reviewOn: futureReviewOn })).toEqual({ ok: true, value: true });
  expect(await workforceScenario.reviewAgreementRetention()).toMatchObject({
    ok: true, value: { reviewOn: futureReviewOn, status: 'not_due' },
  });
  expect(await workforceScenario.scheduleAgreementRetention(input)).toEqual({ ok: true, value: true });
});

When('a records administrator reviews its disposition', async ({ workforceScenario }) => {
  expect(await workforceScenario.reviewAgreementRetention('unauthorized')).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await workforceScenario.reviewAgreementRetention('other_organization')).toEqual({ ok: false, error: { code: 'not_found' } });
});

Then('the record is identified for a retention decision; deletion or legal holds depend on applicable law, while policy determines required preservation.', async ({ workforceScenario }) => {
  expect(await workforceScenario.reviewAgreementRetention()).toEqual({
    ok: true, value: {
      documentId: workforceScenario.agreementDocumentId, reviewOn: workforceScenario.agreementRetentionReviewDate,
      policyReference: retentionPolicy, preservation: 'required', status: 'disposition_review_required',
      legalHold: 'requires_assessment', deletion: 'requires_authorization',
    },
  });
  expect(await workforceScenario.readAgreementDocument()).toMatchObject({ ok: true, value: { content } });
});
