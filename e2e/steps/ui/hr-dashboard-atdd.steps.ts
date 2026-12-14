import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext, PrincipalId } from '@wyatt/kernel';
import type { DashboardAcceptanceScenario } from '../../support/dashboard-acceptance';
import { Given, When, Then } from '../../support/fixtures';

const assignedRequirement = 'Starter identity document';
const outstandingRequirement = 'Starter eligibility document';
const outOfScopeRequirement = 'Other starter confidential document';
const documentReference = randomUUID();

type EvidenceState = {
  submittedRequestId: string;
};

const evidenceByFixture = new WeakMap<object, EvidenceState>();

function requireEvidenceState(fixture: object): EvidenceState {
  const state = evidenceByFixture.get(fixture);
  if (!state) throw new Error('Given steps must create assigned starter paperwork first');
  return state;
}

function requiredFixture(scenario: DashboardAcceptanceScenario) {
  if (!scenario.wyatt || !scenario.actor || !scenario.owner) throw new Error('Given step must sign in and provision the HR reviewer first');
  return { wyatt: scenario.wyatt, actor: scenario.actor, owner: scenario.owner };
}

function asEmployee(context: ExecutionContext, employee: ExecutionContext['principal']): ExecutionContext {
  return { ...context, principal: employee };
}

async function prepareStarter(
  wyatt: NonNullable<DashboardAcceptanceScenario['wyatt']>,
  owner: ExecutionContext,
  employeePrincipalId: string,
) {
  const prepared = await wyatt.modules.onboarding.prepareEmployeeOnboarding(owner, {
    employeePrincipalId,
    employmentApprovalReference: `DASHBOARD-002-${randomUUID()}`,
    startsOn: '2027-12-15',
    requiredActions: [{ name: 'Submit starter paperwork', instructions: 'Submit the required starter paperwork.' }],
  });
  if (!prepared.ok) throw new Error(`Expected to prepare the starter onboarding plan: ${prepared.error.code}`);
}

Given('I am signed in as an HR administrator in {string}', async ({ dashboardAcceptanceScenario, page, authScenario }, _workspaceName: string) => {
  await dashboardAcceptanceScenario.signIn(page, authScenario, 'hr-reviewer');
});

Given("I am assigned to review a new starter's submitted paperwork", async ({ dashboardAcceptanceScenario }) => {
  const { wyatt, actor, owner } = requiredFixture(dashboardAcceptanceScenario);
  const employee = dashboardAcceptanceScenario.peer();
  await prepareStarter(wyatt, owner, employee.id);
  const submitted = await wyatt.modules.onboarding.requestEmployeeEvidence(
    actor,
    { employeePrincipalId: employee.id, requirement: assignedRequirement },
  );
  if (!submitted.ok) throw new Error(`Expected HR to request evidence: ${submitted.error.code}`);

  const submittedResult = await wyatt.modules.onboarding.submitOwnEmployeeEvidence(
    asEmployee(actor, employee),
    { requestId: submitted.value, documentReference },
  );
  if (!submittedResult.ok) throw new Error(`Expected the starter to submit evidence: ${submittedResult.error.code}`);

  const outstanding = await wyatt.modules.onboarding.requestEmployeeEvidence(
    actor,
    { employeePrincipalId: employee.id, requirement: outstandingRequirement },
  );
  if (!outstanding.ok) throw new Error(`Expected HR to request outstanding evidence: ${outstanding.error.code}`);
  evidenceByFixture.set(dashboardAcceptanceScenario, { submittedRequestId: submitted.value });
});

Given('another starter\'s case is outside my granted scope', async ({ dashboardAcceptanceScenario }) => {
  const { wyatt, owner } = requiredFixture(dashboardAcceptanceScenario);
  const otherStarterId = randomUUID() as PrincipalId;
  const profile = await wyatt.modules.workforce.createEmployeeProfile(owner, {
    personId: randomUUID(),
    role: 'Staff',
    managerId: 'dashboard-acceptance-manager',
    engagementCategory: 'employee',
    occupation: 'Office administrator',
    jobTitle: 'Office administrator',
  });
  if (!profile.ok) throw new Error(`Expected to provision the second starter: ${profile.error.code}`);
  const linked = await wyatt.modules.workforce.linkEmployeeProfileAccount(owner, {
    employeeProfileId: profile.value.id,
    employeePrincipalId: otherStarterId,
  });
  if (!linked.ok) throw new Error(`Expected to link the second starter: ${linked.error.code}`);
  await prepareStarter(wyatt, owner, otherStarterId);

  const otherReviewer = { ...owner, principal: dashboardAcceptanceScenario.peer() };
  const requested = await wyatt.modules.onboarding.requestEmployeeEvidence(
    otherReviewer,
    { employeePrincipalId: otherStarterId, requirement: outOfScopeRequirement },
  );
  if (!requested.ok) throw new Error(`Expected another authorized reviewer to create an out-of-scope case: ${requested.error.code}`);
});

When('I open my HR dashboard', async ({ dashboardAcceptanceScenario, page }) => {
  await dashboardAcceptanceScenario.open(page);
});

Then('my onboarding review queue shows the assigned new starter\'s paperwork as awaiting review', async ({ page }) => {
  const queue = page.getByRole('region', { name: 'Assigned employee paperwork' });
  await expect(queue.getByRole('listitem').filter({ hasText: assignedRequirement })).toContainText('Submitted');
  await expect(queue.getByRole('listitem').filter({ hasText: outstandingRequirement })).toContainText('Requested');
});

Then('the out-of-scope case is absent from that queue', async ({ page }) => {
  await expect(page.getByRole('region', { name: 'Assigned employee paperwork' })).not.toContainText(outOfScopeRequirement);
});

When('I open the assigned case', async ({ dashboardAcceptanceScenario, page }) => {
  const state = requireEvidenceState(dashboardAcceptanceScenario);
  await page.getByRole('region', { name: 'Assigned employee paperwork' }).getByRole('link', { name: assignedRequirement }).click();
  await expect(page).toHaveURL(new RegExp(`[?&]evidence=${state.submittedRequestId}(?:&|#|$)`));
});

Then('I see the submitted and outstanding paperwork for that starter', async ({ page }) => {
  const queue = page.getByRole('region', { name: 'Assigned employee paperwork' });
  await expect(queue.getByRole('listitem').filter({ hasText: assignedRequirement })).toContainText('Submitted');
  await expect(queue.getByRole('listitem').filter({ hasText: outstandingRequirement })).toContainText('Requested');
  const detail = page.getByRole('region', { name: 'Paperwork details' });
  await expect(detail).toContainText(assignedRequirement);
  await expect(detail).toContainText('Status: Submitted');
});
