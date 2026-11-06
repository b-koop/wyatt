import { strict as assert } from 'node:assert';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { Pool, type PoolClient } from 'pg';
import { migrateModule } from '@wyatt/db/migrate';
import { createDatabase, withOrganization, type Database } from '@wyatt/db';
import { organizationMigrations } from '@wyatt/organization/migrations';
import type { ExecutionContext } from '@wyatt/kernel';
import { talentMigrations } from '../src/migrations.js';
import { createTalentModule } from '../src/index.js';

function requiredDatabaseUrl(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is required to run the learning assignment organization-isolation test`);
  return value;
}

const ownerUrl = requiredDatabaseUrl('DATABASE_OWNER_URL');
const appUrl = requiredDatabaseUrl('DATABASE_APP_URL');

async function withPoolOrganization<T>(pool: Pool, organizationId: string, action: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query("SELECT set_config('app.organization_id', $1, true)", [organizationId]);
    const value = await action(client);
    await client.query('COMMIT');
    return value;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

test('a worker sees only their own assigned learning purpose and due date inside their organization', async () => {
  await migrateModule(ownerUrl, 'organization', organizationMigrations);
  await migrateModule(ownerUrl, 'talent', talentMigrations);
  const owner = new Pool({ connectionString: ownerUrl });
  const app = new Pool({ connectionString: appUrl });
  const organizationIds: string[] = [];
  let applicationDatabase: Database | undefined;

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
    }>(`SELECT c.relrowsecurity, c.relforcerowsecurity, r.rolname AS owner,
      EXISTS (SELECT 1 FROM pg_policies p WHERE p.schemaname=n.nspname AND p.tablename=c.relname) AS has_policy
      FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace JOIN pg_roles r ON r.oid=c.relowner
      WHERE n.nspname='talent' AND c.relname='learning_assignments' AND c.relkind='r'`);
    assert.equal(catalog.rowCount, 1, 'learning assignment storage must be provisioned');
    assert.equal(catalog.rows[0]?.relrowsecurity, true);
    assert.equal(catalog.rows[0]?.relforcerowsecurity, true);
    assert.equal(catalog.rows[0]?.has_policy, true);
    assert.notEqual(catalog.rows[0]?.owner, 'wyatt_app');

    applicationDatabase = createDatabase(appUrl);
    const talent = createTalentModule();
    const organizationA = randomUUID();
    const organizationB = randomUUID();
    organizationIds.push(organizationA, organizationB);
    await withPoolOrganization(app, organizationA, (client) => client.query(`INSERT INTO organization.workspaces
      (organization_id, name, primary_operating_jurisdiction, created_by_principal_id)
      VALUES ($1, $2, 'United States', $3)`, [organizationA, 'Learning Assignment Workspace A', randomUUID()]));
    await withPoolOrganization(app, organizationB, (client) => client.query(`INSERT INTO organization.workspaces
      (organization_id, name, primary_operating_jurisdiction, created_by_principal_id)
      VALUES ($1, $2, 'United States', $3)`, [organizationB, 'Learning Assignment Workspace B', randomUUID()]));

    const workerId = randomUUID() as ExecutionContext['principal']['id'];
    const managerContext: ExecutionContext = {
      organizationId: organizationA as ExecutionContext['organizationId'],
      principal: {
        id: randomUUID() as ExecutionContext['principal']['id'],
        kind: 'user',
        permissions: ['talent.learning.assignment.create'],
      },
      now: new Date('2026-02-06T00:00:00.000Z'),
    };
    const assignmentInput = {
      workerPrincipalId: workerId,
      learningReference: 'constructive-feedback-guidance',
      purpose: 'Practice clear, constructive feedback for regular team discussions.',
      dueDate: '2026-03-15',
    };
    const assigned = await withOrganization(applicationDatabase, managerContext, (transaction) =>
      talent.operations.assignDevelopmentLearning(managerContext, assignmentInput, { transaction }));
    if (!assigned.ok) assert.fail(`The manager must be able to assign learning: ${assigned.error.code}`);
    assert.deepEqual({
      workerPrincipalId: assigned.value.workerPrincipalId,
      learningReference: assigned.value.learningReference,
      purpose: assigned.value.purpose,
      dueDate: assigned.value.dueDate,
      assignedByPrincipalId: assigned.value.assignedByPrincipalId,
    }, {
      workerPrincipalId: workerId,
      learningReference: assignmentInput.learningReference,
      purpose: assignmentInput.purpose,
      dueDate: assignmentInput.dueDate,
      assignedByPrincipalId: managerContext.principal.id,
    });

    const workerContext: ExecutionContext = {
      ...managerContext,
      principal: {
        id: workerId,
        kind: 'user',
        permissions: ['talent.learning.assignment.read.own'],
      },
    };
    const visibleAssignments = await withOrganization(applicationDatabase, workerContext, (transaction) =>
      talent.operations.getOwnDevelopmentLearningAssignments(workerContext, undefined, { transaction }));
    assert.deepEqual(visibleAssignments, { ok: true, value: [assigned.value] });

    const anotherWorkerContext: ExecutionContext = {
      ...workerContext,
      principal: { ...workerContext.principal, id: randomUUID() as ExecutionContext['principal']['id'] },
    };
    const hiddenFromAnotherWorker = await withOrganization(applicationDatabase, anotherWorkerContext, (transaction) =>
      talent.operations.getOwnDevelopmentLearningAssignments(anotherWorkerContext, undefined, { transaction }));
    assert.deepEqual(hiddenFromAnotherWorker, { ok: true, value: [] });

    const withoutOrganization = await app.query('SELECT organization_id FROM talent.learning_assignments');
    assert.equal(withoutOrganization.rowCount, 0, 'learning assignments must be hidden without an organization context');
    const visibleRows = await withPoolOrganization(app, organizationA, (client) => client.query<{
      organization_id: string;
      worker_principal_id: string;
      learning_reference: string;
      purpose: string;
      due_date: string;
    }>(`SELECT organization_id, worker_principal_id, learning_reference, purpose,
      to_char(due_date, 'YYYY-MM-DD') AS due_date FROM talent.learning_assignments`));
    assert.deepEqual(visibleRows.rows, [{
      organization_id: organizationA,
      worker_principal_id: workerId,
      learning_reference: assignmentInput.learningReference,
      purpose: assignmentInput.purpose,
      due_date: assignmentInput.dueDate,
    }]);
    const hiddenFromOtherOrganization = await withPoolOrganization(app, organizationB, (client) =>
      client.query('SELECT organization_id FROM talent.learning_assignments'));
    assert.equal(hiddenFromOtherOrganization.rowCount, 0, 'another organization must not see the learning assignment');

    const otherOrganizationContext: ExecutionContext = {
      ...workerContext,
      organizationId: organizationB as ExecutionContext['organizationId'],
    };
    const hiddenAssignment = await withOrganization(applicationDatabase, otherOrganizationContext, (transaction) =>
      talent.operations.getOwnDevelopmentLearningAssignments(otherOrganizationContext, undefined, { transaction }));
    assert.deepEqual(hiddenAssignment, { ok: true, value: [] });
  } finally {
    if (organizationIds.length > 0) {
      await owner.query('DELETE FROM organization.workspaces WHERE organization_id = ANY($1::uuid[])', [organizationIds]);
    }
    await Promise.all([owner.end(), app.end(), applicationDatabase?.close()]);
  }
});
