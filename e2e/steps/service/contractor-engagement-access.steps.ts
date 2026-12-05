import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ContractorEngagementAccessRequest } from '@wyatt/access';
import type { ExecutionContext } from '@wyatt/kernel';
import type { WorkforceScenario } from '../../support/workforce-scenario';
import { Given, When, Then } from '../../support/fixtures';

const entitlement = 'Engagement project workspace';
const workPurpose = 'Review deliverables for the agreed project';
const unavailable = { ok: false, error: { code: 'not_found' } };

type Engagement = Awaited<ReturnType<WorkforceScenario['prepareContractorEngagementAccess']>> & {
  scopeId: string;
  endsAt: Date;
  request?: ContractorEngagementAccessRequest;
};
const engagements = new WeakMap<WorkforceScenario, Engagement>();

function engagementFor(scenario: WorkforceScenario) {
  const engagement = engagements.get(scenario);
  if (!engagement) throw new Error('Expected an approved contractor scope');
  return engagement;
}

Given('a contractor has an approved engagement', async ({ workforceScenario }) => {
  const actors = await workforceScenario.prepareContractorEngagementAccess();
  const { access, administrator, contractor } = actors;
  const endsAt = new Date(contractor.now.getTime() + 86_400_000);
  const input = { contractorPrincipalId: contractor.principal.id, entitlement, workPurpose, endsAt };
  expect(await access.approveContractorEngagementScope(contractor, input))
    .toEqual({ ok: false, error: { code: 'forbidden' } });
  const approver = {
    ...administrator,
    principal: { ...administrator.principal, permissions: ['access.contractor_engagement.approve_scope'] },
  };
  const approved = await access.approveContractorEngagementScope(approver, input);
  if (!approved.ok) throw new Error('Expected the engagement scope to be approved');
  engagements.set(workforceScenario, { ...actors, scopeId: approved.value, endsAt });
});

Given('the engagement has an end date', async ({ workforceScenario }) => {
  const { contractor, endsAt } = engagementFor(workforceScenario);
  expect(endsAt.getTime()).toBeGreaterThan(contractor.now.getTime());
});

When('the contractor requests access for the agreed work', async ({ workforceScenario }) => {
  const engagement = engagementFor(workforceScenario);
  const { access, contractor, scopeId } = engagement;
  const requested = await access.requestContractorEngagementAccess(contractor, { scopeId, entitlement });
  if (!requested.ok) throw new Error(`Expected to submit the contractor request (${requested.error.code})`);
  engagement.request = requested.value;
});

Then('the request shows its work purpose', async ({ workforceScenario }) => {
  const { request, endsAt } = engagementFor(workforceScenario);
  expect(request).toMatchObject({ workPurpose, endsAt });
});

Then('the request shows its approval status', async ({ workforceScenario }) => {
  expect(engagementFor(workforceScenario).request?.approvalStatus).toBe('pending');
});

Then('access remains limited to approved work', async ({ workforceScenario }) => {
  const { access, administrator, contractor, scopeId, endsAt, request } = engagementFor(workforceScenario);
  const input = { scopeId, entitlement };
  expect(await access.requestContractorEngagementAccess(contractor, { ...input, entitlement: 'Payroll' })).toEqual(unavailable);
  expect(await access.requestContractorEngagementAccess(administrator, input)).toEqual(unavailable);
  expect(await access.requestContractorEngagementAccess({
    ...contractor, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, input)).toEqual(unavailable);
  expect(await access.requestContractorEngagementAccess({ ...contractor, now: endsAt }, input)).toEqual(unavailable);
  expect(await access.requestContractorEngagementAccess(contractor, input)).toEqual({ ok: true, value: request });
  expect(await access.listOwnJoinerEntitlements(contractor, {})).toEqual({ ok: true, value: [] });
});
