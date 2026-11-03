import { strict as assert } from 'node:assert';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { createDatabase, withOrganization } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import { migrateModule } from '@wyatt/db/migrate';
import { organizationMigrations } from '@wyatt/organization/migrations';
import { recruitingMigrations } from '../src/migrations.js';

const ownerUrl = process.env.DATABASE_OWNER_URL;
const appUrl = process.env.DATABASE_APP_URL;
if (!ownerUrl || !appUrl) throw new Error('DATABASE_OWNER_URL and DATABASE_APP_URL are required for recruiting RLS integration tests');

test('Postgres recruiting records isolate organizations, enforce forced RLS, and reject cross-tenant writes', async () => {
  await migrateModule(ownerUrl, 'organization', organizationMigrations);
  await migrateModule(ownerUrl, 'recruiting', recruitingMigrations);
  const owner = createDatabase(ownerUrl);
  const app = createDatabase(appUrl);
  const organizationA = randomUUID() as ExecutionContext['organizationId'];
  const organizationB = randomUUID() as ExecutionContext['organizationId'];
  const requisitionA = randomUUID();
  const vacancyA = randomUUID();
  const vacancyB = randomUUID();
  const requisitionB = randomUUID();
  const decisionA = randomUUID();
  const decisionB = randomUUID();
  const assessmentA = randomUUID();
  const assessmentB = randomUUID();
  const accommodationA = randomUUID();
  const accommodationB = randomUUID();
  const coordinatorA = randomUUID();
  const coordinatorB = randomUUID();
  const candidateA = randomUUID();
  const candidateB = randomUUID();
  const applicationA = randomUUID();
  const applicationB = randomUUID();
  const contextA = { organizationId: organizationA } satisfies Pick<ExecutionContext, 'organizationId'>;
  const contextB = { organizationId: organizationB } satisfies Pick<ExecutionContext, 'organizationId'>;

  try {
    const role = await app.pool.query<{ current_user: string; rolsuper: boolean; rolbypassrls: boolean }>(
      'SELECT current_user, (SELECT rolsuper FROM pg_roles WHERE rolname=current_user) AS rolsuper, (SELECT rolbypassrls FROM pg_roles WHERE rolname=current_user) AS rolbypassrls',
    );
    assert.deepEqual(role.rows[0], { current_user: 'wyatt_app', rolsuper: false, rolbypassrls: false });

    for (const [organizationId, requisitionId, name] of [
      [organizationA, requisitionA, 'People Operations Manager'],
      [organizationB, requisitionB, 'Finance Manager'],
    ] as const) {
      await withOrganization(owner, { organizationId }, async (_transaction, client) => {
        await client.query(
          `INSERT INTO organization.workspaces (organization_id, name, primary_operating_jurisdiction, created_by_principal_id)
           VALUES ($1, 'Recruiting RLS test', 'United States', $2)`,
          [organizationId, `creator-${organizationId}`],
        );
        await client.query(
          `INSERT INTO recruiting.requisitions
             (organization_id, id, role_title, approved_budget_reference, location, hiring_manager_id, status, opened_at, opened_by_principal_id)
           VALUES ($1, $2, $3, 'approved-budget-1', 'Denver, Colorado', 'manager-a', 'sourcing', '2026-01-01T00:00:00Z', $4)`,
          [organizationId, requisitionId, name, `recruiter-${organizationId}`],
        );
        await client.query(
          `INSERT INTO recruiting.vacancies
             (organization_id, id, requisition_id, essential_criteria, application_steps, application_route, access_needs_contact, published_at)
           VALUES ($1, $2, $3, '["People experience"]'::jsonb, '["Submit an application"]'::jsonb, 'https://jobs.example.test/apply', 'https://jobs.example.test/accessibility', '2026-01-02T00:00:00Z')`,
          [organizationId, organizationId === organizationA ? vacancyA : vacancyB, requisitionId],
        );
        await client.query(
          `INSERT INTO recruiting.shortlist_decisions
             (organization_id, id, vacancy_id, application_id, decision, reason, criteria, evidence, recorded_at)
           VALUES ($1, $2, $3, $4, 'shortlisted', 'Evidence meets the criteria', '["People experience"]'::jsonb, '[{"criterion":"People experience","evidence":"Relevant work"}]'::jsonb, '2026-01-03T00:00:00Z')`,
          [organizationId, organizationId === organizationA ? decisionA : decisionB, organizationId === organizationA ? vacancyA : vacancyB, randomUUID()],
        );
        await client.query(
          `INSERT INTO recruiting.assessment_decisions
             (organization_id, id, vacancy_id, application_id, outcome, criteria, evidence, required_reviewer_id, recorded_at)
           VALUES ($1, $2, $3, $4, 'Advance to final interview', '["People experience"]'::jsonb, '[{"criterion":"People experience","evidence":"Relevant work"}]'::jsonb, 'manager-a', '2026-01-04T00:00:00Z')`,
          [organizationId, organizationId === organizationA ? assessmentA : assessmentB, organizationId === organizationA ? vacancyA : vacancyB, randomUUID()],
        );
        await client.query(
          `INSERT INTO recruiting.accommodation_assignments
             (organization_id, application_id, vacancy_id, candidate_principal_id, coordinator_principal_id, assigned_by_principal_id, assigned_at)
           VALUES ($1, $2, $3, $4, $5, $6, '2026-01-04T12:00:00Z')`,
          [
            organizationId,
            organizationId === organizationA ? applicationA : applicationB,
            organizationId === organizationA ? vacancyA : vacancyB,
            organizationId === organizationA ? candidateA : candidateB,
            organizationId === organizationA ? coordinatorA : coordinatorB,
            randomUUID(),
          ],
        );
        await client.query(
          `INSERT INTO recruiting.accommodation_requests
             (organization_id, id, vacancy_id, application_id, requester_principal_id, coordinator_principal_id, requested_adjustment, selection_logistics, received_at)
           VALUES ($1, $2, $3, $4, $5, $6, 'Use an accessible assessment format', 'Provide the format before the assessment', '2026-01-05T00:00:00Z')`,
          [
            organizationId,
            organizationId === organizationA ? accommodationA : accommodationB,
            organizationId === organizationA ? vacancyA : vacancyB,
            organizationId === organizationA ? applicationA : applicationB,
            organizationId === organizationA ? candidateA : candidateB,
            organizationId === organizationA ? coordinatorA : coordinatorB,
          ],
        );
      });
    }

    const withoutOrganization = await app.pool.query('SELECT id FROM recruiting.requisitions');
    assert.equal(withoutOrganization.rowCount, 0);
    const vacanciesWithoutOrganization = await app.pool.query('SELECT id FROM recruiting.vacancies');
    assert.equal(vacanciesWithoutOrganization.rowCount, 0);
    const decisionsWithoutOrganization = await app.pool.query('SELECT id FROM recruiting.shortlist_decisions');
    assert.equal(decisionsWithoutOrganization.rowCount, 0);
    const assessmentsWithoutOrganization = await app.pool.query('SELECT id FROM recruiting.assessment_decisions');
    assert.equal(assessmentsWithoutOrganization.rowCount, 0);
    const accommodationWithoutOrganization = await app.pool.query('SELECT id FROM recruiting.accommodation_requests');
    assert.equal(accommodationWithoutOrganization.rowCount, 0);
    const assignmentsWithoutOrganization = await app.pool.query('SELECT application_id FROM recruiting.accommodation_assignments');
    assert.equal(assignmentsWithoutOrganization.rowCount, 0);
    const visibleAssignmentsA = await withOrganization(app, contextA, async (_transaction, client) =>
      client.query<{ application_id: string; candidate_principal_id: string; coordinator_principal_id: string }>(
        'SELECT application_id, candidate_principal_id, coordinator_principal_id FROM recruiting.accommodation_assignments ORDER BY application_id',
      ),
    );
    assert.deepEqual(visibleAssignmentsA.rows, [{
      application_id: applicationA,
      candidate_principal_id: candidateA,
      coordinator_principal_id: coordinatorA,
    }]);
    const visibleAccommodationA = await withOrganization(app, contextA, async (_transaction, client) =>
      client.query<{ id: string; requester_principal_id: string; coordinator_principal_id: string; requested_adjustment: string }>(
        'SELECT id, requester_principal_id, coordinator_principal_id, requested_adjustment FROM recruiting.accommodation_requests ORDER BY id',
      ),
    );
    assert.deepEqual(visibleAccommodationA.rows, [{
      id: accommodationA,
      requester_principal_id: candidateA,
      coordinator_principal_id: coordinatorA,
      requested_adjustment: 'Use an accessible assessment format',
    }]);
    const visibleAccommodationB = await withOrganization(app, contextB, async (_transaction, client) =>
      client.query<{ id: string }>('SELECT id FROM recruiting.accommodation_requests ORDER BY id'),
    );
    assert.deepEqual(visibleAccommodationB.rows, [{ id: accommodationB }]);
    const visibleVacanciesA = await withOrganization(app, contextA, async (_transaction, client) =>
      client.query<{ id: string; requisition_id: string; access_needs_contact: string }>('SELECT id, requisition_id, access_needs_contact FROM recruiting.vacancies ORDER BY id'),
    );
    assert.deepEqual(visibleVacanciesA.rows, [{
      id: vacancyA,
      requisition_id: requisitionA,
      access_needs_contact: 'https://jobs.example.test/accessibility',
    }]);
    const visibleVacanciesB = await withOrganization(app, contextB, async (_transaction, client) =>
      client.query<{ id: string; requisition_id: string }>('SELECT id, requisition_id FROM recruiting.vacancies ORDER BY id'),
    );
    assert.deepEqual(visibleVacanciesB.rows, [{ id: vacancyB, requisition_id: requisitionB }]);
    const visibleDecisionsA = await withOrganization(app, contextA, async (_transaction, client) =>
      client.query<{ id: string; vacancy_id: string }>('SELECT id, vacancy_id FROM recruiting.shortlist_decisions ORDER BY id'),
    );
    assert.deepEqual(visibleDecisionsA.rows, [{ id: decisionA, vacancy_id: vacancyA }]);
    const visibleDecisionsB = await withOrganization(app, contextB, async (_transaction, client) =>
      client.query<{ id: string; vacancy_id: string }>('SELECT id, vacancy_id FROM recruiting.shortlist_decisions ORDER BY id'),
    );
    assert.deepEqual(visibleDecisionsB.rows, [{ id: decisionB, vacancy_id: vacancyB }]);
    const visibleAssessmentsA = await withOrganization(app, contextA, async (_transaction, client) =>
      client.query<{ id: string; vacancy_id: string; outcome: string; required_reviewer_id: string }>('SELECT id, vacancy_id, outcome, required_reviewer_id FROM recruiting.assessment_decisions ORDER BY id'),
    );
    assert.deepEqual(visibleAssessmentsA.rows, [{
      id: assessmentA,
      vacancy_id: vacancyA,
      outcome: 'Advance to final interview',
      required_reviewer_id: 'manager-a',
    }]);
    const visibleAssessmentsB = await withOrganization(app, contextB, async (_transaction, client) =>
      client.query<{ id: string; vacancy_id: string }>('SELECT id, vacancy_id FROM recruiting.assessment_decisions ORDER BY id'),
    );
    assert.deepEqual(visibleAssessmentsB.rows, [{ id: assessmentB, vacancy_id: vacancyB }]);
    const visibleA = await withOrganization(app, contextA, async (_transaction, client) =>
      client.query<{ id: string; role_title: string }>('SELECT id, role_title FROM recruiting.requisitions ORDER BY id'),
    );
    assert.deepEqual(visibleA.rows, [{ id: requisitionA, role_title: 'People Operations Manager' }]);
    const visibleB = await withOrganization(app, contextB, async (_transaction, client) =>
      client.query<{ id: string; role_title: string }>('SELECT id, role_title FROM recruiting.requisitions ORDER BY id'),
    );
    assert.deepEqual(visibleB.rows, [{ id: requisitionB, role_title: 'Finance Manager' }]);

    await assert.rejects(withOrganization(app, contextA, async (_transaction, client) => {
      await client.query(
        `INSERT INTO recruiting.requisitions
           (organization_id, id, role_title, approved_budget_reference, location, hiring_manager_id, status, opened_at, opened_by_principal_id)
         VALUES ($1, $2, 'Unauthorized cross-tenant role', 'approved-budget-2', 'Denver, Colorado', 'manager-a', 'sourcing', '2026-01-01T00:00:00Z', 'recruiter-a')`,
        [organizationB, randomUUID()],
      );
    }));
    await assert.rejects(withOrganization(app, contextA, async (_transaction, client) => {
      await client.query(
        `INSERT INTO recruiting.vacancies
           (organization_id, id, requisition_id, essential_criteria, application_steps, application_route, access_needs_contact, published_at)
         VALUES ($1, $2, $3, '["Unapproved"]'::jsonb, '["Submit"]'::jsonb, 'https://jobs.example.test/apply', 'https://jobs.example.test/accessibility', '2026-01-02T00:00:00Z')`,
        [organizationB, randomUUID(), requisitionB],
      );
    }));
    await assert.rejects(withOrganization(app, contextA, async (_transaction, client) => {
      await client.query(
        `INSERT INTO recruiting.shortlist_decisions
           (organization_id, id, vacancy_id, application_id, decision, reason, criteria, evidence, recorded_at)
         VALUES ($1, $2, $3, $4, 'shortlisted', 'Cross-tenant decision', '["People experience"]'::jsonb, '[{"criterion":"People experience","evidence":"Relevant work"}]'::jsonb, '2026-01-03T00:00:00Z')`,
        [organizationB, randomUUID(), vacancyB, randomUUID()],
      );
    }));
    await assert.rejects(withOrganization(app, contextA, async (_transaction, client) => {
      await client.query(
        `INSERT INTO recruiting.assessment_decisions
           (organization_id, id, vacancy_id, application_id, outcome, criteria, evidence, required_reviewer_id, recorded_at)
         VALUES ($1, $2, $3, $4, 'Cross-tenant outcome', '["People experience"]'::jsonb, '[{"criterion":"People experience","evidence":"Relevant work"}]'::jsonb, NULL, '2026-01-04T00:00:00Z')`,
        [organizationB, randomUUID(), vacancyB, randomUUID()],
      );
    }));

    await assert.rejects(withOrganization(app, contextA, async (_transaction, client) => {
      await client.query(
        `INSERT INTO recruiting.accommodation_assignments
           (organization_id, application_id, vacancy_id, candidate_principal_id, coordinator_principal_id, assigned_by_principal_id, assigned_at)
         VALUES ($1, $2, $3, $4, $5, $6, '2026-01-04T12:00:00Z')`,
        [organizationB, randomUUID(), vacancyB, randomUUID(), randomUUID(), randomUUID()],
      );
    }));
    await assert.rejects(withOrganization(app, contextA, async (_transaction, client) => {
      await client.query(
        `INSERT INTO recruiting.accommodation_requests
           (organization_id, id, vacancy_id, application_id, requester_principal_id, coordinator_principal_id, requested_adjustment, selection_logistics, received_at)
         VALUES ($1, $2, $3, $4, $5, $6, 'Cross-tenant adjustment', 'Cross-tenant logistics', '2026-01-05T00:00:00Z')`,
        [organizationB, randomUUID(), vacancyB, randomUUID(), randomUUID(), randomUUID()],
      );
    }));
    const security = await owner.pool.query<{ relname: string; relrowsecurity: boolean; relforcerowsecurity: boolean; owner: string }>(`
      SELECT c.relname, c.relrowsecurity, c.relforcerowsecurity, pg_get_userbyid(c.relowner) AS owner
      FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
      WHERE n.nspname='recruiting' AND c.relname IN ('requisitions', 'vacancies', 'shortlist_decisions', 'assessment_decisions', 'accommodation_requests', 'accommodation_assignments') AND c.relkind='r'
      ORDER BY c.relname
    `);
    assert.deepEqual(security.rows.map(({ relname, relrowsecurity, relforcerowsecurity, owner }) =>
      ({ relname, relrowsecurity, relforcerowsecurity, ownerIsApp: owner === 'wyatt_app' })),
    [
      { relname: 'accommodation_assignments', relrowsecurity: true, relforcerowsecurity: true, ownerIsApp: false },
      { relname: 'accommodation_requests', relrowsecurity: true, relforcerowsecurity: true, ownerIsApp: false },
      { relname: 'assessment_decisions', relrowsecurity: true, relforcerowsecurity: true, ownerIsApp: false },
      { relname: 'requisitions', relrowsecurity: true, relforcerowsecurity: true, ownerIsApp: false },
      { relname: 'shortlist_decisions', relrowsecurity: true, relforcerowsecurity: true, ownerIsApp: false },
      { relname: 'vacancies', relrowsecurity: true, relforcerowsecurity: true, ownerIsApp: false },
    ]);
  } finally {
    await withOrganization(owner, contextA, async (_transaction, client) => {
      await client.query('DELETE FROM organization.workspaces WHERE organization_id=$1', [organizationA]);
    });
    await withOrganization(owner, contextB, async (_transaction, client) => {
      await client.query('DELETE FROM organization.workspaces WHERE organization_id=$1', [organizationB]);
    });
    await Promise.all([owner.close(), app.close()]);
  }
});
