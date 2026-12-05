import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ContractorEngagementAccessReview } from '@wyatt/access';
import type { ExecutionContext } from '@wyatt/kernel';
import type { WorkforceScenario } from '../../support/workforce-scenario';
import { Given, When, Then } from '../../support/fixtures';

const retained = 'Project workspace';
const obsolete = 'Legacy reporting';
const newAccess = 'Delivery tracker';
const revisedWorkPurpose = 'Coordinate delivery for the revised engagement';
const reviews = new WeakMap<WorkforceScenario, ContractorEngagementAccessReview>();

Given("the contractor's role, location, or end date changes", async ({ workforceScenario }) => {
  const { access, administrator, contractor } = await workforceScenario.prepareContractorEngagementAccess();
  const contractorPrincipalId = contractor.principal.id;
  const withPermission = (permission: string) => ({
    ...administrator, principal: { ...administrator.principal, id: randomUUID() as ExecutionContext['principal']['id'], permissions: [permission] },
  });
  expect(await access.authorizeJoinerStart(withPermission('access.joiner_start.authorize'), {
    joinerPrincipalId: contractorPrincipalId, startsAt: contractor.now,
  })).toEqual({ ok: true, value: true });
  for (const entitlement of [retained, obsolete]) {
    const request = await access.requestJoinerAccess(withPermission('access.joiner_access.request'), {
      joinerPrincipalId: contractorPrincipalId, entitlement,
    });
    if (!request.ok) throw new Error('Expected to request the initial entitlement');
    expect(await access.approveJoinerAccess(withPermission('access.joiner_access.approve'), { requestId: request.value }))
      .toEqual({ ok: true, value: true });
    expect(await access.provisionJoinerAccess(withPermission('access.joiner_access.provision'), { requestId: request.value }))
      .toEqual({ ok: true, value: 'provisioned' });
  }

  const submitter = withPermission('access.contractor_engagement.submit_review');
  const approver = withPermission('access.contractor_engagement.approve_scope');
  const endsAt = new Date(contractor.now.getTime() + 86_400_000);
  const approvedScopeIds: string[] = [];
  for (const entitlement of [retained, newAccess]) {
    const scope = await access.approveContractorEngagementScope(approver, {
      contractorPrincipalId, entitlement, workPurpose: revisedWorkPurpose, endsAt,
    });
    if (!scope.ok) throw new Error('Expected approval for the revised access scope');
    approvedScopeIds.push(scope.value);
  }
  submissions.set(workforceScenario, { access, contractor, submitter, input: {
    changeReference: 'Engagement extension with revised duties', contractorPrincipalId, revisedWorkPurpose, approvedScopeIds,
  } });
});

type Fixture = Awaited<ReturnType<WorkforceScenario['prepareContractorEngagementAccess']>>;
const submissions = new WeakMap<WorkforceScenario, {
  access: Fixture['access'];
  contractor: ExecutionContext;
  submitter: ExecutionContext;
  input: { changeReference: string; contractorPrincipalId: string; revisedWorkPurpose: string; approvedScopeIds: string[] };
}>();

When('the change is submitted for review', async ({ workforceScenario }) => {
  const submission = submissions.get(workforceScenario);
  if (!submission) throw new Error('Expected an engagement change');
  const { access, contractor, submitter, input } = submission;
  const conflict = { ok: false, error: { code: 'conflict' } };
  expect(await access.submitContractorEngagementAccessReview(contractor, input))
    .toEqual({ ok: false, error: { code: 'forbidden' } });
  expect(await access.submitContractorEngagementAccessReview(submitter, { ...input, revisedWorkPurpose: 'Different work' }))
    .toEqual(conflict);
  expect(await access.submitContractorEngagementAccessReview({
    ...submitter, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, input)).toEqual(conflict);
  const result = await access.submitContractorEngagementAccessReview(submitter, input);
  if (!result.ok) throw new Error(`Expected a submitted review (${result.error.code})`);
  reviews.set(workforceScenario, result.value);
  expect(await access.submitContractorEngagementAccessReview(submitter, input)).toEqual(conflict);
  expect(await access.listOwnJoinerEntitlements(contractor, {})).toEqual({ ok: true, value: [obsolete, retained] });
});

Then('current access is compared with the revised work purpose', async ({ workforceScenario }) => {
  expect(reviews.get(workforceScenario)).toMatchObject({ revisedWorkPurpose, retained: [retained] });
});

Then('any access that no longer has an approved purpose is identified', async ({ workforceScenario }) => {
  expect(reviews.get(workforceScenario)?.flagged).toEqual([obsolete]);
});
