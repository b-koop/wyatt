import { expect } from '@playwright/test';
import { Given, When, Then } from '../../support/fixtures';

const arrangements = [
  {
    name: 'Project workspace access',
    purpose: 'Use the approved project workspace to review engagement deliverables.',
    responsibleOwner: 'Identity Operations',
    initialStatus: 'approved',
  },
  {
    name: 'Loan laptop collection',
    purpose: 'Collect the approved loan laptop from the equipment desk before the first shift.',
    responsibleOwner: 'Equipment Intake',
    initialStatus: 'awaiting_handoff',
  },
];

Given('the agreed scope requires organization access or equipment', async ({ contractorStartScenario }) => {
  await contractorStartScenario.setUpPreapprovedOrganization();
  contractorStartScenario.grantContractorOnboardingAccess();
  contractorStartScenario.recordEngagement('California', '2026-11-16');
  for (const arrangement of arrangements) contractorStartScenario.configureTask(arrangement);
});

When('the contractor reviews the engagement start instructions', async ({ contractorStartScenario }) => {
  await contractorStartScenario.startOnboarding();
  expect(contractorStartScenario.onboardingResult).toMatchObject({
    ok: true, value: { startDate: '2026-11-16', status: 'pending' },
  });
});

Then('the contractor can identify the approved access or equipment arrangements or report what is missing', async ({ contractorStartScenario }) => {
  const result = contractorStartScenario.onboardingResult;
  if (!result?.ok) throw new Error('Expected contractor start instructions');
  expect(result.value).toHaveProperty('tasks', arrangements);
});
