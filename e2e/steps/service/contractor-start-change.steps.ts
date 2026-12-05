import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { ContractorStartChangeFollowup } from '@wyatt/onboarding';
import type { ContractorStartScenario } from '../../support/contractor-start-scenario';
import { Given, When, Then } from '../../support/fixtures';

const agreedStart = '2026-11-23';
const notFound = { ok: false, error: { code: 'not_found' } };
const reports = new WeakMap<ContractorStartScenario, ContractorStartChangeFollowup>();

Given('the contractor or organization has agreed to change the engagement start date', async ({ contractorStartScenario }) => {
  await contractorStartScenario.setUpPreapprovedOrganization();
  contractorStartScenario.grantContractorOnboardingAccess();
  contractorStartScenario.recordEngagement('California', '2026-11-16');
  await contractorStartScenario.startOnboarding();
  const { onboarding, administrator, contractor, onboardingId } = contractorStartScenario.startChangeAccounts();
  const input = { onboardingId, agreedStart, instructionsRequired: true, amendmentRequired: false };
  expect(await onboarding.recordContractorStartChangeAgreement(contractor, input))
    .toEqual({ ok: false, error: { code: 'forbidden' } });
  const recorder = { ...administrator, principal: { ...administrator.principal, permissions: ['onboarding.contractor.start_change.record'] } };
  expect(await onboarding.recordContractorStartChangeAgreement(recorder, input)).toEqual({ ok: true, value: true });
});

When('the contractor reports the agreed date change', async ({ contractorStartScenario }) => {
  const { onboarding, administrator, contractor, onboardingId } = contractorStartScenario.startChangeAccounts();
  const input = { onboardingId, agreedStart };
  expect(await onboarding.reportOwnContractorStartChange(contractor, { ...input, agreedStart: '2026-11-30' })).toEqual(notFound);
  expect(await onboarding.reportOwnContractorStartChange({
    ...contractor, principal: { ...contractor.principal, id: administrator.principal.id },
  }, input)).toEqual(notFound);
  expect(await onboarding.reportOwnContractorStartChange({
    ...contractor, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, input)).toEqual(notFound);
  const result = await onboarding.reportOwnContractorStartChange(contractor, input);
  if (!result.ok) throw new Error('Expected a report for the agreed date');
  reports.set(contractorStartScenario, result.value);
  expect(await onboarding.reportOwnContractorStartChange(contractor, input)).toEqual(result);
});

Then('the contractor can identify whether updated instructions or an agreement amendment remain outstanding', async ({ contractorStartScenario }) => {
  const { onboardingId } = contractorStartScenario.startChangeAccounts();
  expect(reports.get(contractorStartScenario)).toEqual({
    onboardingId, agreedStart, instructions: 'outstanding', amendment: 'not_required',
  });
});
