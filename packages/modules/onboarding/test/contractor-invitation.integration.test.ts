import { strict as assert } from 'node:assert';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { Pool, type PoolClient } from 'pg';
import { migrateModule } from '@wyatt/db/migrate';
import { onboardingMigrations } from '../src/migrations.js';
import { organizationMigrations } from '@wyatt/organization/migrations';
import { workforceMigrations } from '@wyatt/workforce/migrations';

function requiredDatabaseUrl(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is required to run the contractor invitation isolation integration test`);
  return value;
}

const ownerUrl = requiredDatabaseUrl('DATABASE_OWNER_URL');
const appUrl = requiredDatabaseUrl('DATABASE_APP_URL');

test('Postgres stores pending contractor invitations behind forced organization RLS', async () => {
  await migrateModule(ownerUrl, 'organization', organizationMigrations);
  await migrateModule(ownerUrl, 'workforce', workforceMigrations);
  await migrateModule(ownerUrl, 'onboarding', onboardingMigrations);
  const owner = new Pool({ connectionString: ownerUrl });
  const app = new Pool({ connectionString: appUrl });
  const organizationA = randomUUID();
  const organizationB = randomUUID();
  const invitationA = randomUUID();
  const invitationB = randomUUID();
  const issuedAt = new Date('2026-01-01T00:00:00.000Z');

  try {
    const appRole = await app.query<{ current_user: string; rolsuper: boolean; rolbypassrls: boolean; can_update: boolean; can_rotate_token: boolean }>(`
      SELECT current_user,
        (SELECT rolsuper FROM pg_roles WHERE rolname=current_user) AS rolsuper,
        (SELECT rolbypassrls FROM pg_roles WHERE rolname=current_user) AS rolbypassrls,
        has_table_privilege(current_user, 'onboarding.contractor_invitations', 'UPDATE') AS can_update,
        has_column_privilege(current_user, 'onboarding.contractor_invitations', 'token_hash', 'UPDATE') AS can_rotate_token
    `);
    assert.deepEqual(appRole.rows[0], { current_user: 'wyatt_app', rolsuper: false, rolbypassrls: false, can_update: false, can_rotate_token: true });

    const table = await owner.query<{ relrowsecurity: boolean; relforcerowsecurity: boolean; owner: string; policy_count: string }>(`
      SELECT c.relrowsecurity, c.relforcerowsecurity, pg_get_userbyid(c.relowner) AS owner,
        (SELECT count(*) FROM pg_policies p WHERE p.schemaname='onboarding' AND p.tablename='contractor_invitations') AS policy_count
      FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
      WHERE n.nspname='onboarding' AND c.relname='contractor_invitations' AND c.relkind='r'
    `);
    assert.equal(table.rowCount, 1);
    assert.equal(table.rows[0]?.relrowsecurity, true);
    assert.equal(table.rows[0]?.relforcerowsecurity, true);
    assert.notEqual(table.rows[0]?.owner, 'wyatt_app');
    assert.ok(Number(table.rows[0]?.policy_count) > 0);

    for (const [organizationId, invitationId, email] of [
      [organizationA, invitationA, 'riley.morgan@example.test'],
      [organizationB, invitationB, 'other.contractor@example.test'],
    ] as const) {
      await withOwnerOrganization(owner, organizationId, async (client) => {
        await client.query(
          `INSERT INTO organization.workspaces (organization_id, name, primary_operating_jurisdiction, created_by_principal_id)
           VALUES ($1, 'Invitation RLS test', 'United States', $2)`,
          [organizationId, `creator-${organizationId}`],
        );
        await client.query(
          `INSERT INTO onboarding.contracting_business_identities
           (organization_id, legal_name, business_address, confirmed_by_principal_id, confirmed_at)
           VALUES ($1, 'Test Business', '17 Example Way', $2, $3)`,
          [organizationId, `creator-${organizationId}`, issuedAt],
        );
        await client.query(
          `INSERT INTO onboarding.contractor_invitations
           (organization_id, id, contractor_name, destination_email, token_hash, expires_at, status, issued_by_principal_id, issued_at)
           VALUES ($1, $2, 'Riley Morgan', $3, $4, $5, 'pending', $6, $7)`,
          [organizationId, invitationId, email, Buffer.alloc(32, 7), new Date('2026-01-31T00:00:00.000Z'), `creator-${organizationId}`, issuedAt],
        );
      });
    }

    const withoutOrganization = await app.query('SELECT id FROM onboarding.contractor_invitations');
    assert.equal(withoutOrganization.rowCount, 0, 'pending invitations must be hidden without an organization context');

    const scoped = await app.connect();
    try {
      await scoped.query('BEGIN');
      await scoped.query("SELECT set_config('app.organization_id', $1, true)", [organizationA]);
      const visible = await scoped.query<{ id: string; token_hash: Buffer }>(
        'SELECT id, token_hash FROM onboarding.contractor_invitations WHERE organization_id=$1',
        [organizationA],
      );
      assert.deepEqual(visible.rows.map((row) => row.id), [invitationA]);
      assert.equal(visible.rows[0]?.token_hash.byteLength, 32);

      const hidden = await scoped.query('SELECT id FROM onboarding.contractor_invitations WHERE organization_id=$1', [organizationB]);
      assert.equal(hidden.rowCount, 0, 'organization A must not read organization B invitations');
      await scoped.query('SAVEPOINT cross_organization_insert');
      await assert.rejects(
        scoped.query(
          `INSERT INTO onboarding.contractor_invitations
           (organization_id, id, contractor_name, destination_email, token_hash, expires_at, status, issued_by_principal_id, issued_at)
           VALUES ($1, $2, 'Intruder', 'intruder@example.test', $3, $4, 'pending', 'intruder', $5)`,
          [organizationB, randomUUID(), Buffer.alloc(32, 8), new Date('2026-01-31T00:00:00.000Z'), issuedAt],
        ),
        (error: { code?: string }) => error.code === '42501',
        'organization A must not create an invitation for organization B',
      );
      await scoped.query('ROLLBACK TO SAVEPOINT cross_organization_insert');

      await scoped.query('SAVEPOINT duplicate_pending_email');
      await assert.rejects(
        scoped.query(
          `INSERT INTO onboarding.contractor_invitations
           (organization_id, id, contractor_name, destination_email, token_hash, expires_at, status, issued_by_principal_id, issued_at)
           VALUES ($1, $2, 'Riley Morgan', 'RILEY.MORGAN@example.test', $3, $4, 'pending', 'creator', $5)`,
          [organizationA, randomUUID(), Buffer.alloc(32, 9), new Date('2026-01-31T00:00:00.000Z'), issuedAt],
        ),
        (error: { code?: string }) => error.code === '23505',
        'one organization must not have two pending invitations for the same email address',
      );
      await scoped.query('ROLLBACK TO SAVEPOINT duplicate_pending_email');
      await scoped.query('COMMIT');
    } catch (error) {
      await scoped.query('ROLLBACK');
      throw error;
    } finally {
      scoped.release();
    }
  } finally {
    for (const organizationId of [organizationA, organizationB]) {
      await withOwnerOrganization(owner, organizationId, async (client) => {
        await client.query('DELETE FROM organization.workspaces WHERE organization_id=$1', [organizationId]);
      });
    }
    await Promise.all([owner.end(), app.end()]);
  }
});

async function withOwnerOrganization<T>(pool: Pool, organizationId: string, work: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query("SELECT set_config('app.organization_id', $1, true)", [organizationId]);
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
