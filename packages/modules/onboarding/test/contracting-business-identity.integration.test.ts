import { strict as assert } from 'node:assert';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { Pool } from 'pg';
import { migrateModule } from '@wyatt/db/migrate';
import { onboardingMigrations } from '../src/migrations.js';
import { organizationMigrations } from '@wyatt/organization/migrations';
import { workforceMigrations } from '@wyatt/workforce/migrations';

function requiredDatabaseUrl(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is required to run the contracting business identity isolation integration test`);
  return value;
}

const ownerUrl = requiredDatabaseUrl('DATABASE_OWNER_URL');
const appUrl = requiredDatabaseUrl('DATABASE_APP_URL');

test('Postgres stores contracting business identity only within the active organization', async () => {
  await migrateModule(ownerUrl, 'organization', organizationMigrations);
  await migrateModule(ownerUrl, 'workforce', workforceMigrations);
  await migrateModule(ownerUrl, 'onboarding', onboardingMigrations);
  const owner = new Pool({ connectionString: ownerUrl });
  const app = new Pool({ connectionString: appUrl });
  const organizationA = randomUUID();
  const organizationB = randomUUID();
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
      WHERE n.nspname='onboarding' AND c.relname='contracting_business_identities' AND c.relkind='r'`);
    workspaceTableExists = catalog.rowCount === 1;
    assert.equal(workspaceTableExists, true, 'the contracting business identity table must be provisioned');
    assert.equal(catalog.rows[0]?.relrowsecurity, true);
    assert.equal(catalog.rows[0]?.relforcerowsecurity, true);
    assert.equal(catalog.rows[0]?.has_policy, true);
    assert.equal(catalog.rows[0]?.first_primary_key_column, 'organization_id');
    assert.notEqual(catalog.rows[0]?.owner, 'wyatt_app');

    for (const [organizationId, name, creatorId, legalName] of [
      [organizationA, 'People Operations A', 'creator-a', 'Pine & Alder Studio'],
      [organizationB, 'People Operations B', 'creator-b', 'Cedar & Finch LLC'],
    ] as const) {
      const client = await app.connect();
      try {
        await client.query('BEGIN');
        await client.query("SELECT set_config('app.organization_id', $1, true)", [organizationId]);
        await client.query(`INSERT INTO organization.workspaces
          (organization_id, name, primary_operating_jurisdiction, created_by_principal_id)
          VALUES ($1, $2, $3, $4)`, [organizationId, name, 'United States', creatorId]);
        await client.query(`INSERT INTO onboarding.contracting_business_identities
          (organization_id, legal_name, business_address, confirmed_by_principal_id, confirmed_at)
          VALUES ($1, $2, $3, $4, $5)`, [organizationId, legalName, '17 Example Way, Denver, CO 80202', creatorId, new Date('2026-01-01T00:00:00.000Z')]);
        await client.query('COMMIT');
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
    }

    const unset = await app.query('SELECT organization_id FROM onboarding.contracting_business_identities');
    assert.equal(unset.rowCount, 0, 'identity records must be hidden without an organization context');

    const client = await app.connect();
    try {
      await client.query('BEGIN');
      await client.query("SELECT set_config('app.organization_id', $1, true)", [organizationA]);
      const visible = await client.query<{ organization_id: string; legal_name: string }>(
        'SELECT organization_id, legal_name FROM onboarding.contracting_business_identities ORDER BY organization_id',
      );
      assert.deepEqual(visible.rows, [{ organization_id: organizationA, legal_name: 'Pine & Alder Studio' }]);

      const crossOrganizationUpdate = await client.query(
        `UPDATE onboarding.contracting_business_identities
         SET legal_name = $2
         WHERE organization_id = $1
         RETURNING organization_id`,
        [organizationB, 'Unauthorized change'],
      );
      assert.equal(crossOrganizationUpdate.rowCount, 0, 'an organization context cannot alter another contracting identity');
      await assert.rejects(
        client.query(`INSERT INTO onboarding.contracting_business_identities
          (organization_id, legal_name, business_address, confirmed_by_principal_id, confirmed_at)
          VALUES ($1, $2, $3, $4, $5)`, [organizationB, 'Unauthorized identity', '1 Example Way', 'attacker', new Date()]),
        (error: { code?: string }) => error.code === '42501',
        'one organization context must not create another organization identity',
      );
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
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
