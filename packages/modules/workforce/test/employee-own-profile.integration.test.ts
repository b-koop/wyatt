import { strict as assert } from 'node:assert';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { createDatabase, withOrganization } from '@wyatt/db';
import type { ExecutionContext, OrganizationId, PrincipalId } from '@wyatt/kernel';
import { migrateModule } from '@wyatt/db/migrate';
import {
  LINK_EMPLOYEE_PROFILE_ACCOUNT_PERMISSION,
  linkEmployeeProfileAccount,
} from '../src/application/link-employee-profile-account.js';
import { getOwnEmployeeProfile } from '../src/application/get-own-employee-profile.js';
import { workforceMigrations } from '../src/migrations.js';
import { PostgresEmployeeProfileRepository } from '../src/infrastructure/postgres-employee-profile-repository.js';
import { PostgresEmployeeProfileAccountRepository } from '../src/infrastructure/postgres-employee-profile-account-repository.js';

const ownerUrl = process.env.DATABASE_OWNER_URL;
const appUrl = process.env.DATABASE_APP_URL;
if (!ownerUrl || !appUrl) throw new Error('DATABASE_OWNER_URL and DATABASE_APP_URL are required for workforce own-profile integration tests');

test('Postgres limits employee self-profile reads to a linked account in the active organization and omits internal identifiers', async () => {
  await migrateModule(ownerUrl, 'workforce', workforceMigrations);
  const owner = createDatabase(ownerUrl);
  const app = createDatabase(appUrl);
  const organizationA = randomUUID() as OrganizationId;
  const organizationB = randomUUID() as OrganizationId;
  const profileA = randomUUID();
  const profileB = randomUUID();
  const employeePrincipalId = `wyatt-${randomUUID()}` as PrincipalId;
  const administratorPrincipalId = `wyatt-admin-${randomUUID()}` as PrincipalId;
  const now = new Date('2026-03-01T09:30:00.000Z');
  const employeeContext = (organizationId: OrganizationId): ExecutionContext => ({
    organizationId,
    principal: { id: employeePrincipalId, kind: 'user', permissions: [] },
    now,
  });
  const profileValues = (organizationId: OrganizationId, id: string, role: string) => [
    organizationId, id, `person-${randomUUID()}`, role, `manager-${randomUUID()}`,
    'Toronto, Ontario', 'employee', 'Human Resources Specialist', 'Workforce Operations Lead',
  ];

  try {
    await withOrganization(owner, { organizationId: organizationA }, async (_transaction, client) => {
      await client.query(
        'INSERT INTO workforce.employee_profiles (organization_id,id,person_id,role,manager_id,work_location,engagement_category,occupation,job_title) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)',
        profileValues(organizationA, profileA, 'People Operations Manager'),
      );
    });
    await withOrganization(owner, { organizationId: organizationB }, async (_transaction, client) => {
      await client.query(
        'INSERT INTO workforce.employee_profiles (organization_id,id,person_id,role,manager_id,work_location,engagement_category,occupation,job_title) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)',
        profileValues(organizationB, profileB, 'Finance Manager'),
      );
    });
    const administratorContext: ExecutionContext = {
      organizationId: organizationA,
      principal: {
        id: administratorPrincipalId,
        kind: 'user',
        permissions: [LINK_EMPLOYEE_PROFILE_ACCOUNT_PERMISSION],
      },
      now,
    };
    const accountLink = await withOrganization(app, administratorContext, (transaction) =>
      linkEmployeeProfileAccount(administratorContext, {
        employeeProfileId: profileA,
        employeePrincipalId,
      }, new PostgresEmployeeProfileAccountRepository(transaction)),
    );
    assert.deepEqual(accountLink, {
      ok: true,
      value: {
        organizationId: organizationA,
        employeeProfileId: profileA,
        employeePrincipalId,
        linkedByPrincipalId: administratorPrincipalId,
        linkedAt: now,
      },
    });

    const ownProfile = await withOrganization(app, employeeContext(organizationA), (transaction) =>
      getOwnEmployeeProfile(employeeContext(organizationA), new PostgresEmployeeProfileRepository(transaction)),
    );
    assert.deepEqual(ownProfile, {
      ok: true,
      value: {
        role: 'People Operations Manager',
        workLocation: 'Toronto, Ontario',
        engagementCategory: 'employee',
        occupation: 'Human Resources Specialist',
        jobTitle: 'Workforce Operations Lead',
      },
    });
    if (ownProfile.ok) {
      assert.deepEqual(Object.keys(ownProfile.value).sort(), [
        'engagementCategory',
        'jobTitle',
        'occupation',
        'role',
        'workLocation',
      ]);
    }

    const otherOrganizationProfile = await withOrganization(app, employeeContext(organizationB), (transaction) =>
      getOwnEmployeeProfile(employeeContext(organizationB), new PostgresEmployeeProfileRepository(transaction)),
    );
    assert.deepEqual(otherOrganizationProfile, { ok: false, error: { code: 'not_found' } });
  } finally {
    for (const organizationId of [organizationA, organizationB]) {
      await withOrganization(owner, { organizationId }, async (_transaction, client) => {
        await client.query('DELETE FROM workforce.employee_profile_account_links WHERE organization_id=$1', [organizationId]);
        await client.query('DELETE FROM workforce.employee_profiles WHERE organization_id=$1', [organizationId]);
      });
    }
    await Promise.all([owner.close(), app.close()]);
  }
});
