import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { WorkforceScenario } from '../../support/workforce-scenario';
import { Given, When, Then } from '../../support/fixtures';

const documents = [
  { field: 'Business registration document', reference: 'document-registrar-137' },
  { field: 'Insurance certificate', reference: 'document-insurance-258' },
];
const notFound = { ok: false, error: { code: 'not_found' } };
const conflict = { ok: false, error: { code: 'conflict' } };
type Fixture = Awaited<ReturnType<WorkforceScenario['prepareContractorDetailAccounts']>>;
const requests = new WeakMap<WorkforceScenario, Fixture & { reviewer: ExecutionContext; ids: string[] }>();

function evidenceFor(scenario: WorkforceScenario) {
  const fixture = requests.get(scenario);
  if (!fixture) throw new Error('Expected engagement evidence requests');
  return fixture;
}

Given('the organization requests evidence for the engagement', async ({ workforceScenario }) => {
  const fixture = await workforceScenario.prepareContractorDetailAccounts();
  const { workforce, administrator, contractorProfileId } = fixture;
  const reviewer = { ...administrator, principal: { ...administrator.principal, permissions: ['workforce.contractor_evidence.manage'] } };
  const ids = [];
  for (const { field } of documents) {
    const result = await workforce.requestContractorEvidence(reviewer, { contractorProfileId, field });
    if (!result.ok) throw new Error('Expected an engagement evidence request');
    ids.push(result.value);
    expect(await workforce.reviewContractorEvidence(reviewer, { requestId: result.value, outcome: 'complete' })).toEqual(conflict);
  }
  requests.set(workforceScenario, { ...fixture, reviewer, ids });
});

When('the contractor submits the requested documents', async ({ workforceScenario }) => {
  const { workforce, reviewer, contractor, ids } = evidenceFor(workforceScenario);
  for (const [index, requestId] of ids.entries()) {
    const input = { requestId, value: documents[index]!.reference };
    expect(await workforce.submitOwnContractorEvidence(reviewer, input)).toEqual(notFound);
    expect(await workforce.submitOwnContractorDetail(contractor, input)).toEqual(notFound);
    expect(await workforce.submitOwnContractorEvidence(contractor, input)).toEqual({ ok: true, value: true });
    expect(await workforce.readContractorEvidence(reviewer, { requestId })).toMatchObject({
      ok: true, value: { documentReference: input.value, status: 'submitted' },
    });
  }
});

Then('the reviewer can identify whether the evidence is complete or needs correction', async ({ workforceScenario }) => {
  const { workforce, reviewer, contractor, ids } = evidenceFor(workforceScenario);
  const complete = { requestId: ids[0]!, outcome: 'complete' as const };
  const correction = { requestId: ids[1]!, outcome: 'needs_correction' as const, reason: 'Provide a certificate covering the agreed engagement period.' };
  expect(await workforce.reviewContractorEvidence(contractor, complete)).toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await workforce.reviewContractorEvidence(reviewer, complete)).toEqual({ ok: true, value: true });
  expect(await workforce.reviewContractorEvidence(reviewer, correction)).toEqual({ ok: true, value: true });
  for (const [index, { requestId, outcome }] of [complete, correction].entries()) {
    expect(await workforce.readContractorEvidence(reviewer, { requestId })).toEqual({
      ok: true, value: {
        requestId, field: documents[index]!.field, documentReference: documents[index]!.reference,
        status: outcome, reason: outcome === 'needs_correction' ? correction.reason : null,
      },
    });
  }
  expect(await workforce.reviewContractorEvidence(reviewer, { ...complete, requestId: correction.requestId })).toEqual(conflict);
  expect(await workforce.readContractorEvidence({
    ...reviewer, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, { requestId: complete.requestId })).toEqual(notFound);
});
