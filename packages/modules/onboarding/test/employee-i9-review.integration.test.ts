import { strict as assert } from 'node:assert';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { Pool } from 'pg';
import { migrateModule } from '@wyatt/db/migrate';
import { organizationMigrations } from '@wyatt/organization/migrations';
import { workforceMigrations } from '@wyatt/workforce/migrations';
import { onboardingMigrations } from '../src/migrations.js';

function requiredDatabaseUrl(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is required to run the Form I-9 organization-isolation integration test`);
  return value;
}

const ownerUrl = requiredDatabaseUrl('DATABASE_OWNER_URL');
const appUrl = requiredDatabaseUrl('DATABASE_APP_URL');

test('Postgres links Form I-9 review records to workforce profiles under forced organization RLS', async () => {
  await migrateModule(ownerUrl, 'organization', organizationMigrations);
  await migrateModule(ownerUrl, 'workforce', workforceMigrations);
  await migrateModule(ownerUrl, 'onboarding', onboardingMigrations);
  const owner = new Pool({ connectionString: ownerUrl });
  const app = new Pool({ connectionString: appUrl });
  const organizationA = randomUUID();
  const organizationB = randomUUID();
  const profileA = randomUUID();
  const profileB = randomUUID();
  let workspaceTableExists = false;

  try {
    const role = await app.query<{ current_user: string; rolsuper: boolean; rolbypassrls: boolean }>(`SELECT current_user,
      (SELECT rolsuper FROM pg_roles WHERE rolname=current_user) AS rolsuper,
      (SELECT rolbypassrls FROM pg_roles WHERE rolname=current_user) AS rolbypassrls`);
    assert.deepEqual(role.rows[0], { current_user: 'wyatt_app', rolsuper: false, rolbypassrls: false });

    const catalog = await owner.query<{
      relrowsecurity: boolean;
      relforcerowsecurity: boolean;
      owner: string;
      has_policy: boolean;
      first_primary_key_column: string | null;
    }>(`SELECT c.relrowsecurity, c.relforcerowsecurity, r.rolname AS owner,
      EXISTS (SELECT 1 FROM pg_policies p WHERE p.schemaname=n.nspname AND p.tablename=c.relname) AS has_policy,
      (SELECT a.attname FROM pg_index i
        JOIN LATERAL unnest(i.indkey) WITH ORDINALITY k(attnum,ord) ON true
        JOIN pg_attribute a ON a.attrelid=c.oid AND a.attnum=k.attnum
        WHERE i.indrelid=c.oid AND i.indisprimary ORDER BY k.ord LIMIT 1) AS first_primary_key_column
      FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace JOIN pg_roles r ON r.oid=c.relowner
      WHERE n.nspname='onboarding' AND c.relname='employee_i9_reviews' AND c.relkind='r'`);
    workspaceTableExists = catalog.rowCount === 1;
    assert.equal(workspaceTableExists, true, 'the employee I-9 review table must be provisioned');
    assert.equal(catalog.rows[0]?.relrowsecurity, true);
    assert.equal(catalog.rows[0]?.relforcerowsecurity, true);
    assert.equal(catalog.rows[0]?.has_policy, true);
    assert.equal(catalog.rows[0]?.first_primary_key_column, 'organization_id');
    assert.notEqual(catalog.rows[0]?.owner, 'wyatt_app');

    for (const [organizationId, profileId, name, creatorId] of [
      [organizationA, profileA, 'People Operations A', 'creator-a'],
      [organizationB, profileB, 'People Operations B', 'creator-b'],
    ] as const) {
      const client = await app.connect();
      try {
        await client.query('BEGIN');
        await client.query("SELECT set_config('app.organization_id', $1, true)", [organizationId]);
        await client.query(`INSERT INTO organization.workspaces
          (organization_id, name, primary_operating_jurisdiction, created_by_principal_id)
          VALUES ($1, $2, $3, $4)`, [organizationId, name, 'United States', creatorId]);
        await client.query(`INSERT INTO workforce.employee_profiles
          (organization_id, id, person_id, role, manager_id, engagement_category, occupation, job_title)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`, [organizationId, profileId, `person-${creatorId}`, 'People Operations Manager', 'manager-a', 'employee', 'Human Resources Specialist', 'Workforce Operations Lead']);
        await client.query(`INSERT INTO onboarding.employee_i9_reviews
          (organization_id, employee_profile_id, form_i9_applies, first_work_date, expected_last_work_date,
           section2_status, section2_completed_at, recorded_by_principal_id, recorded_at)
          VALUES ($1, $2, true, '2026-02-02', '2026-02-06', 'pending', NULL, $3, '2026-02-02T12:00:00Z')`, [organizationId, profileId, creatorId]);
        await client.query('COMMIT');
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
    }

    const withoutOrganization = await app.query('SELECT organization_id FROM onboarding.employee_i9_reviews');
    assert.equal(withoutOrganization.rowCount, 0, 'Form I-9 reviews must be hidden without an organization context');

    const client = await app.connect();
    try {
      await client.query('BEGIN');
      await client.query("SELECT set_config('app.organization_id', $1, true)", [organizationA]);
      const visible = await client.query<{ organization_id: string; employee_profile_id: string }>(
        'SELECT organization_id, employee_profile_id FROM onboarding.employee_i9_reviews ORDER BY organization_id',
      );
      assert.deepEqual(visible.rows, [{ organization_id: organizationA, employee_profile_id: profileA }]);

      const crossOrganizationUpdate = await client.query(
        `UPDATE onboarding.employee_i9_reviews
         SET first_work_date = '2026-02-03'
         WHERE organization_id = $1
         RETURNING organization_id`,
        [organizationB],
      );
      assert.equal(crossOrganizationUpdate.rowCount, 0, 'an organization context cannot alter another employee I-9 review');

      await assert.rejects(
        client.query(`INSERT INTO onboarding.employee_i9_reviews
          (organization_id, employee_profile_id, form_i9_applies, first_work_date, expected_last_work_date,
           section2_status, section2_completed_at, recorded_by_principal_id, recorded_at)
          VALUES ($1, $2, true, '2026-02-02', '2026-02-06', 'pending', NULL, 'attacker', '2026-02-02T12:00:00Z')`,
        [organizationB, profileB]),
        (error: { code?: string }) => error.code === '42501',
        'one organization context must not create another organization I-9 review',
      );
      await client.query('ROLLBACK');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }

    const linkClient = await app.connect();
    try {
      await linkClient.query('BEGIN');
      await linkClient.query("SELECT set_config('app.organization_id', $1, true)", [organizationA]);
      await assert.rejects(
        linkClient.query(`INSERT INTO onboarding.employee_i9_reviews
          (organization_id, employee_profile_id, form_i9_applies, first_work_date, expected_last_work_date,
           section2_status, section2_completed_at, recorded_by_principal_id, recorded_at)
          VALUES ($1, $2, true, '2026-02-02', '2026-02-06', 'pending', NULL, 'admin-a', '2026-02-02T12:00:00Z')`,
        [organizationA, profileB]),
        (error: { code?: string }) => error.code === '23503',
        'an I-9 review cannot link an employee profile from another organization',
      );
      await linkClient.query('ROLLBACK');
    } catch (error) {
      await linkClient.query('ROLLBACK');
      throw error;
    } finally {
      linkClient.release();
    }
  } finally {
    if (workspaceTableExists) {
      for (const organizationId of [organizationA, organizationB]) {
        const client = await owner.connect();
        try {
          await client.query('BEGIN');
          await client.query("SELECT set_config('app.organization_id', $1, true)", [organizationId]);
          await client.query('DELETE FROM organization.workspaces WHERE organization_id=$1', [organizationId]);
          await client.query('COMMIT');
        } finally {
          client.release();
        }
      }
    }
    await Promise.all([owner.end(), app.end()]);
  }
});
