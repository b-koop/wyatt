import { expect } from '@playwright/test';
import { Given, When, Then } from '../../support/fixtures';

Given('an administrator prepares a proposed contractor agreement', async ({ workforceScenario }) => {
  await workforceScenario.prepareContractorAgreementProposal();
});

When('the administrator checks the applicable organizational policy', async ({ workforceScenario }) => {
  expect(await workforceScenario.readContractorAgreementApprovalPolicy('unauthorized')).toEqual({
    ok: false, error: { code: 'forbidden' },
  });
  expect(await workforceScenario.readContractorAgreementApprovalPolicy()).toEqual({
    ok: true, value: { source: 'no_configured_policy', reviewRequired: false },
  });
  expect(await workforceScenario.configureContractorAgreementApprovalPolicy('contracts.employee_agreement.send')).toMatchObject({ ok: true });
  expect(await workforceScenario.readContractorAgreementApprovalPolicy()).toEqual({
    ok: true, value: { source: 'no_configured_policy', reviewRequired: false },
  });
});

Then('any required review is identified before sending the agreement; the policy does not establish a universal legal requirement or product workflow.', async ({ workforceScenario }) => {
  expect(await workforceScenario.configureContractorAgreementApprovalPolicy()).toMatchObject({ ok: true });
  expect(await workforceScenario.readContractorAgreementApprovalPolicy()).toEqual({
    ok: true, value: { source: 'organization_policy', reviewRequired: true },
  });
  expect(await workforceScenario.readContractorAgreementApprovalPolicy('other_organization')).toEqual({
    ok: true, value: { source: 'no_configured_policy', reviewRequired: false },
  });
  expect(await workforceScenario.listContractorAgreementApprovalRequests()).toEqual({ ok: true, value: [] });
});
