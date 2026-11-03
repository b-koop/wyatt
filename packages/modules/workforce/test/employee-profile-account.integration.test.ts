import { strict as assert } from 'node:assert';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { createDatabase, withOrganization } from '@wyatt/db';
import type { OrganizationId, PrincipalId } from '@wyatt/kernel';
import { migrateModule } from '@wyatt/db/migrate';
import { workforceMigrations } from '../src/migrations.js';
import { PostgresEmployeeProfileAccountRepository } from '../src/infrastructure/postgres-employee-profile-account-repository.js';

const ownerUrl = process.env.DATABASE_OWNER_URL;
const appUrl = process.env.DATABASE_APP_URL;
if (!ownerUrl || !appUrl) throw new Error('DATABASE_OWNER_URL and DATABASE_APP_URL are required for workforce account-link integration tests');

test('workforce account links are append-only, organization-scoped, and reject duplicate mappings', async () => {
  await migrateModule(ownerUrl, 'workforce', workforceMigrations);
  const owner = createDatabase(ownerUrl);
  const app = createDatabase(appUrl);
  const organizationA = randomUUID() as OrganizationId;
  const organizationB = randomUUID() as OrganizationId;
  const profileA = randomUUID();
  const secondProfileA = randomUUID();
  const profileB = randomUUID();
  const principalId = `wyatt-${randomUUID()}` as PrincipalId;
  const administratorId = `wyatt-admin-${randomUUID()}` as PrincipalId;
  const linkedAt = new Date('2026-03-01T09:30:00.000Z');
  const contextA = { organizationId: organizationA };
  const contextB = { organizationId: organizationB };
  const profileValues = (organizationId: OrganizationId, profileId: string) => [
    organizationId, profileId, `person-${randomUUID()}`, 'Employee', `manager-${randomUUID()}`,
    'Toronto, Ontario', 'employee', 'Human Resources Specialist', 'People Operations Partner',
  ];

  try {
    const role = await app.pool.query<{
      current_user: string;
      rolsuper: boolean;
      rolbypassrls: boolean;
      can_update: boolean;
      can_delete: boolean;
    }>(
      "SELECT current_user, (SELECT rolsuper FROM pg_roles WHERE rolname=current_user) AS rolsuper, (SELECT rolbypassrls FROM pg_roles WHERE rolname=current_user) AS rolbypassrls, has_table_privilege(current_user, 'workforce.employee_profile_account_links', 'UPDATE') AS can_update, has_table_privilege(current_user, 'workforce.employee_profile_account_links', 'DELETE') AS can_delete",
    );
    assert.equal(role.rows[0]?.current_user, 'wyatt_app');
    assert.equal(role.rows[0]?.rolsuper, false);
    assert.equal(role.rows[0]?.rolbypassrls, false);
    assert.equal(role.rows[0]?.can_update, false);
    assert.equal(role.rows[0]?.can_delete, false);

    const policies = await owner.pool.query<{ relrowsecurity: boolean; relforcerowsecurity: boolean }>(
      "SELECT relrowsecurity, relforcerowsecurity FROM pg_class WHERE oid='workforce.employee_profile_account_links'::regclass",
    );
    assert.deepEqual(policies.rows[0], { relrowsecurity: true, relforcerowsecurity: true });

    await withOrganization(owner, contextA, async (_transaction, client) => {
      await client.query(
        'INSERT INTO workforce.employee_profiles (organization_id,id,person_id,role,manager_id,work_location,engagement_category,occupation,job_title) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)',
        profileValues(organizationA, profileA),
      );
      await client.query(
        'INSERT INTO workforce.employee_profiles (organization_id,id,person_id,role,manager_id,work_location,engagement_category,occupation,job_title) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)',
        profileValues(organizationA, secondProfileA),
      );
    });
    await withOrganization(owner, contextB, async (_transaction, client) => {
      await client.query(
        'INSERT INTO workforce.employee_profiles (organization_id,id,person_id,role,manager_id,work_location,engagement_category,occupation,job_title) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)',
        profileValues(organizationB, profileB),
      );
    });

    const inserted = await withOrganization(app, contextA, (transaction) =>
      new PostgresEmployeeProfileAccountRepository(transaction).link({
        organizationId: organizationA,
        employeeProfileId: profileA,
        employeePrincipalId: principalId,
        linkedByPrincipalId: administratorId,
        linkedAt,
      }),
    );
    assert.deepEqual(inserted, {
      status: 'linked',
      value: {
        organizationId: organizationA,
        employeeProfileId: profileA,
        employeePrincipalId: principalId,
        linkedByPrincipalId: administratorId,
        linkedAt,
      },
    });

    const sameProfile = await withOrganization(app, contextA, (transaction) =>
      new PostgresEmployeeProfileAccountRepository(transaction).link({
        organizationId: organizationA,
        employeeProfileId: profileA,
        employeePrincipalId: principalId,
        linkedByPrincipalId: administratorId,
        linkedAt,
      }),
    );
    const sameAccount = await withOrganization(app, contextA, (transaction) =>
      new PostgresEmployeeProfileAccountRepository(transaction).link({
        organizationId: organizationA,
        employeeProfileId: secondProfileA,
        employeePrincipalId: principalId,
        linkedByPrincipalId: administratorId,
        linkedAt,
      }),
    );
    const crossOrganizationProfile = await withOrganization(app, contextA, (transaction) =>
      new PostgresEmployeeProfileAccountRepository(transaction).link({
        organizationId: organizationA,
        employeeProfileId: profileB,
        employeePrincipalId: `wyatt-${randomUUID()}` as PrincipalId,
        linkedByPrincipalId: administratorId,
        linkedAt,
      }),
    );
    assert.deepEqual(sameProfile, { status: 'conflict' });
    assert.deepEqual(sameAccount, { status: 'conflict' });
    assert.deepEqual(crossOrganizationProfile, { status: 'profile_not_found' });

    const visibleLinks = await withOrganization(app, contextA, async (_transaction, client) => {
      const result = await client.query<{ employee_profile_id: string }>(
        'SELECT employee_profile_id FROM workforce.employee_profile_account_links ORDER BY employee_profile_id',
      );
      return result.rows.map(({ employee_profile_id }) => employee_profile_id);
    });
    assert.deepEqual(visibleLinks, [profileA]);
    await assert.rejects(
      withOrganization(app, contextA, async (_transaction, client) => client.query(
        'INSERT INTO workforce.employee_profile_account_links (organization_id,employee_profile_id,employee_principal_id,linked_by_principal_id,linked_at) VALUES ($1,$2,$3,$4,$5)',
        [organizationB, profileB, `wyatt-${randomUUID()}`, administratorId, linkedAt],
      )),
      (error: { code?: string }) => error.code === '42501',
    );
    await assert.rejects(
      withOrganization(app, contextA, async (_transaction, client) => client.query(
        'UPDATE workforce.employee_profile_account_links SET linked_at=$1 WHERE organization_id=$2 AND employee_profile_id=$3',
        [new Date(), organizationA, profileA],
      )),
      (error: { code?: string }) => error.code === '42501',
    );
    await assert.rejects(
      withOrganization(app, contextA, async (_transaction, client) => client.query(
        'DELETE FROM workforce.employee_profile_account_links WHERE organization_id=$1 AND employee_profile_id=$2',
        [organizationA, profileA],
      )),
      (error: { code?: string }) => error.code === '42501',
    );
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
