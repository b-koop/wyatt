import { strict as assert } from 'node:assert';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { createDatabase, withOrganization } from '@wyatt/db';
import { migrateModule } from '@wyatt/db/migrate';
import type { ExecutionContext } from '@wyatt/kernel';
import { organizationMigrations } from '@wyatt/organization/migrations';
import { createAccessModule, CONTRACTOR_MEMBERSHIP_GRANT_PERMISSION } from '../src/index.js';
import { accessMigrations } from '../src/migrations.js';

const ownerUrl = process.env.DATABASE_OWNER_URL;
const appUrl = process.env.DATABASE_APP_URL;
if (!ownerUrl || !appUrl) throw new Error('DATABASE_OWNER_URL and DATABASE_APP_URL are required for access integration tests');

test('a verified contractor can access only the organization that accepted the invitation', async () => {
  await migrateModule(ownerUrl, 'organization', organizationMigrations);
  await migrateModule(ownerUrl, 'access', accessMigrations);
  const owner = createDatabase(ownerUrl);
  const app = createDatabase(appUrl);
  const organizationA = randomUUID() as ExecutionContext['organizationId'];
  const organizationB = randomUUID() as ExecutionContext['organizationId'];
  const principalId = `contractor-${randomUUID()}` as ExecutionContext['principal']['id'];
  const invitationId = randomUUID();
  const userContext = {
    organizationId: organizationA,
    principal: { id: principalId, kind: 'user', permissions: [], verifiedContactEmail: 'riley.morgan@example.test' },
    now: new Date('2026-01-01T00:00:00.000Z'),
  } satisfies ExecutionContext;
  const workerContext = {
    ...userContext,
    principal: {
      id: 'worker' as ExecutionContext['principal']['id'],
      kind: 'client' as const,
      permissions: [CONTRACTOR_MEMBERSHIP_GRANT_PERMISSION],
    },
  } satisfies ExecutionContext;
  const access = createAccessModule();

  try {
    const role = await app.pool.query<{ current_user: string; rolsuper: boolean; rolbypassrls: boolean }>(
      'SELECT current_user, (SELECT rolsuper FROM pg_roles WHERE rolname=current_user) AS rolsuper, (SELECT rolbypassrls FROM pg_roles WHERE rolname=current_user) AS rolbypassrls',
    );
    assert.deepEqual(role.rows[0], { current_user: 'wyatt_app', rolsuper: false, rolbypassrls: false });

    for (const organizationId of [organizationA, organizationB]) {
      await withOrganization(owner, { organizationId }, async (_transaction, client) => {
        await client.query(
          `INSERT INTO organization.workspaces (organization_id, name, primary_operating_jurisdiction, created_by_principal_id)
           VALUES ($1, 'Contractor membership test', 'United States', $2)`,
          [organizationId, `creator-${organizationId}`],
        );
      });
    }

    const userCannotGrantMembership = await withOrganization(app, userContext, async (transaction) =>
      access.operations.recordContractorMembershipFromInvitation(
        userContext,
        { invitationId, principalId },
        { transaction },
      ),
    );
    assert.deepEqual(userCannotGrantMembership, { ok: false, error: { code: 'forbidden' } });

    const grant = await withOrganization(app, workerContext, async (transaction) =>
      access.operations.recordContractorMembershipFromInvitation(
        workerContext,
        { invitationId, principalId },
        { transaction },
      ),
    );
    assert.equal(grant.ok, true);

    const member = await withOrganization(app, userContext, async (transaction) =>
      access.operations.getContractorMembership(userContext, {}, { transaction }),
    );
    assert.equal(member.ok, true);
    if (member.ok) assert.equal(member.value.organizationId, organizationA);

    const otherOrganizationContext = { ...userContext, organizationId: organizationB };
    const otherOrganizationMembership = await withOrganization(app, otherOrganizationContext, async (transaction) =>
      access.operations.getContractorMembership(otherOrganizationContext, {}, { transaction }),
    );
    assert.deepEqual(otherOrganizationMembership, { ok: false, error: { code: 'not_found' } });

    const withoutOrganization = await app.pool.query('SELECT principal_id FROM access.contractor_memberships');
    assert.equal(withoutOrganization.rowCount, 0);

    await assert.rejects(() => withOrganization(app, { organizationId: organizationA }, async (_transaction, client) => {
      await client.query(
        `INSERT INTO access.contractor_memberships (organization_id, principal_id, invitation_id, granted_at)
         VALUES ($1, $2, $3, $4)`,
        [organizationB, `unauthorized-${randomUUID()}`, randomUUID(), new Date()],
      );
    }));

    const catalog = await owner.pool.query<{ enabled: boolean; forced: boolean; owner: string }>(
      `SELECT c.relrowsecurity AS enabled, c.relforcerowsecurity AS forced, r.rolname AS owner
       FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace JOIN pg_roles r ON r.oid=c.relowner
       WHERE n.nspname='access' AND c.relname='contractor_memberships' AND c.relkind='r'`,
    );
    assert.deepEqual(catalog.rows[0], { enabled: true, forced: true, owner: 'wyatt_owner' });
  } finally {
    for (const organizationId of [organizationA, organizationB]) {
      await withOrganization(owner, { organizationId }, async (_transaction, client) => {
        await client.query('DELETE FROM organization.workspaces WHERE organization_id=$1', [organizationId]);
      });
    }
    await Promise.all([owner.close(), app.close()]);
  }
});
