import { strict as assert } from 'node:assert';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { err, ok, type ExecutionContext } from '@wyatt/kernel';
import {
  PREPARE_CONTRACTOR_ONBOARDING_PERMISSION,
  prepareContractorOnboarding,
  type WorkspaceProfile,
  type WorkspaceProfileReader,
} from '../src/index.js';

const organizationId = randomUUID() as ExecutionContext['organizationId'];
const context: ExecutionContext = {
  organizationId,
  principal: {
    id: randomUUID() as ExecutionContext['principal']['id'],
    kind: 'user',
    permissions: [PREPARE_CONTRACTOR_ONBOARDING_PERMISSION],
  },
  now: new Date('2026-01-01T00:00:00.000Z'),
};
const profile: WorkspaceProfile = {
  name: 'Pine & Alder Studio',
  country: 'US',
  contractorSignupApproved: true,
  enabledServiceRequiredInformation: [],
  onboardingTasks: [],
};

test('asks administrators to confirm the contracting business identity without unrelated sensitive data', async () => {
  const reader: WorkspaceProfileReader = { getForOrganization: async () => ok(profile) };
  const result = await prepareContractorOnboarding(context, reader);

  assert.deepEqual(result, {
    ok: true,
    value: {
      businessIdentityConfirmation: {
        legalName: {
          suggestedValue: 'Pine & Alder Studio',
          confirmationRequired: true,
          canUseWorkspaceName: true,
          explanationCode: 'contracting-business-identity',
        },
        legalAddress: {
          confirmationRequired: true,
          explanationCode: 'contracting-business-identity',
        },
      },
      additionalSensitiveInformation: [],
    },
  });
});

test('explains every additional sensitive information requirement declared by an enabled service', async () => {
  const enabledServiceRequiredInformation = [{ field: 'service-specific detail', explanation: 'Required by an enabled service' }];
  const reader: WorkspaceProfileReader = {
    getForOrganization: async () => ok({ ...profile, enabledServiceRequiredInformation }),
  };
  const result = await prepareContractorOnboarding(context, reader);

  assert.deepEqual(result, {
    ok: true,
    value: {
      businessIdentityConfirmation: {
        legalName: {
          suggestedValue: 'Pine & Alder Studio',
          confirmationRequired: true,
          canUseWorkspaceName: true,
          explanationCode: 'contracting-business-identity',
        },
        legalAddress: {
          confirmationRequired: true,
          explanationCode: 'contracting-business-identity',
        },
      },
      additionalSensitiveInformation: enabledServiceRequiredInformation,
    },
  });
});
test('does not request additional sensitive information without an explanation', async () => {
  const reader: WorkspaceProfileReader = {
    getForOrganization: async () => ok({
      ...profile,
      enabledServiceRequiredInformation: [{ field: 'service-specific detail', explanation: '' }],
    }),
  };
  const result = await prepareContractorOnboarding(context, reader);

  assert.deepEqual(result, { ok: false, error: { code: 'internal' } });
});


test('does not prepare contractor onboarding for an administrator without permission', async () => {
  let workspaceRead = false;
  const reader: WorkspaceProfileReader = {
    getForOrganization: async () => {
      workspaceRead = true;
      return err({ code: 'not_found' });
    },
  };
  const unauthorizedContext: ExecutionContext = {
    ...context,
    principal: { ...context.principal, permissions: [] },
  };
  const result = await prepareContractorOnboarding(unauthorizedContext, reader);

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(workspaceRead, false);
});
