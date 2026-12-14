import { expect } from '@playwright/test';
import { Given, When, Then } from '../../support/fixtures';

Given('U.S. contractor sign-up preapproval is in place', async ({ contractorStartScenario }) => {
  await contractorStartScenario.setUpPreapprovedOrganization();
});
Given('no additional sensitive information is configured for onboarding preparation', async ({ contractorStartScenario }) => {
  await contractorStartScenario.prepareContractorOnboarding();
});

Given('the contracting business identity has been confirmed', async ({ contractorStartScenario }) => {
  await contractorStartScenario.confirmBusinessIdentity();
});

Given('the contractor can access the onboarding entry point', async ({ contractorStartScenario }) => {
  contractorStartScenario.grantContractorOnboardingAccess();
});

Given('the engagement\'s work state and start date are recorded', async ({ contractorStartScenario }) => {
  contractorStartScenario.recordEngagement('California', '2026-11-16');
});

Given('the service configuration includes the task {string} for the {string} to {string} with initial status {string}', async ({ contractorStartScenario }, name: string, responsibleOwner: string, purpose: string, initialStatus: string) => {
  contractorStartScenario.configureTask({ name, responsibleOwner, purpose, initialStatus });
});

When('the contractor starts onboarding', async ({ contractorStartScenario }) => {
  await contractorStartScenario.startOnboarding();
});

Then('Wyatt creates a pending contractor onboarding record', async ({ contractorStartScenario }) => {
  expect(contractorStartScenario.onboardingResult).toMatchObject({
    ok: true,
    value: {
      contractorPrincipalId: expect.any(String),
      workState: 'California',
      startDate: '2026-11-16',
      status: 'pending',
    },
  });
});

Then('Wyatt displays only the service-configured onboarding tasks with each task\'s purpose, responsible owner, and initial status', async ({ contractorStartScenario }) => {
  const result = contractorStartScenario.onboardingResult;
  expect(result).toMatchObject({ ok: true });
  if (!result?.ok) return;
  expect(result.value).toHaveProperty('tasks');
  if (typeof result.value !== 'object' || result.value === null || !('tasks' in result.value)) return;
  expect(result.value.tasks).toEqual(contractorStartScenario.configuredTasks);
});
Then('Wyatt explains why each sensitive field or document is requested', async ({ contractorStartScenario }) => {
  expect(contractorStartScenario.preparationResult).toMatchObject({
    ok: true,
    value: {
      businessIdentityConfirmation: {
        legalName: { explanationCode: 'contracting-business-identity' },
        legalAddress: { explanationCode: 'contracting-business-identity' },
      },
      additionalSensitiveInformation: [],
    },
  });
});
Then('the organization retains responsibility for the worker-classification decision', async ({ contractorStartScenario }) => {
  const result = contractorStartScenario.onboardingResult;
  expect(result).toMatchObject({ ok: true });
  if (!result?.ok) return;
  expect(result.value).not.toHaveProperty('classificationDecision');
});
