import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { WorkforceScenario } from '../../support/workforce-scenario';
import { Given, When, Then } from '../../support/fixtures';

const documentReference = 'corrected-insurance-certificate';
const reason = 'Provide coverage for the complete engagement period.';
const notFound = { ok: false, error: { code: 'not_found' } };
type Fixture = Awaited<ReturnType<WorkforceScenario['prepareContractorDetailAccounts']>>;
const requests = new WeakMap<WorkforceScenario, Fixture & { requestId: string; reviewer: ExecutionContext; correctedAt: Date }>();

function requestFor(scenario: WorkforceScenario) {
  const request = requests.get(scenario);
  if (!request) throw new Error('Expected a returned evidence request');
  return request;
}

Given('the reviewer has returned submitted engagement evidence with a correction request', async ({ workforceScenario }) => {
  const fixture = await workforceScenario.prepareContractorDetailAccounts();
  const { workforce, administrator, contractor, contractorProfileId } = fixture;
  const reviewer = { ...administrator, principal: { ...administrator.principal, permissions: ['workforce.contractor_evidence.manage'] } };
  const result = await workforce.requestContractorEvidence(reviewer, { contractorProfileId, field: 'Insurance certificate' });
  if (!result.ok) throw new Error('Expected an evidence request');
  const requestId = result.value;
  expect(await workforce.submitOwnContractorEvidence(contractor, { requestId, value: 'initial-insurance-certificate' }))
    .toEqual({ ok: true, value: true });
  expect(await workforce.submitOwnContractorEvidenceCorrection(contractor, { requestId, value: documentReference })).toEqual(notFound);
  expect(await workforce.reviewContractorEvidence(reviewer, { requestId, outcome: 'needs_correction', reason }))
    .toEqual({ ok: true, value: true });
  expect(await workforce.getOwnContractorEvidenceCorrectionStatus(contractor, { requestId })).toEqual({
    ok: true, value: { requestId, status: 'needs_correction', reason },
  });
  requests.set(workforceScenario, { ...fixture, requestId, reviewer, correctedAt: new Date(contractor.now.getTime() + 1000) });
});

When('the contractor provides corrected evidence', async ({ workforceScenario }) => {
  const { workforce, reviewer, contractor, requestId, correctedAt } = requestFor(workforceScenario);
  const input = { requestId, value: documentReference };
  const worker = { ...contractor, now: correctedAt };
  expect(await workforce.submitOwnContractorEvidenceCorrection({ ...reviewer, now: correctedAt }, input)).toEqual(notFound);
  expect(await workforce.submitOwnContractorEvidenceCorrection({
    ...worker, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, input)).toEqual(notFound);
  expect(await workforce.submitOwnContractorEvidenceCorrection(worker, input)).toEqual({ ok: true, value: true });
  expect(await workforce.submitOwnContractorEvidenceCorrection(worker, input)).toEqual({ ok: true, value: true });
  expect(await workforce.submitOwnContractorEvidenceCorrection(worker, { ...input, value: 'different-document' })).toEqual(notFound);
});

Then('the contractor can identify whether the reviewer has received it or another action remains', async ({ workforceScenario }) => {
  const { workforce, reviewer, contractor, requestId, correctedAt } = requestFor(workforceScenario);
  const input = { requestId };
  expect(await workforce.getOwnContractorEvidenceCorrectionStatus({ ...contractor, now: correctedAt }, input)).toEqual({
    ok: true, value: { requestId, status: 'correction_received', reason },
  });
  expect(await workforce.readContractorEvidence({ ...reviewer, now: correctedAt }, input)).toMatchObject({
    ok: true, value: { documentReference, status: 'correction_received', reason },
  });
  expect(await workforce.readContractorEvidence(reviewer, input)).toMatchObject({
    ok: true, value: { documentReference: 'initial-insurance-certificate', status: 'needs_correction', reason },
  });
});
