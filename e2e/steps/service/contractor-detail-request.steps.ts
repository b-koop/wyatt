import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { WorkforceScenario } from '../../support/workforce-scenario';
import { Given, When, Then } from '../../support/fixtures';

const fields = ['Business registration reference', 'Trading name'];
type Fixture = Awaited<ReturnType<WorkforceScenario['prepareContractorDetailAccounts']>>;
const requests = new WeakMap<WorkforceScenario, Fixture & { manager: ExecutionContext; ids: string[] }>();

function requestsFor(scenario: WorkforceScenario) {
  const request = requests.get(scenario);
  if (!request) throw new Error('Expected requested contractor details');
  return request;
}

Given('the engagement process requests personal or business information', async ({ workforceScenario }) => {
  const fixture = await workforceScenario.prepareContractorDetailAccounts();
  const { workforce, administrator, contractor, contractorProfileId } = fixture;
  const manager = { ...administrator, principal: { ...administrator.principal, permissions: ['workforce.contractor_details.manage'] } };
  const ids = [];
  for (const field of fields) {
    expect(await workforce.requestContractorDetail(contractor, { contractorProfileId, field }))
      .toEqual({ ok: false, error: { code: 'forbidden' } });
    const result = await workforce.requestContractorDetail(manager, { contractorProfileId, field });
    if (!result.ok) throw new Error(`Expected the engagement detail request (${result.error.code})`);
    ids.push(result.value);
  }
  requests.set(workforceScenario, { ...fixture, manager, ids });
});

When('the contractor submits the requested details', async ({ workforceScenario }) => {
  const { workforce, contractor, administrator, ids } = requestsFor(workforceScenario);
  const input = { requestId: ids[1]!, value: 'Example Trading' };
  const notFound = { ok: false, error: { code: 'not_found' } };
  expect(await workforce.submitOwnContractorDetail(administrator, input)).toEqual(notFound);
  expect(await workforce.submitOwnContractorDetail(contractor, input)).toEqual({ ok: true, value: true });
  expect(await workforce.submitOwnContractorDetail(contractor, input)).toEqual({ ok: true, value: true });
  expect(await workforce.submitOwnContractorDetail(contractor, { ...input, value: 'Replacement' })).toEqual(notFound);
});

Then('the responsible administrator can identify any missing information', async ({ workforceScenario }) => {
  const { workforce, manager, contractorProfileId, ids } = requestsFor(workforceScenario);
  const input = { contractorProfileId };
  expect(await workforce.listContractorDetailRequestStatuses(manager, input)).toEqual({
    ok: true, value: [
      { requestId: ids[0], field: fields[0], status: 'missing' },
      { requestId: ids[1], field: fields[1], status: 'submitted' },
    ],
  });
  expect(await workforce.listContractorDetailRequestStatuses({
    ...manager, principal: { ...manager.principal, id: randomUUID() as ExecutionContext['principal']['id'] },
  }, input)).toEqual({ ok: true, value: [] });
  expect(await workforce.listContractorDetailRequestStatuses({
    ...manager, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, input)).toEqual({ ok: true, value: [] });
});
