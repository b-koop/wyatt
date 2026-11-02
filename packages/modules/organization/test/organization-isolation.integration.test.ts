import { strict as assert } from 'node:assert';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { Pool } from 'pg';
import { migrateModule } from '@wyatt/db/migrate';
import { organizationMigrations } from '../src/migrations.js';

function requiredDatabaseUrl(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is required to run the organization isolation integration test`);
  return value;
}

const ownerUrl = requiredDatabaseUrl('DATABASE_OWNER_URL');
const appUrl = requiredDatabaseUrl('DATABASE_APP_URL');

test('Postgres organization settings persist invitation expiry only within the active organization', async () => {
  await migrateModule(ownerUrl, 'organization', organizationMigrations);
  const owner = new Pool({ connectionString: ownerUrl });
  const app = new Pool({ connectionString: appUrl });
  const workspaceA = randomUUID();
  const workspaceB = randomUUID();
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
      WHERE n.nspname='organization' AND c.relname='workspaces' AND c.relkind='r'`);
    workspaceTableExists = catalog.rowCount === 1;
    assert.equal(workspaceTableExists, true, 'the organization workspace table must be provisioned');
    assert.equal(catalog.rows[0]?.relrowsecurity, true);
    assert.equal(catalog.rows[0]?.relforcerowsecurity, true);
    assert.equal(catalog.rows[0]?.has_policy, true);
    assert.equal(catalog.rows[0]?.first_primary_key_column, 'organization_id');
    assert.notEqual(catalog.rows[0]?.owner, 'wyatt_app');

    for (const [organizationId, name, creatorId] of [
      [workspaceA, 'Harbor Works A', 'creator-a'],
      [workspaceB, 'Harbor Works B', 'creator-b'],
    ] as const) {
      const client = await app.connect();
      try {
        await client.query('BEGIN');
        await client.query("SELECT set_config('app.organization_id', $1, true)", [organizationId]);
        await client.query(`INSERT INTO organization.workspaces
          (organization_id, name, primary_operating_jurisdiction, created_by_principal_id)
          VALUES ($1, $2, $3, $4)`, [organizationId, name, 'Ontario, Canada', creatorId]);
        await client.query('COMMIT');
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
    }

    const unset = await app.query('SELECT organization_id FROM organization.workspaces');
    assert.equal(unset.rowCount, 0, 'workspace data must be hidden without an organization context');

    const client = await app.connect();
    try {
      await client.query('BEGIN');
      await client.query("SELECT set_config('app.organization_id', $1, true)", [workspaceA]);
      const visible = await client.query<{ organization_id: string; name: string; created_by_principal_id: string }>(
        'SELECT organization_id, name, created_by_principal_id FROM organization.workspaces ORDER BY organization_id',
      );
      assert.deepEqual(visible.rows, [{ organization_id: workspaceA, name: 'Harbor Works A', created_by_principal_id: 'creator-a' }]);

      const configuredExpiry = await client.query<{ contractor_invitation_expiry_days: number }>(
        `UPDATE organization.workspaces
         SET contractor_invitation_expiry_days = $2
         WHERE organization_id = $1
         RETURNING contractor_invitation_expiry_days`,
        [workspaceA, 30],
      );
      assert.deepEqual(configuredExpiry.rows, [{ contractor_invitation_expiry_days: 30 }]);
      const crossOrganizationExpiryUpdate = await client.query(
        `UPDATE organization.workspaces
         SET contractor_invitation_expiry_days = $2
         WHERE organization_id = $1
         RETURNING organization_id`,
        [workspaceB, 60],
      );
      assert.equal(crossOrganizationExpiryUpdate.rowCount, 0, 'an organization context cannot alter another workspace policy');
      await assert.rejects(
        client.query(`INSERT INTO organization.workspaces
          (organization_id, name, primary_operating_jurisdiction, created_by_principal_id)
          VALUES ($1, $2, $3, $4)`, [randomUUID(), 'Unauthorized workspace', 'Ontario, Canada', 'attacker']),
        (error: { code?: string }) => error.code === '42501',
        'one workspace context must not create a row for another organization',
      );
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }

    const workspaceBPolicy = await app.connect();
    try {
      await workspaceBPolicy.query('BEGIN');
      await workspaceBPolicy.query("SELECT set_config('app.organization_id', $1, true)", [workspaceB]);
      const policy = await workspaceBPolicy.query<{ contractor_invitation_expiry_days: number | null }>(
        'SELECT contractor_invitation_expiry_days FROM organization.workspaces WHERE organization_id = $1',
        [workspaceB],
      );
      assert.deepEqual(policy.rows, [{ contractor_invitation_expiry_days: null }]);
      await workspaceBPolicy.query('COMMIT');
    } catch (error) {
      await workspaceBPolicy.query('ROLLBACK');
      throw error;
    } finally {
      workspaceBPolicy.release();
    }

    const invalidWorkspace = randomUUID();
    const invalid = await app.connect();
    try {
      await invalid.query('BEGIN');
      await invalid.query("SELECT set_config('app.organization_id', $1, true)", [invalidWorkspace]);
      await assert.rejects(
        invalid.query(`INSERT INTO organization.workspaces
          (organization_id, name, primary_operating_jurisdiction, created_by_principal_id)
          VALUES ($1, $2, $3, $4)`, [invalidWorkspace, '   ', 'Ontario, Canada', 'creator-invalid']),
        (error: { code?: string }) => error.code === '23514',
        'invalid workspace input must fail before a workspace/creator row is committed',
      );
      await invalid.query('ROLLBACK');
    } finally {
      invalid.release();
    }
    const invalidRow = await app.connect();
    try {
      await invalidRow.query('BEGIN');
      await invalidRow.query("SELECT set_config('app.organization_id', $1, true)", [invalidWorkspace]);
      const persisted = await invalidRow.query('SELECT organization_id FROM organization.workspaces');
      assert.equal(persisted.rowCount, 0, 'a rejected workspace must leave no partial creator or workspace record');
      await invalidRow.query('COMMIT');
    } catch (error) {
      await invalidRow.query('ROLLBACK');
      throw error;
    } finally {
      invalidRow.release();
    }
  } finally {
    if (workspaceTableExists) {
      for (const organizationId of [workspaceA, workspaceB]) {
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
