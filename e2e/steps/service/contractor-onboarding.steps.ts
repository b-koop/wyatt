import { expect } from '@playwright/test';
import { Given, When, Then } from '../../support/fixtures';

function expectedInvitationExpiry(expiryDays: number): Date {
  const expiresAt = new Date('2026-01-01T00:00:00.000Z');
  expiresAt.setUTCDate(expiresAt.getUTCDate() + expiryDays);
  return expiresAt;
}
Given('a U.S. business has created a Wyatt workspace', async ({ contractorOnboardingScenario }) => {
  await contractorOnboardingScenario.createWorkspace();
});

Given('the organization is pre-approved to sign up U.S. contractors', async ({ contractorOnboardingScenario }) => {
  contractorOnboardingScenario.approveContractorSignup();
});

When('an authorized organization administrator prepares contractor onboarding', async ({ contractorOnboardingScenario }) => {
  await contractorOnboardingScenario.prepare();
});

Then("Wyatt asks the administrator to confirm the contracting business's legal name and address", async ({ contractorOnboardingScenario }) => {
  expect(contractorOnboardingScenario.result).toMatchObject({
    ok: true,
    value: {
      businessIdentityConfirmation: {
        legalName: { confirmationRequired: true },
        legalAddress: { confirmationRequired: true },
      },
    },
  });
});

Then('Wyatt lets the administrator use the workspace name as the legal name when it is correct', async ({ contractorOnboardingScenario }) => {
  expect(contractorOnboardingScenario.result).toMatchObject({
    ok: true,
    value: {
      businessIdentityConfirmation: {
        legalName: {
          suggestedValue: contractorOnboardingScenario.workspaceName,
          canUseWorkspaceName: true,
        },
      },
    },
  });
});

Then('Wyatt does not require an EIN, formation documents, or payment details unless an enabled service requires them', async ({ contractorOnboardingScenario }) => {
  expect(contractorOnboardingScenario.result).toMatchObject({ ok: true, value: { additionalSensitiveInformation: [] } });
});

Then('Wyatt explains why any additional sensitive information is needed', async ({ contractorOnboardingScenario }) => {
  expect(contractorOnboardingScenario.result).toMatchObject({
    ok: true,
    value: {
      businessIdentityConfirmation: {
        legalName: { explanationCode: 'contracting-business-identity' },
        legalAddress: { explanationCode: 'contracting-business-identity' },
      },
    },
  });
});

Given('a Wyatt organization has no contractor invitation expiry configured', async ({ organizationInvitationExpiryScenario }) => {
  await organizationInvitationExpiryScenario.createOrganization();
});

Given('an authorized organization administrator manages its invitation policy', async ({ organizationInvitationExpiryScenario }) => {
  await organizationInvitationExpiryScenario.confirmInitialAdministrator();
});

When('the administrator configures invitation links to expire after 30 calendar days', async ({ organizationInvitationExpiryScenario }) => {
  await organizationInvitationExpiryScenario.configureExpiry(30);
});

Then('Wyatt stores a 30-calendar-day expiry for contractor invitations', async ({ organizationInvitationExpiryScenario }) => {
  expect(organizationInvitationExpiryScenario.result).toMatchObject({
    ok: true,
    value: { expiryDays: 30 },
  });
});

Given('a Wyatt organization has no contracting business identity on record', async ({ contractingBusinessIdentityScenario }) => {
  await contractingBusinessIdentityScenario.createOrganizationWithoutBusinessIdentity();
});

Given('an authorized organization administrator is available to confirm business details', async ({ contractingBusinessIdentityScenario }) => {
  await contractingBusinessIdentityScenario.confirmInitialAdministrator();
});

When('the administrator confirms the legal business name {string} and address {string}', async ({ contractingBusinessIdentityScenario }, legalName: string, businessAddress: string) => {
  await contractingBusinessIdentityScenario.record(legalName, businessAddress);
});

Then("Wyatt records that name and address as the organization's contracting business identity", async ({ contractingBusinessIdentityScenario }) => {
  expect(contractingBusinessIdentityScenario.result).toMatchObject({
    ok: true,
    value: { legalName: 'Pine & Alder Studio', businessAddress: '17 Example Way, Denver, CO 80202' },
  });
});
Given('an organization is pre-approved to sign up U.S. contractors', async ({ contractorInvitationScenario }) => {
  await contractorInvitationScenario.createPreApprovedOrganization();
});

Given("its contracting business identity is recorded by its initial administrator", async ({ contractorInvitationScenario }) => {
  await contractorInvitationScenario.recordBusinessIdentity();
});

