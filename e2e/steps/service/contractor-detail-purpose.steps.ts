import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { ContractorDetailPurposeQuestion } from '@wyatt/workforce';
import type { WorkforceScenario } from '../../support/workforce-scenario';
import { Given, When, Then } from '../../support/fixtures';

const field = 'Business registration reference';
const notFound = { ok: false, error: { code: 'not_found' } };
type Fixture = Awaited<ReturnType<WorkforceScenario['prepareContractorDetailAccounts']>>;
const requests = new WeakMap<WorkforceScenario, Fixture & { requestId: string; question?: ContractorDetailPurposeQuestion }>();

function requestFor(scenario: WorkforceScenario) {
  const request = requests.get(scenario);
  if (!request) throw new Error('Expected a contractor information request');
  return request;
}

Given('the contractor is asked for personal or business information for the engagement', async ({ workforceScenario }) => {
  const fixture = await workforceScenario.prepareContractorDetailAccounts();
  const { workforce, administrator, contractorProfileId } = fixture;
  const manager = { ...administrator, principal: { ...administrator.principal, permissions: ['workforce.contractor_details.manage'] } };
  const request = await workforce.requestContractorDetail(manager, { contractorProfileId, field });
  if (!request.ok) throw new Error('Expected an engagement information request');
  requests.set(workforceScenario, { ...fixture, administrator: manager, requestId: request.value });
});

When('the contractor asks the organization to explain the purpose of that collection', async ({ workforceScenario }) => {
  const request = requestFor(workforceScenario);
  const { workforce, contractor, administrator, requestId } = request;
  const input = { requestId };
  expect(await workforce.askOwnContractorDetailPurpose(administrator, input)).toEqual(notFound);
  expect(await workforce.askOwnContractorDetailPurpose({
    ...contractor, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, input)).toEqual(notFound);
  const result = await workforce.askOwnContractorDetailPurpose(contractor, input);
  if (!result.ok) throw new Error('Expected a question about the requested information');
  request.question = result.value;
  expect(await workforce.askOwnContractorDetailPurpose(contractor, input)).toEqual(result);
});

Then('the contractor can identify the responsible contact or stated purpose, or see that the question remains unresolved', async ({ workforceScenario }) => {
  const { workforce, administrator, contractorProfileId, requestId, question } = requestFor(workforceScenario);
  expect(question).toEqual({
    requestId, responsiblePrincipalId: administrator.principal.id, status: 'awaiting_explanation',
  });
  expect(await workforce.listContractorDetailRequestStatuses(administrator, { contractorProfileId })).toEqual({
    ok: true, value: [{ requestId, field, status: 'missing', purposeQuestionStatus: 'awaiting_explanation' }],
  });
});
