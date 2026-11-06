import { strict as assert } from 'node:assert';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { sql } from 'drizzle-orm';
import { createDatabase, withOrganization } from '@wyatt/db';
import { migrateModule } from '@wyatt/db/migrate';
import type { ExecutionContext, OrganizationId } from '@wyatt/kernel';
import {
  CREATE_EMPLOYEE_PROFILE_PERMISSION,
  createEmployeeProfile,
} from '../src/application/create-employee-profile.js';
import {
  listEmployeeProfileStatusHistory,
  recordEmployeeProfileStatusChange,
  READ_EMPLOYEE_PROFILE_STATUS_HISTORY_PERMISSION,
  RECORD_EMPLOYEE_PROFILE_STATUS_CHANGE_PERMISSION,
} from '../src/application/employee-profile-status-change.js';
import { workforceMigrations } from '../src/migrations.js';
import { PostgresEmployeeProfileRepository } from '../src/infrastructure/postgres-employee-profile-repository.js';
import { PostgresEmployeeProfileStatusRepository } from '../src/infrastructure/postgres-employee-profile-status-repository.js';

const ownerUrl = process.env.DATABASE_OWNER_URL;
const appUrl = process.env.DATABASE_APP_URL;
if (!ownerUrl || !appUrl) throw new Error('DATABASE_OWNER_URL and DATABASE_APP_URL are required for workforce status integration tests');

test('Postgres records employee status history under forced organization RLS and hides it from another organization', async () => {
  await migrateModule(ownerUrl, 'workforce', workforceMigrations);
  const owner = createDatabase(ownerUrl);
  const app = createDatabase(appUrl);
  const organizationA = randomUUID() as OrganizationId;
  const organizationB = randomUUID() as OrganizationId;
  const now = new Date('2026-03-01T09:30:00.000Z');
  const administratorContext: ExecutionContext = {
    organizationId: organizationA,
    principal: {
      id: `wyatt-admin-${randomUUID()}` as ExecutionContext['principal']['id'],
      kind: 'user',
      permissions: [CREATE_EMPLOYEE_PROFILE_PERMISSION],
    },
    now,
  };

  try {
    const createdProfile = await withOrganization(app, administratorContext, (transaction) =>
      createEmployeeProfile(administratorContext, {
        personId: `person-${randomUUID()}`,
        role: 'People Operations Manager',
        managerId: `manager-${randomUUID()}`,
        workLocation: 'Toronto, Ontario',
        engagementCategory: 'employee',
        occupation: 'Human Resources Specialist',
        jobTitle: 'Workforce Operations Lead',
      }, new PostgresEmployeeProfileRepository(transaction)),
    );
    if (!createdProfile.ok) throw new Error(`Employee profile creation failed: ${createdProfile.error.code}`);
    const profileId = createdProfile.value.id;

    const unauthorizedContext: ExecutionContext = {
      ...administratorContext,
      principal: { ...administratorContext.principal, permissions: [] },
    };
    const unauthorizedChange = await withOrganization(app, unauthorizedContext, (transaction) =>
      recordEmployeeProfileStatusChange(unauthorizedContext, {
        profileId,
        effectiveDate: '2026-02-01',
        status: 'ended',
      }, new PostgresEmployeeProfileStatusRepository(transaction)),
    );
    assert.deepEqual(unauthorizedChange, { ok: false, error: { code: 'forbidden' } });

    const changeContext: ExecutionContext = {
      ...administratorContext,
      principal: {
        ...administratorContext.principal,
        permissions: [RECORD_EMPLOYEE_PROFILE_STATUS_CHANGE_PERMISSION],
      },
    };
    const change = await withOrganization(app, changeContext, (transaction) =>
      recordEmployeeProfileStatusChange(changeContext, {
        profileId,
        effectiveDate: '2026-02-01',
        status: 'ended',
      }, new PostgresEmployeeProfileStatusRepository(transaction)),
    );
    if (!change.ok) throw new Error(`Employee status change failed: ${change.error.code}`);
    assert.deepEqual({
      previousStatus: change.value.previousStatus,
      status: change.value.status,
      effectiveDate: change.value.effectiveDate,
      recordedAt: change.value.recordedAt,
    }, {
      previousStatus: 'active',
      status: 'ended',
      effectiveDate: '2026-02-01',
      recordedAt: now,
    });

    const reviewerContext: ExecutionContext = {
      ...administratorContext,
      principal: {
        ...administratorContext.principal,
        permissions: [READ_EMPLOYEE_PROFILE_STATUS_HISTORY_PERMISSION],
      },
    };
    const history = await withOrganization(app, reviewerContext, (transaction) =>
      listEmployeeProfileStatusHistory(reviewerContext, profileId, new PostgresEmployeeProfileStatusRepository(transaction)),
    );
    assert.deepEqual(history, {
      ok: true,
      value: [{
        id: change.value.id,
        profileId,
        previousStatus: 'active',
        status: 'ended',
        effectiveDate: '2026-02-01',
        recordedAt: now,
      }],
    });

    const otherOrganizationContext: ExecutionContext = {
      ...administratorContext,
      organizationId: organizationB,
      principal: { ...administratorContext.principal, permissions: [] },
    };
    const hiddenHistory = await withOrganization(app, otherOrganizationContext, (transaction) =>
      transaction.execute<{ readonly id: string }>(sql`
        SELECT id
        FROM workforce.employee_profile_status_history
        WHERE profile_id = ${profileId}
      `),
    );
    assert.deepEqual(hiddenHistory.rows, []);

    const tableSecurity = await withOrganization(app, administratorContext, (transaction) =>
      transaction.execute<{
        readonly rowSecurity: boolean;
        readonly forceRowSecurity: boolean;
        readonly bypassRls: boolean;
        readonly superuser: boolean;
        readonly currentUser: string;
      }>(sql`
        SELECT
          c.relrowsecurity AS "rowSecurity",
          c.relforcerowsecurity AS "forceRowSecurity",
          r.rolbypassrls AS "bypassRls",
          r.rolsuper AS "superuser",
          current_user AS "currentUser"
        FROM pg_class AS c
        JOIN pg_namespace AS n ON n.oid = c.relnamespace
        JOIN pg_roles AS r ON r.rolname = current_user
        WHERE n.nspname = 'workforce' AND c.relname = 'employee_profile_status_history'
      `),
    );
    assert.deepEqual(tableSecurity.rows, [{
      rowSecurity: true,
      forceRowSecurity: true,
      bypassRls: false,
      superuser: false,
      currentUser: 'wyatt_app',
    }]);
  } finally {
    for (const organizationId of [organizationA, organizationB]) {
      await withOrganization(owner, { organizationId }, async (_transaction, client) => {
        await client.query('DELETE FROM workforce.employee_profile_status_history WHERE organization_id=$1', [organizationId]);
        await client.query('DELETE FROM workforce.employee_profiles WHERE organization_id=$1', [organizationId]);
      });
    }
    await Promise.all([owner.close(), app.close()]);
  }
});