Given('its contractor invitation expiry is configured to {int} calendar days', async ({ contractorInvitationScenario }, expiryDays: number) => {
  await contractorInvitationScenario.configureExpiry(expiryDays);
});
Given('a pending contractor invitation exists for {string} at {string}', async ({ contractorInvitationScenario }, contractorName: string, email: string) => {
  await contractorInvitationScenario.issueExistingInvitation(contractorName, contractorInvitationScenario.isolateServiceRecipient(email));
});

When('an authorized administrator invites {string} at {string}', async ({ contractorInvitationScenario }, contractorName: string, email: string) => {
  await contractorInvitationScenario.issueInvitation(contractorName, contractorInvitationScenario.isolateServiceRecipient(email));
});

Then('Wyatt emails the contractor a link for {string} that expires {int} calendar days after issue', async ({ contractorInvitationScenario }, businessName: string, expiryDays: number) => {
  const email = await contractorInvitationScenario.findInvitationEmail();
  expect(email).toBeDefined();
  expect(email?.body).toContain('Riley Morgan');
  expect(email?.body).toContain(businessName);
  expectInvitationLink(email?.body, contractorInvitationScenario.getInvitedWorkspaceURL());
  expect(email?.body).toContain(`${new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' }).format(expectedInvitationExpiry(expiryDays))} (UTC)`);
});

Then("Wyatt records the contractor's invitation as pending", async ({ contractorInvitationScenario }) => {
  const expiryDays = contractorInvitationScenario.expiryDays;
  if (expiryDays === undefined) throw new Error('Given step must configure the invitation expiry before issuance');
  const expectedExpiry = expectedInvitationExpiry(expiryDays);
  const email = contractorInvitationScenario.isolateServiceRecipient('riley.morgan@example.test');
  expect(contractorInvitationScenario.result).toMatchObject({
    ok: true,
    value: { contractorName: 'Riley Morgan', destinationEmail: email, expiresAt: expectedExpiry, status: 'pending' },
  });
  expect(await contractorInvitationScenario.readPendingInvitation()).toMatchObject({
    contractor_name: 'Riley Morgan',
    destination_email: email,
    status: 'pending',
    expires_at: expectedExpiry,
  });
});
Then('Wyatt rejects the duplicate pending invitation', async ({ contractorInvitationScenario }) => {
  expect(contractorInvitationScenario.attempts[0]).toMatchObject({ ok: true, value: { status: 'pending' } });
  expect(contractorInvitationScenario.result).toMatchObject({ ok: false, error: { code: 'conflict' } });
});

Then('Wyatt leaves the original invitation pending', async ({ contractorInvitationScenario }) => {
  expect(await contractorInvitationScenario.readPendingInvitations()).toMatchObject([
    { contractor_name: 'Riley Morgan', destination_email: contractorInvitationScenario.isolateServiceRecipient('riley.morgan@example.test'), status: 'pending' },
  ]);
});

Then('Wyatt does not queue a second invitation email', async ({ contractorInvitationScenario }) => {
  expect(await contractorInvitationScenario.findInvitationEmail()).toBeDefined();
  expect(await contractorInvitationScenario.readInvitationOutboxEventCount()).toBe(1);
  expect(await contractorInvitationScenario.countInvitationEmails()).toBe(1);
});

When('an authorized administrator resends the pending invitation', async ({ contractorInvitationScenario }) => {
  await contractorInvitationScenario.resendPendingInvitation();
});

Then('Wyatt sends a new invitation link for the existing pending invitation', async ({ contractorInvitationScenario }) => {
  expect(contractorInvitationScenario.result).toMatchObject({ ok: true, value: { status: 'pending' } });
  expect(contractorInvitationScenario.invitationLinkBodies).toHaveLength(2);
  const workspaceURL = contractorInvitationScenario.getInvitedWorkspaceURL();
  const tokens = contractorInvitationScenario.invitationLinkBodies.map((body) => expectInvitationLink(body, workspaceURL));
  expect(tokens[1]).not.toBe(tokens[0]);
});

function expectInvitationLink(body: string | undefined, workspaceURL: string): string | null {
  const link = body?.match(/https?:\/\/[^\s"'<>]+/)?.[0];
  if (!link) throw new Error('The invitation email did not contain a continuation link');
  const url = new URL(link);
  expect(url.origin).toBe(new URL(workspaceURL).origin);
  expect(url.pathname).toBe('/api/contractor-invitation/continue');
  const token = url.searchParams.get('invitation');
  expect(token).toMatch(/^[A-Za-z0-9_-]{40,}$/);
  return token;
}

Then('Wyatt invalidates the previously sent invitation link', async ({ contractorInvitationScenario }) => {
  expect(await contractorInvitationScenario.resentLinkMatchesStoredTokenAndReplacesOriginal()).toBe(true);
});

Then("Wyatt preserves the pending invitation's original expiry", async ({ contractorInvitationScenario }) => {
  expect(await contractorInvitationScenario.invitationExpiryWasPreserved()).toBe(true);
});
