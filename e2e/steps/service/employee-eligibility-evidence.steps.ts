import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { WorkforceScenario } from '../../support/workforce-scenario';
import { Given, When, Then } from '../../support/fixtures';

const requirements = ['Requested identity evidence', 'Requested work-eligibility evidence'];
const notFound = { ok: false, error: { code: 'not_found' } };
type Fixture = Awaited<ReturnType<WorkforceScenario['prepareEmployeeOnboardingAccounts']>>;
const cases = new WeakMap<WorkforceScenario, Fixture & { reviewer: ExecutionContext; requests: { requestId: string; documentReference: string }[] }>();

function evidenceFor(scenario: WorkforceScenario) {
  const evidence = cases.get(scenario);
  if (!evidence) throw new Error('Expected employee evidence requests');
  return evidence;
}

Given("the employer's process requests identity or work-eligibility evidence", async ({ workforceScenario }) => {
  const fixture = await workforceScenario.prepareEmployeeOnboardingAccounts();
  const { onboarding, employee, administrator } = fixture;
  const employeePrincipalId = employee.principal.id;
  const preparer = { ...administrator, principal: { ...administrator.principal, permissions: ['onboarding.employee.prepare'] } };
  expect(await onboarding.prepareEmployeeOnboarding(preparer, {
    employeePrincipalId, employmentApprovalReference: 'Employment approval HR-849', startsOn: '2027-01-11',
    requiredActions: [{ name: 'Provide requested evidence', instructions: 'Follow the organization instructions.' }],
  })).toEqual({ ok: true, value: true });
  const reviewer = { ...administrator, principal: { ...administrator.principal, permissions: ['onboarding.employee.evidence.review'] } };
  const requests = [];
  for (const requirement of requirements) {
    const result = await onboarding.requestEmployeeEvidence(reviewer, { employeePrincipalId, requirement });
    if (!result.ok) throw new Error('Expected an employee evidence request');
    requests.push({ requestId: result.value, documentReference: randomUUID() });
    expect(await onboarding.reviewEmployeeEvidence(reviewer, { requestId: result.value, outcome: 'complete' }))
      .toEqual({ ok: false, error: { code: 'conflict' } });
  }
  cases.set(workforceScenario, { ...fixture, reviewer, requests });
});

When('the employee submits the requested evidence', async ({ workforceScenario }) => {
  const { onboarding, employee, reviewer, requests } = evidenceFor(workforceScenario);
  for (const input of requests) {
    expect(await onboarding.submitOwnEmployeeEvidence(reviewer, input)).toEqual(notFound);
    expect(await onboarding.submitOwnEmployeeEvidence(employee, input)).toEqual({ ok: true, value: true });
    expect(await onboarding.submitOwnEmployeeEvidence(employee, input)).toEqual({ ok: true, value: true });
  }
});

Then('the responsible reviewer can determine whether it is complete or needs correction', async ({ workforceScenario }) => {
  const { onboarding, employee, reviewer, requests } = evidenceFor(workforceScenario);
  for (const [index, { requestId, documentReference }] of requests.entries()) {
    expect(await onboarding.getEmployeeEvidenceForReview(employee, { requestId }))
      .toEqual({ ok: false, error: { code: 'forbidden' } });
    expect(await onboarding.getEmployeeEvidenceForReview({
      ...reviewer, organizationId: randomUUID() as ExecutionContext['organizationId'],
    }, { requestId })).toEqual(notFound);
    const review = index === 0 ? { outcome: 'complete' as const }
      : { outcome: 'needs_correction' as const, reason: 'Provide a readable reference for review.' };
    expect(await onboarding.reviewEmployeeEvidence(reviewer, { requestId, ...review })).toEqual({ ok: true, value: true });
    expect(await onboarding.getEmployeeEvidenceForReview(reviewer, { requestId })).toEqual({
      ok: true, value: { requirement: requirements[index], documentReference, status: review.outcome, reason: review.reason ?? null },
    });
  }
});
