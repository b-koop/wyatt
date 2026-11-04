import { strict as assert } from 'node:assert';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { createDatabase, withOrganization } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import { migrateModule } from '@wyatt/db/migrate';
import { organizationMigrations } from '@wyatt/organization/migrations';
import { workflowMigrations } from '../src/migrations.js';
import { getApprovalGate } from '../src/index.js';
import { PostgresApprovalRequestRepository } from '../src/infrastructure/postgres-approval-request-repository.js';

const ownerUrl = process.env.DATABASE_OWNER_URL;
const appUrl = process.env.DATABASE_APP_URL;
if (!ownerUrl || !appUrl) throw new Error('DATABASE_OWNER_URL and DATABASE_APP_URL are required for workflow RLS integration tests');

test('workflow approvals stay tenant-scoped under forced RLS and approval request retries are idempotent', async () => {
  await migrateModule(ownerUrl, 'organization', organizationMigrations);
  await migrateModule(ownerUrl, 'workflow', workflowMigrations);
  const owner = createDatabase(ownerUrl);
  const app = createDatabase(appUrl);
  const organizationA = randomUUID() as ExecutionContext['organizationId'];
  const organizationB = randomUUID() as ExecutionContext['organizationId'];
  const requirementA = randomUUID();
  const requirementB = randomUUID();
  const gateSubject = randomUUID();
  const retrySubject = randomUUID();

  try {
    const role = await app.pool.query<{ current_user: string; rolsuper: boolean; rolbypassrls: boolean }>(
      'SELECT current_user, (SELECT rolsuper FROM pg_roles WHERE rolname=current_user) AS rolsuper, (SELECT rolbypassrls FROM pg_roles WHERE rolname=current_user) AS rolbypassrls',
    );
    assert.deepEqual(role.rows[0], { current_user: 'wyatt_app', rolsuper: false, rolbypassrls: false });

    for (const [organizationId, requirementId, name] of [
      [organizationA, requirementA, 'Hiring manager approval'],
      [organizationB, requirementB, 'Finance director approval'],
    ] as const) {
      await withOrganization(owner, { organizationId }, async (_transaction, client) => {
        await client.query(
          `INSERT INTO organization.workspaces (organization_id, name, primary_operating_jurisdiction, created_by_principal_id)
           VALUES ($1, 'Workflow RLS test', 'United States', $2)`,
          [organizationId, randomUUID()],
        );
        await client.query(
          `INSERT INTO workflow.approval_requirements
             (organization_id, id, action, name, approver_principal_id, configured_by_principal_id, configured_at)
           VALUES ($1, $2, 'recruiting.vacancy.publish', $3, $4, $5, '2026-01-01T00:00:00Z')`,
          [organizationId, requirementId, name, randomUUID(), randomUUID()],
        );
        if (organizationId === organizationA) {
          await client.query(
            `INSERT INTO workflow.approval_requests
               (organization_id, id, action, subject_id, requirement_id, approver_principal_id, requested_by_principal_id, requested_at, decision, decided_at)
             VALUES ($1, $2, 'recruiting.vacancy.publish', $3, $4, $5, $6, '2026-01-01T00:00:00Z', 'approved', '2026-01-02T00:00:00Z')`,
            [organizationId, randomUUID(), gateSubject, requirementId, randomUUID(), randomUUID()],
          );
        }
      });
    }

    const requestInput = { action: 'recruiting.vacancy.publish', subjectId: retrySubject };
    const firstRetry = await withOrganization(app, { organizationId: organizationA }, (transaction) =>
      new PostgresApprovalRequestRepository(transaction).createForRequirements(
        organizationA,
        requestInput,
        randomUUID() as ExecutionContext['principal']['id'],
        new Date('2026-01-03T00:00:00Z'),
      ),
    );
    const secondRetry = await withOrganization(app, { organizationId: organizationA }, (transaction) =>
      new PostgresApprovalRequestRepository(transaction).createForRequirements(
        organizationA,
        requestInput,
        randomUUID() as ExecutionContext['principal']['id'],
        new Date('2026-01-04T00:00:00Z'),
      ),
    );
    assert.equal(firstRetry.length, 1);
    assert.equal(secondRetry[0]?.id, firstRetry[0]?.id);

    const unscoped = await app.pool.query('SELECT id FROM workflow.approval_requirements');
    assert.equal(unscoped.rowCount, 0);
    const visibleA = await withOrganization(app, { organizationId: organizationA }, async (_transaction, client) =>
      client.query<{ id: string; name: string }>(
        'SELECT id, name FROM workflow.approval_requirements ORDER BY id',
      ),
    );
    const visibleB = await withOrganization(app, { organizationId: organizationB }, async (_transaction, client) =>
      client.query<{ id: string; name: string }>(
        'SELECT id, name FROM workflow.approval_requirements ORDER BY id',
      ),
    );
    assert.deepEqual(visibleA.rows.map(({ id, name }) => [id, name]), [[requirementA, 'Hiring manager approval']]);
    assert.deepEqual(visibleB.rows.map(({ id, name }) => [id, name]), [[requirementB, 'Finance director approval']]);
    const gateA = await withOrganization(app, { organizationId: organizationA }, (transaction) =>
      getApprovalGate(transaction, { organizationId: organizationA, principal: { id: randomUUID(), kind: 'user', permissions: [] }, now: new Date() }, {
        action: 'recruiting.vacancy.publish', subjectId: gateSubject,
      }),
    );
    assert.deepEqual(gateA.missing, []);
    assert.equal(gateA.required.length, 1);
    const gateB = await withOrganization(app, { organizationId: organizationB }, (transaction) =>
      getApprovalGate(transaction, { organizationId: organizationB, principal: { id: randomUUID(), kind: 'user', permissions: [] }, now: new Date() }, {
        action: 'recruiting.vacancy.publish', subjectId: gateSubject,
      }),
    );
    assert.equal(gateB.missing.length, 1);
    assert.equal(gateB.required.length, 1);
    const requestVisibilityA = await withOrganization(app, { organizationId: organizationA }, async (_transaction, client) =>
      client.query<{ count: string }>('SELECT count(*)::text AS count FROM workflow.approval_requests'),
    );
    const requestVisibilityB = await withOrganization(app, { organizationId: organizationB }, async (_transaction, client) =>
      client.query<{ count: string }>('SELECT count(*)::text AS count FROM workflow.approval_requests'),
    );
    assert.equal(requestVisibilityA.rows[0]?.count, '2');
    assert.equal(requestVisibilityB.rows[0]?.count, '0');

    await assert.rejects(withOrganization(app, { organizationId: organizationA }, async (_transaction, client) =>
      client.query(
        `INSERT INTO workflow.approval_requirements
           (organization_id, id, action, name, approver_principal_id, configured_by_principal_id, configured_at)
         VALUES ($1, $2, 'recruiting.vacancy.publish', 'Foreign requirement', $3, $4, '2026-01-01T00:00:00Z')`,
        [organizationB, randomUUID(), randomUUID(), randomUUID()],
      ),
    ));

    const privileges = await app.pool.query<{ can_update: boolean; can_delete: boolean; row_security: boolean; force_row_security: boolean }>(
      `SELECT has_table_privilege('wyatt_app', 'workflow.approval_requirements', 'UPDATE') AS can_update,
        has_table_privilege('wyatt_app', 'workflow.approval_requirements', 'DELETE') AS can_delete,
        relrowsecurity AS row_security, relforcerowsecurity AS force_row_security
       FROM pg_class WHERE oid = 'workflow.approval_requirements'::regclass`,
    );
    assert.deepEqual(privileges.rows[0], { can_update: false, can_delete: false, row_security: true, force_row_security: true });
  } finally {
    await owner.pool.query('DELETE FROM organization.workspaces WHERE organization_id = ANY($1::uuid[])', [[organizationA, organizationB]]);
    await Promise.all([owner.close(), app.close()]);
  }
});
