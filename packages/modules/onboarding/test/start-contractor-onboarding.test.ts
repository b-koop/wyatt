import { strict as assert } from 'node:assert';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { migrateModule } from '@wyatt/db/migrate';
import { organizationMigrations } from '@wyatt/organization/migrations';
import { workforceMigrations } from '@wyatt/workforce/migrations';
import { onboardingMigrations } from '../src/migrations.js';
import { createOnboardingModule } from '../src/index.ts';
import type { ExecutionContext } from '@wyatt/kernel';

function requiredDatabaseUrl(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is required to run the contractor onboarding start integration test`);
  return value;
}

const ownerUrl = requiredDatabaseUrl('DATABASE_OWNER_URL');
const appUrl = requiredDatabaseUrl('DATABASE_APP_URL');

test('an authorized contractor starts onboarding with a persisted pending record in their organization', async () => {
  await migrateModule(ownerUrl, 'organization', organizationMigrations);
  await migrateModule(ownerUrl, 'workforce', workforceMigrations);
  await migrateModule(ownerUrl, 'onboarding', onboardingMigrations);
  const owner = new Pool({ connectionString: ownerUrl });
  const app = new Pool({ connectionString: appUrl });
  const organizationId = randomUUID() as ExecutionContext['organizationId'];
  const administratorId = `administrator-${randomUUID()}` as ExecutionContext['principal']['id'];
  const contractorId = `contractor-${randomUUID()}` as ExecutionContext['principal']['id'];
  const now = new Date('2026-11-04T12:00:00.000Z');

  const administratorContext: ExecutionContext = {
    organizationId,
    principal: { id: administratorId, kind: 'user', permissions: ['onboarding.manage'] },
    now,
  };
  const contractorContext: ExecutionContext = {
    organizationId,
    principal: { id: contractorId, kind: 'user', permissions: ['onboarding.start'] },
    now,
  };


  try {
    const client = await app.connect();
    try {
      await client.query('BEGIN');
      await client.query("SELECT set_config('app.organization_id', $1, true)", [organizationId]);
      await client.query(`INSERT INTO organization.workspaces
        (organization_id, name, primary_operating_jurisdiction, created_by_principal_id)
        VALUES ($1, $2, $3, $4)`, [organizationId, 'Onboarding test', 'United States', administratorId]);
      const transaction = drizzle(client);
      const configuredTasks = [{
        name: 'Complete service setup',
        purpose: 'Prepare the configured service workspace',
        responsibleOwner: 'organization',
        initialStatus: 'pending',
      }];
      const profile = {
        name: 'Onboarding test',
        country: 'US',
        contractorSignupApproved: true,
        enabledServiceRequiredInformation: [],
        onboardingTasks: configuredTasks,
      };
      const onboarding = createOnboardingModule({
        workspaceAdministrator: { isInitialAdministrator: async (context) => context.principal.id === administratorId },
        workspaceProfiles: {
          getForOrganization: async () => ({ ok: true, value: profile }),
        },
      });
      const identity = await onboarding.operations.recordContractingBusinessIdentity(administratorContext, {
        legalName: 'Pine & Alder Studio',
        businessAddress: '17 Example Way, Denver, CO 80202',
      }, { transaction });
      assert.equal(identity.ok, true);

      const result = await onboarding.operations.startContractorOnboarding(contractorContext, {
        workState: 'California',
        startDate: '2026-11-16',
      }, { transaction });
      assert.ok(result.ok);
      assert.deepEqual('tasks' in result.value ? result.value.tasks : undefined, configuredTasks);
      const persisted = await client.query<{ organization_id: string; contractor_principal_id: string; work_state: string; start_date: string; status: string }>(
        `SELECT organization_id, contractor_principal_id, work_state, start_date::text AS start_date, status
         FROM onboarding.contractor_onboardings WHERE organization_id = $1`, [organizationId],
      );
      assert.deepEqual(persisted.rows, [{
        organization_id: organizationId,
        contractor_principal_id: contractorId,
        work_state: 'California',
        start_date: '2026-11-16',
        status: 'pending',
      }]);
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  } finally {
    const cleanup = await owner.connect();
    try {
      await cleanup.query('BEGIN');
      await cleanup.query("SELECT set_config('app.organization_id', $1, true)", [organizationId]);
      await cleanup.query('DELETE FROM organization.workspaces WHERE organization_id=$1', [organizationId]);
      await cleanup.query('COMMIT');
    } finally {
      cleanup.release();
    }
    await Promise.all([owner.end(), app.end()]);
  }
});
