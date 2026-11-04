import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { Database } from '@wyatt/db';
import type { ExecutionContext, Principal, Result } from '@wyatt/kernel';
import type { ContractorOnboardingPreparation, WorkspaceProfileReader } from '@wyatt/onboarding';
import { createWyattApplication } from '../src/index.js';

function databaseAdapter(): Database {
  const client = {
    async query() {
      return { rows: [], rowCount: 0 };
    },
    release() {},
  };
  return { pool: { async connect() { return client; } } } as unknown as Database;
}

test('createWyattApplication uses its injected workspace profile reader for onboarding preparation', async () => {
  const profileName = 'Northstar Field Services LLC';
  const workspaceProfiles: WorkspaceProfileReader = {
    async getForOrganization() {
      return {
        ok: true,
        value: {
          name: profileName,
          country: 'US',
          contractorSignupApproved: true,
          enabledServiceRequiredInformation: [],
        },
      };
    },
  };
  const wyatt = createWyattApplication({
    database: databaseAdapter(),
    organizationBaseDomain: 'example.test',
    workspaceProfiles,
  });
  const context: ExecutionContext = {
    organizationId: 'organization-a' as ExecutionContext['organizationId'],
    principal: {
      id: 'contractor-a' as Principal['id'],
      kind: 'user',
      permissions: ['onboarding.contractor.prepare'],
    },
    now: new Date('2026-11-04T12:00:00.000Z'),
  };

  const onboardingOperations = wyatt.modules.onboarding as unknown as {
    prepareContractorOnboarding: (context: ExecutionContext, input: unknown) => Promise<Result<ContractorOnboardingPreparation>>;
  };
  const result = await onboardingOperations.prepareContractorOnboarding(context, {});

  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.value.businessIdentityConfirmation.legalName.suggestedValue, profileName);
  }
});
