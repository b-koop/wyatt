import { strict as assert } from 'node:assert';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { createDatabase, withOrganization } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import { migrateModule } from '@wyatt/db/migrate';
import { organizationMigrations } from '@wyatt/organization/migrations';
import { createWyattApplication } from '@wyatt/service';
import { procurementMigrations } from '../src/migrations.js';

const ownerUrl = process.env.DATABASE_OWNER_URL;
const appUrl = process.env.DATABASE_APP_URL;
if (!ownerUrl || !appUrl) throw new Error('DATABASE_OWNER_URL and DATABASE_APP_URL are required for supplier proposal RLS integration tests');

test('a proposed supplier remains unapproved and visible only in its organization', async () => {
  await migrateModule(ownerUrl, 'organization', organizationMigrations);
  await migrateModule(ownerUrl, 'procurement', procurementMigrations);
  const owner = createDatabase(ownerUrl);
  const app = createDatabase(appUrl);
  const organizationA = randomUUID() as ExecutionContext['organizationId'];
  const organizationB = randomUUID() as ExecutionContext['organizationId'];
  const createdOrganizations: string[] = [];

  try {
    const role = await app.pool.query<{ current_user: string; rolsuper: boolean; rolbypassrls: boolean }>(
      'SELECT current_user, (SELECT rolsuper FROM pg_roles WHERE rolname=current_user) AS rolsuper, (SELECT rolbypassrls FROM pg_roles WHERE rolname=current_user) AS rolbypassrls',
    );
    assert.deepEqual(role.rows[0], { current_user: 'wyatt_app', rolsuper: false, rolbypassrls: false });

    for (const organizationId of [organizationA, organizationB]) {
      await withOrganization(owner, { organizationId }, async (_transaction, client) => {
        await client.query(
          `INSERT INTO organization.workspaces (organization_id, name, primary_operating_jurisdiction, created_by_principal_id)
           VALUES ($1, 'Supplier proposal RLS test', 'United States', $2)`,
          [organizationId, `creator-${organizationId}`],
        );
      });
      createdOrganizations.push(organizationId);
    }

    const catalog = await owner.pool.query<{
      relrowsecurity: boolean;
      relforcerowsecurity: boolean;
      owner: string;
      has_policy: boolean;
    }>(`SELECT c.relrowsecurity, c.relforcerowsecurity, r.rolname AS owner,
      EXISTS (SELECT 1 FROM pg_policies p WHERE p.schemaname=n.nspname AND p.tablename=c.relname) AS has_policy
      FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace JOIN pg_roles r ON r.oid=c.relowner
      WHERE n.nspname='procurement' AND c.relname='supplier_proposals' AND c.relkind='r'`);
    assert.equal(catalog.rowCount, 1, 'supplier proposal storage must be provisioned');
    assert.equal(catalog.rows[0]?.relrowsecurity, true);
    assert.equal(catalog.rows[0]?.relforcerowsecurity, true);
    assert.equal(catalog.rows[0]?.has_policy, true);
    assert.notEqual(catalog.rows[0]?.owner, 'wyatt_app');

    const wyatt = createWyattApplication({ database: app, organizationBaseDomain: 'example.test' });
    const buyerContext: ExecutionContext = {
      organizationId: organizationA,
      principal: {
        id: 'buyer-a' as ExecutionContext['principal']['id'],
        kind: 'user',
        permissions: ['procurement.supplier.propose'],
      },
      now: new Date('2026-02-06T00:00:00.000Z'),
    };
    const result = await wyatt.modules.procurement.proposeSupplier(buyerContext, {
      businessIdentity: 'North Star Safety Supplies',
      contactDetails: 'Morgan Lee, morgan@example.test',
    });
    if (!result.ok) assert.fail(`The buyer must be able to record a proposed supplier: ${result.error.code}`);
    assert.deepEqual({
      organizationId: result.value.organizationId,
      proposedByPrincipalId: result.value.proposedByPrincipalId,
      businessIdentity: result.value.businessIdentity,
      contactDetails: result.value.contactDetails,
      status: result.value.status,
    }, {
      organizationId: organizationA,
      proposedByPrincipalId: buyerContext.principal.id,
      businessIdentity: 'North Star Safety Supplies',
      contactDetails: 'Morgan Lee, morgan@example.test',
      status: 'proposed',
    });

    const noOrganization = await app.pool.query('SELECT id FROM procurement.supplier_proposals');
    assert.equal(noOrganization.rowCount, 0, 'supplier proposals must be hidden without an organization context');
    const visibleA = await withOrganization(app, { organizationId: organizationA }, async (_transaction, client) =>
      client.query<{
        business_identity: string;
        contact_details: string;
        proposed_by_principal_id: string;
        status: string;
      }>(`SELECT business_identity, contact_details, proposed_by_principal_id, status
        FROM procurement.supplier_proposals`),
    );
    assert.deepEqual(visibleA.rows, [{
      business_identity: 'North Star Safety Supplies',
      contact_details: 'Morgan Lee, morgan@example.test',
      proposed_by_principal_id: buyerContext.principal.id,
      status: 'proposed',
    }]);
    const visibleB = await withOrganization(app, { organizationId: organizationB }, async (_transaction, client) =>
      client.query('SELECT id FROM procurement.supplier_proposals'),
    );
    assert.equal(visibleB.rowCount, 0, 'another organization must not see the proposed supplier contact details');
  } finally {
    for (const organizationId of createdOrganizations) {
      await owner.pool.query('DELETE FROM organization.workspaces WHERE organization_id=$1', [organizationId]);
    }
    await Promise.all([owner.close(), app.close()]);
  }
});
