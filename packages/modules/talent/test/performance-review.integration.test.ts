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
  if (!value) throw new Error(`${name} is required to run the manager performance review integration test`);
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

test('a manager review stores the worker objective and exact worker comments only inside its organization', async () => {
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
      WHERE n.nspname='talent' AND c.relname='performance_reviews' AND c.relkind='r'`);
    assert.equal(catalog.rowCount, 1, 'manager review storage must be provisioned');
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
      VALUES ($1, $2, 'United States', $3)`, [organizationA, 'Performance Review Workspace A', randomUUID()]));
    await withPoolOrganization(app, organizationB, (client) => client.query(`INSERT INTO organization.workspaces
      (organization_id, name, primary_operating_jurisdiction, created_by_principal_id)
      VALUES ($1, $2, 'United States', $3)`, [organizationB, 'Performance Review Workspace B', randomUUID()]));

    const workerId = randomUUID() as ExecutionContext['principal']['id'];
    const workerContext: ExecutionContext = {
      organizationId: organizationA as ExecutionContext['organizationId'],
      principal: {
        id: workerId,
        kind: 'user',
        permissions: ['talent.objective.record.own', 'talent.review.response.record.own'],
      },
      now: new Date('2026-02-06T00:00:00.000Z'),
    };
    const objective = await withOrganization(applicationDatabase, workerContext, (transaction) =>
      talent.operations.recordOwnPerformanceObjective(workerContext, {
        objective: 'Improve role-specific handoff quality',
        successMeasure: 'Record 10 complete handoffs by the review date',
        reviewDate: '2026-09-30',
      }, { transaction }));
    if (!objective.ok) assert.fail(`The worker must have an agreed objective: ${objective.error.code}`);

    const workerResponse = {
      reviewReference: 'review-2026-annual-1',
      disputedStatement: 'The project report was submitted after the review date.',
      response: 'The project record shows the report was submitted on the review date.',
    };
    const response = await withOrganization(applicationDatabase, workerContext, (transaction) =>
      talent.operations.recordOwnPerformanceReviewResponse(workerContext, workerResponse, { transaction }));
    if (!response.ok) assert.fail(`The worker must be able to record their review comment: ${response.error.code}`);

    const managerContext: ExecutionContext = {
      organizationId: organizationA as ExecutionContext['organizationId'],
      principal: {
        id: randomUUID() as ExecutionContext['principal']['id'],
        kind: 'user',
        permissions: ['talent.performance.review.complete'],
      },
      now: new Date('2026-02-06T00:00:00.000Z'),
    };
    const reviewInput = {
      workerPrincipalId: workerId,
      objectiveReference: objective.value.id,
      reviewReference: workerResponse.reviewReference,
      feedbackDate: '2026-02-06',
      evidence: 'Ten complete handoffs are recorded before the review date.',
      outcome: 'The agreed handoff-quality objective was met.',
      agreedNextSteps: 'Continue the handoff practice and review progress next quarter.',
    };
    const completed = await withOrganization(applicationDatabase, managerContext, (transaction) =>
      talent.operations.completePerformanceReview(managerContext, reviewInput, { transaction }));
    if (!completed.ok) assert.fail(`The manager must complete the review with its worker context: ${completed.error.code}`);
    assert.deepEqual({
      workerPrincipalId: completed.value.workerPrincipalId,
      objective: completed.value.objective,
      feedbackDate: completed.value.feedbackDate,
      evidence: completed.value.evidence,
      outcome: completed.value.outcome,
      workerComments: completed.value.workerComments,
      agreedNextSteps: completed.value.agreedNextSteps,
    }, {
      workerPrincipalId: workerId,
      objective: {
        objective: 'Improve role-specific handoff quality',
        successMeasure: 'Record 10 complete handoffs by the review date',
        reviewDate: '2026-09-30',
      },
      feedbackDate: '2026-02-06',
      evidence: 'Ten complete handoffs are recorded before the review date.',
      outcome: 'The agreed handoff-quality objective was met.',
      workerComments: [{
        disputedStatement: workerResponse.disputedStatement,
        response: workerResponse.response,
      }],
      agreedNextSteps: 'Continue the handoff practice and review progress next quarter.',
    });

    const noOrganization = await app.query('SELECT organization_id FROM talent.performance_reviews');
    assert.equal(noOrganization.rowCount, 0, 'reviews must be hidden without an organization context');
    const visible = await withPoolOrganization(app, organizationA, (client) => client.query<{
      organization_id: string;
      worker_principal_id: string;
      objective_id: string;
      review_reference: string;
      worker_comments: unknown;
    }>(`SELECT organization_id, worker_principal_id, objective_id, review_reference, worker_comments
      FROM talent.performance_reviews`));
    assert.deepEqual(visible.rows, [{
      organization_id: organizationA,
      worker_principal_id: workerId,
      objective_id: objective.value.id,
      review_reference: workerResponse.reviewReference,
      worker_comments: [{ disputedStatement: workerResponse.disputedStatement, response: workerResponse.response }],
    }]);
    const hiddenFromOtherOrganization = await withPoolOrganization(app, organizationB, (client) =>
      client.query('SELECT organization_id FROM talent.performance_reviews'));
    assert.equal(hiddenFromOtherOrganization.rowCount, 0, 'another organization must not see the manager review');

    const missingWorkerComment = await withOrganization(applicationDatabase, managerContext, (transaction) =>
      talent.operations.completePerformanceReview(managerContext, {
        ...reviewInput,
        reviewReference: 'review-without-worker-response',
      }, { transaction }));
    assert.deepEqual(missingWorkerComment, { ok: false, error: { code: 'not_found' } });

    const crossOrganizationContext: ExecutionContext = {
      ...managerContext,
      organizationId: organizationB as ExecutionContext['organizationId'],
    };
    const hiddenObjective = await withOrganization(applicationDatabase, crossOrganizationContext, (transaction) =>
      talent.operations.completePerformanceReview(crossOrganizationContext, reviewInput, { transaction }));
    assert.deepEqual(hiddenObjective, { ok: false, error: { code: 'not_found' } });
  } finally {
    if (organizationIds.length > 0) {
      await owner.query('DELETE FROM organization.workspaces WHERE organization_id = ANY($1::uuid[])', [organizationIds]);
    }
    await Promise.all([owner.end(), app.end(), applicationDatabase?.close()]);
  }
});
