import { strict as assert } from 'node:assert';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { createDatabase, withOrganization } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import { migrateModule } from '@wyatt/db/migrate';
import { organizationMigrations } from '@wyatt/organization/migrations';
import { createWyattApplication } from '@wyatt/service';
import { createProcurementModule } from '../src/index.ts';
import { procurementMigrations } from '../src/migrations.js';

const ownerUrl = process.env.DATABASE_OWNER_URL;
const appUrl = process.env.DATABASE_APP_URL;
if (!ownerUrl || !appUrl) throw new Error('DATABASE_OWNER_URL and DATABASE_APP_URL are required for procurement RLS integration tests');

test('Postgres procurement requests are organization-isolated under forced RLS and non-bypass app role', async () => {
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
           VALUES ($1, 'Procurement RLS test', 'United States', $2)`,
          [organizationId, `creator-${organizationId}`],
        );
      });
      createdOrganizations.push(organizationId);
    }

    const wyatt = createWyattApplication({ database: app, organizationBaseDomain: 'example.test' });
    const procurement = createProcurementModule();
    const requestContext: ExecutionContext = {
      organizationId: organizationA,
      principal: {
        id: 'requester-a' as ExecutionContext['principal']['id'],
        kind: 'user',
        permissions: ['procurement.request.create', 'procurement.request.assign', 'procurement.request.read_assigned'],
      },
      now: new Date('2026-01-01T00:00:00.000Z'),
    };
    const submitted = await wyatt.modules.procurement.submitBusinessNeedRequest(requestContext, {
      item: 'safety glasses',
      quantity: 12,
      workSite: 'North Plant',
      requestedDeliveryDate: '2026-01-15',
      purpose: 'Replace damaged protective equipment',
      requestingTeam: 'Facilities',
    });
    assert.equal(submitted.ok, true);
    const otherWorkspaceRequest = await wyatt.modules.procurement.submitBusinessNeedRequest({
      ...requestContext,
      organizationId: organizationB,
    }, {
      item: 'laptops', quantity: 2, workSite: 'Harbor office', requestingTeam: 'Design',
      requestedDeliveryDate: '2026-01-15', purpose: 'Replace shared workstations',
    });
    assert.equal(otherWorkspaceRequest.ok, true);
    if (!submitted.ok || !otherWorkspaceRequest.ok) throw new Error('Could not create assigned queue fixtures');
    const assignedA = await withOrganization(app, { organizationId: organizationA }, (transaction) =>
      procurement.operations.assignBusinessNeedRequest(requestContext, {
        requestId: submitted.value.id, approverPrincipalId: 'approver-a',
      }, { transaction }));
    const assignedB = await withOrganization(app, { organizationId: organizationB }, (transaction) =>
      procurement.operations.assignBusinessNeedRequest({ ...requestContext, organizationId: organizationB }, {
        requestId: otherWorkspaceRequest.value.id, approverPrincipalId: 'approver-a',
      }, { transaction }));
    assert.equal(assignedA.ok, true);
    assert.equal(assignedB.ok, true);
    const approverContextA = { ...requestContext, principal: { id: 'approver-a' as ExecutionContext['principal']['id'], kind: 'user' as const, permissions: ['procurement.request.read_assigned'] } };
    const queueA = await withOrganization(app, { organizationId: organizationA }, (transaction) =>
      procurement.operations.getAssignedBusinessNeedRequestQueue(approverContextA, undefined, { transaction }));
    assert.equal(queueA.ok, true);
    if (queueA.ok) assert.deepEqual(queueA.value.map((request) => request.id), [submitted.value.id]);
    const detailA = await withOrganization(app, { organizationId: organizationA }, (transaction) =>
      procurement.operations.getAssignedBusinessNeedRequest(approverContextA, { requestId: submitted.value.id }, { transaction }));
    assert.equal(detailA.ok, true);
    if (detailA.ok) {
      assert.equal(detailA.value.item, 'safety glasses');
      assert.equal(detailA.value.requestingTeam, 'Facilities');
      assert.equal(detailA.value.status, 'pending_review');
    }
    const queueB = await withOrganization(app, { organizationId: organizationB }, (transaction) =>
      procurement.operations.getAssignedBusinessNeedRequestQueue({ ...approverContextA, organizationId: organizationB }, undefined, { transaction }));
    assert.equal(queueB.ok, true);
    if (queueB.ok) assert.deepEqual(queueB.value.map((request) => request.id), [otherWorkspaceRequest.value.id]);
    const unauthorized = await wyatt.modules.procurement.submitBusinessNeedRequest(requestContext, {
      item: 'safety glasses',
      quantity: 12,
      workSite: 'North Plant',
      requestedDeliveryDate: '2026-01-12',
      purpose: 'The order was promised to a supplier before approval',
      priorCommitmentMadeWithoutApproval: true,
    });
    assert.equal(unauthorized.ok, true);
    if (unauthorized.ok) {
      assert.equal((unauthorized.value as { commitmentStatus: string }).commitmentStatus, 'unauthorized_commitment');
    }

    const noOrganization = await app.pool.query('SELECT id FROM procurement.business_need_requests');
    assert.equal(noOrganization.rowCount, 0);
    const visibleA = await withOrganization(app, { organizationId: organizationA }, async (_transaction, client) =>
      client.query<{ item: string; quantity: number; work_site: string; requested_delivery_date: string; purpose: string; status: string; commitment_status: string }>(
        `SELECT item, quantity, work_site, to_char(requested_delivery_date, 'YYYY-MM-DD') AS requested_delivery_date,
          purpose, status, commitment_status FROM procurement.business_need_requests ORDER BY commitment_status`,
      ),
    );
    assert.deepEqual(visibleA.rows, [
      {
        item: 'safety glasses',
        quantity: 12,
        work_site: 'North Plant',
        requested_delivery_date: '2026-01-15',
        purpose: 'Replace damaged protective equipment',
        status: 'pending_review',
        commitment_status: 'none',
      },
      {
        item: 'safety glasses',
        quantity: 12,
        work_site: 'North Plant',
        requested_delivery_date: '2026-01-12',
        purpose: 'The order was promised to a supplier before approval',
        status: 'pending_review',
        commitment_status: 'unauthorized_commitment',
      },
    ]);
    const visibleB = await withOrganization(app, { organizationId: organizationB }, async (_transaction, client) =>
      client.query('SELECT id FROM procurement.business_need_requests'),
    );
    assert.deepEqual(visibleB.rows.map((row) => row.id), [otherWorkspaceRequest.value.id]);
  } finally {
    for (const organizationId of createdOrganizations) {
      await owner.pool.query('DELETE FROM organization.workspaces WHERE organization_id=$1', [organizationId]);
    }
    await Promise.all([owner.close(), app.close()]);
  }
});
