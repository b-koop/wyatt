import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { WorkforceScenario } from '../../support/workforce-scenario';
import { Given, When, Then } from '../../support/fixtures';

const entitlement = 'Project planning software';
type SeparationReview = Awaited<ReturnType<WorkforceScenario['prepareJoinerAccess']>> & {
  effectiveAt: Date;
  reviewer: ExecutionContext;
};
const reviews = new WeakMap<object, SeparationReview>();

function operator(context: ExecutionContext, permission: string): ExecutionContext {
  return { ...context, principal: { ...context.principal, id: randomUUID() as ExecutionContext['principal']['id'], permissions: [permission] } };
}

function reviewFor(scenario: object) {
  const review = reviews.get(scenario);
  if (!review) throw new Error('Expected a software-access separation review');
  return review;
}

Given('a separating worker has access to organizational software', async ({ workforceScenario }) => {
  const { access, joiner } = await workforceScenario.prepareJoinerAccess();
  expect(await access.authorizeJoinerStart(operator(joiner, 'access.joiner_start.authorize'), {
    joinerPrincipalId: joiner.principal.id, startsAt: joiner.now,
  })).toEqual({ ok: true, value: true });
  const requester = operator(joiner, 'access.joiner_access.request');
  const request = await access.requestJoinerAccess(requester, { joinerPrincipalId: joiner.principal.id, entitlement });
  if (!request.ok) throw new Error('Expected a software access request');
  expect(await access.requestJoinerAccess(requester, { joinerPrincipalId: joiner.principal.id, entitlement: 'Unapproved application' }))
    .toMatchObject({ ok: true });
  expect(await access.approveJoinerAccess(operator(joiner, 'access.joiner_access.approve'), { requestId: request.value }))
    .toEqual({ ok: true, value: true });
  expect(await access.provisionJoinerAccess(operator(joiner, 'access.joiner_access.provision'), { requestId: request.value }))
    .toEqual({ ok: true, value: 'provisioned' });
  const effectiveAt = new Date(joiner.now.getTime() + 1000);
  expect(await access.recordWorkerAccessSeparation(operator(joiner, 'access.worker_separation.record'), {
    workerPrincipalId: joiner.principal.id, effectiveAt,
  })).toEqual({ ok: true, value: true });
  expect(await access.listOwnJoinerEntitlements(joiner, {})).toEqual({ ok: true, value: [entitlement] });
  reviews.set(workforceScenario, { access, joiner, effectiveAt, reviewer: operator(joiner, 'access.worker_separation.software_review') });
});

When("the administrator reviews the worker's software assignments", async ({ workforceScenario }) => {
  const { access, joiner, effectiveAt, reviewer } = reviewFor(workforceScenario);
  const input = { workerPrincipalId: joiner.principal.id };
  expect(await access.reviewSoftwareAccessAtSeparation(reviewer, input)).toEqual({ ok: false, error: { code: 'not_found' } });
  expect(await access.reviewSoftwareAccessAtSeparation({ ...joiner, now: effectiveAt }, input)).toEqual({
    ok: false, error: { code: 'forbidden' },
  });
  expect(await access.reviewSoftwareAccessAtSeparation({ ...reviewer, now: effectiveAt }, input)).toMatchObject({
    ok: true, value: { assignments: [{ entitlement, status: 'released', effectiveAt }] },
  });
});

export async function verifySoftwareAccessRemoved(scenario: WorkforceScenario) {
  const { access, joiner, effectiveAt } = reviewFor(scenario);
  expect(await access.listOwnJoinerEntitlements({ ...joiner, now: effectiveAt }, {})).toEqual({ ok: true, value: [] });
}

Then('the software inventory reflects the assignment change', async ({ workforceScenario }) => {
  const { access, joiner, effectiveAt, reviewer } = reviewFor(workforceScenario);
  const input = { workerPrincipalId: joiner.principal.id };
  const snapshot = {
    ok: true, value: { ...input, reviewedAt: effectiveAt, assignments: [{ entitlement, status: 'released', effectiveAt }] },
  };
  expect(await access.getSoftwareAccessSeparationReview({ ...reviewer, now: effectiveAt }, input)).toEqual(snapshot);
  expect(await access.reviewSoftwareAccessAtSeparation({ ...reviewer, now: new Date(effectiveAt.getTime() + 1000) }, input)).toEqual(snapshot);
  expect(await access.getSoftwareAccessSeparationReview({
    ...reviewer, now: effectiveAt, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, input)).toEqual({ ok: false, error: { code: 'not_found' } });
});
