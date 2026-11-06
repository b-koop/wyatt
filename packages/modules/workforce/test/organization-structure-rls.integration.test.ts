import { strict as assert } from 'node:assert';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { createDatabase, withOrganization } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import { migrateModule } from '@wyatt/db/migrate';
import { workforceMigrations } from '../src/migrations.js';
import { PostgresEmployeeProfileRepository } from '../src/infrastructure/postgres-employee-profile-repository.js';

const ownerUrl = process.env.DATABASE_OWNER_URL;
const appUrl = process.env.DATABASE_APP_URL;
if (!ownerUrl || !appUrl) throw new Error('DATABASE_OWNER_URL and DATABASE_APP_URL are required for workforce RLS integration tests');

test('Postgres workforce records isolate organization data, reject cross-tenant writes, and scope duplicate identity checks', async () => {
  await migrateModule(ownerUrl, 'workforce', workforceMigrations);
  const owner = createDatabase(ownerUrl);
  const app = createDatabase(appUrl);
  const organizationA = randomUUID() as ExecutionContext['organizationId'];
  const organizationB = randomUUID() as ExecutionContext['organizationId'];
  const unitA = randomUUID();
  const unitB = randomUUID();
  const positionA = randomUUID();
  const positionB = randomUUID();
  const profileA = randomUUID();
  const crossOrganizationPersonId = randomUUID();
  const profileB = randomUUID();
  const contractorProfileA = randomUUID();
  const contractorProfileB = randomUUID();
  const reviewA = randomUUID();
  const reviewB = randomUUID();
  const assignmentHistoryA = randomUUID();
  const assignmentHistoryB = randomUUID();
  const correctionA = randomUUID();
  const correctionB = randomUUID();
  const retentionReviewA = randomUUID();
  const retentionReviewB = randomUUID();
  const profileConflictA = randomUUID();
  const profileConflictB = randomUUID();
  const futureAssignmentA = randomUUID();
  const futureAssignmentB = randomUUID();
  const contextA = { organizationId: organizationA } satisfies Pick<ExecutionContext, 'organizationId'>;
  const contextB = { organizationId: organizationB } satisfies Pick<ExecutionContext, 'organizationId'>;

  try {
    const role = await app.pool.query<{ current_user: string; rolsuper: boolean; rolbypassrls: boolean }>(
      'SELECT current_user, (SELECT rolsuper FROM pg_roles WHERE rolname=current_user) AS rolsuper, (SELECT rolbypassrls FROM pg_roles WHERE rolname=current_user) AS rolbypassrls',
    );
    assert.equal(role.rows[0]?.current_user, 'wyatt_app');
    assert.equal(role.rows[0]?.rolsuper, false);
    assert.equal(role.rows[0]?.rolbypassrls, false);

    await withOrganization(owner, contextA, async (_transaction, client) => {
      await client.query('INSERT INTO workforce.organization_units (organization_id,id,name,update_owner_name) VALUES ($1,$2,$3,$4)', [organizationA, unitA, 'People Operations', 'Morgan Lee']);
      await client.query('INSERT INTO workforce.positions (organization_id,id,organization_unit_id,name,update_owner_name) VALUES ($1,$2,$3,$4,$5)', [organizationA, positionA, unitA, 'People Operations Lead', 'Riley Chen']);
      await client.query('INSERT INTO workforce.employee_profiles (organization_id,id,person_id,role,manager_id,work_location,engagement_category,occupation,job_title) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)', [organizationA, profileA, randomUUID(), 'People Operations Manager', randomUUID(), 'Toronto, Ontario', 'employee', 'Human Resources Specialist', 'Workforce Operations Lead']);
      await client.query('INSERT INTO workforce.employee_assignment_history (organization_id,id,profile_id,previous_manager_id,previous_work_location) VALUES ($1,$2,$3,$4,$5)', [organizationA, assignmentHistoryA, profileA, randomUUID(), 'Toronto, Ontario']);
      await client.query('INSERT INTO workforce.employee_profile_corrections (organization_id,id,profile_id,decision_date,previous_profile,corrected_profile) VALUES ($1,$2,$3,$4,$5::jsonb,$6::jsonb)', [organizationA, correctionA, profileA, '2026-01-15', JSON.stringify({ managerId: 'manager-a' }), JSON.stringify({ managerId: 'manager-b' })]);
      await client.query('INSERT INTO workforce.employee_retention_reviews (organization_id,id,profile_id,review_date,retention_basis,review_outcome) VALUES ($1,$2,$3,$4,$5,$6)', [organizationA, retentionReviewA, profileA, '2026-01-01', 'Organization policy HR-7', 'Retain']);
      await client.query('INSERT INTO workforce.employee_profile_conflicts (organization_id,id,profile_id,existing_values,existing_source,proposed_values,proposed_source) VALUES ($1,$2,$3,$4::jsonb,$5,$6::jsonb,$7)', [organizationA, profileConflictA, profileA, JSON.stringify({ managerId: 'manager-a', workLocation: 'Toronto, Ontario' }), 'Approved organization record', JSON.stringify({ managerId: 'manager-b', workLocation: 'Vancouver, British Columbia' }), 'Worker-submitted change']);
      await client.query('INSERT INTO workforce.future_employee_assignments (organization_id,id,profile_id,effective_date,manager_id,work_location) VALUES ($1,$2,$3,$4,$5,$6)', [organizationA, futureAssignmentA, profileA, '2099-01-01', randomUUID(), 'Vancouver, British Columbia']);
      await client.query('INSERT INTO workforce.contractor_profiles (organization_id,id,person_id,work_details,occupation) VALUES ($1,$2,$3,$4,$5)', [organizationA, contractorProfileA, randomUUID(), 'Payroll migration', 'Payroll systems consultant']);
      await client.query('INSERT INTO workforce.contractor_classification_reviews (organization_id,id,profile_id) VALUES ($1,$2,$3)', [organizationA, reviewA, contractorProfileA]);
    });
    await withOrganization(owner, contextB, async (_transaction, client) => {
      await client.query('INSERT INTO workforce.organization_units (organization_id,id,name,update_owner_name) VALUES ($1,$2,$3,$4)', [organizationB, unitB, 'Finance', 'Jamie Patel']);
      await client.query('INSERT INTO workforce.positions (organization_id,id,organization_unit_id,name,update_owner_name) VALUES ($1,$2,$3,$4,$5)', [organizationB, positionB, unitB, 'Finance Lead', 'Taylor Quinn']);
      await client.query('INSERT INTO workforce.employee_profiles (organization_id,id,person_id,role,manager_id,work_location,engagement_category,occupation,job_title) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)', [organizationB, profileB, crossOrganizationPersonId, 'Finance Manager', randomUUID(), 'Ottawa, Ontario', 'employee', 'Finance Specialist', 'Finance Lead']);
      await client.query('INSERT INTO workforce.employee_assignment_history (organization_id,id,profile_id,previous_manager_id,previous_work_location) VALUES ($1,$2,$3,$4,$5)', [organizationB, assignmentHistoryB, profileB, randomUUID(), 'Ottawa, Ontario']);
      await client.query('INSERT INTO workforce.employee_profile_corrections (organization_id,id,profile_id,decision_date,previous_profile,corrected_profile) VALUES ($1,$2,$3,$4,$5::jsonb,$6::jsonb)', [organizationB, correctionB, profileB, '2026-01-15', JSON.stringify({ managerId: 'manager-b' }), JSON.stringify({ managerId: 'manager-c' })]);
      await client.query('INSERT INTO workforce.employee_retention_reviews (organization_id,id,profile_id,review_date,retention_basis,review_outcome) VALUES ($1,$2,$3,$4,$5,$6)', [organizationB, retentionReviewB, profileB, '2026-01-01', 'Organization policy FIN-4', 'Retain']);
      await client.query('INSERT INTO workforce.employee_profile_conflicts (organization_id,id,profile_id,existing_values,existing_source,proposed_values,proposed_source) VALUES ($1,$2,$3,$4::jsonb,$5,$6::jsonb,$7)', [organizationB, profileConflictB, profileB, JSON.stringify({ managerId: 'manager-c', workLocation: 'Ottawa, Ontario' }), 'Approved organization record', JSON.stringify({ managerId: 'manager-d', workLocation: 'Montreal, Quebec' }), 'Worker-submitted change']);
      await client.query('INSERT INTO workforce.future_employee_assignments (organization_id,id,profile_id,effective_date,manager_id,work_location) VALUES ($1,$2,$3,$4,$5,$6)', [organizationB, futureAssignmentB, profileB, '2099-01-01', randomUUID(), 'Montreal, Quebec']);
      await client.query('INSERT INTO workforce.contractor_profiles (organization_id,id,person_id,work_details,occupation) VALUES ($1,$2,$3,$4,$5)', [organizationB, contractorProfileB, randomUUID(), 'Finance reporting', 'Finance consultant']);
      await client.query('INSERT INTO workforce.contractor_classification_reviews (organization_id,id,profile_id) VALUES ($1,$2,$3)', [organizationB, reviewB, contractorProfileB]);
    });

    const duplicateIdentityVisibleInA = await withOrganization(app, contextA, async (transaction) =>
      new PostgresEmployeeProfileRepository(transaction).findByPersonId(organizationA, crossOrganizationPersonId),
    );
    const duplicateIdentityVisibleInB = await withOrganization(app, contextB, async (transaction) =>
      new PostgresEmployeeProfileRepository(transaction).findByPersonId(organizationB, crossOrganizationPersonId),
    );
    assert.equal(duplicateIdentityVisibleInA, false);
    assert.equal(duplicateIdentityVisibleInB, true);

    const visibleA = await withOrganization(app, contextA, async (_transaction, client) => {
      const units = await client.query<{ id: string }>('SELECT id FROM workforce.organization_units ORDER BY id');
      const positions = await client.query<{ id: string }>('SELECT id FROM workforce.positions ORDER BY id');
      const profiles = await client.query<{ id: string }>('SELECT id FROM workforce.employee_profiles ORDER BY id');
      const contractors = await client.query<{ id: string }>('SELECT id FROM workforce.contractor_profiles ORDER BY id');
      const reviews = await client.query<{ id: string }>('SELECT id FROM workforce.contractor_classification_reviews ORDER BY id');
      const assignmentHistory = await client.query<{ id: string }>('SELECT id FROM workforce.employee_assignment_history ORDER BY id');
      const corrections = await client.query<{ id: string }>('SELECT id FROM workforce.employee_profile_corrections ORDER BY id');
      const retentionReviews = await client.query<{ id: string }>('SELECT id FROM workforce.employee_retention_reviews ORDER BY id');
      const profileConflicts = await client.query<{ id: string }>('SELECT id FROM workforce.employee_profile_conflicts ORDER BY id');
      const futureAssignments = await client.query<{ id: string }>('SELECT id FROM workforce.future_employee_assignments ORDER BY id');
      return {
        units: units.rows.map(({ id }) => id),
        positions: positions.rows.map(({ id }) => id),
        profiles: profiles.rows.map(({ id }) => id),
        contractors: contractors.rows.map(({ id }) => id),
        reviews: reviews.rows.map(({ id }) => id),
        assignmentHistory: assignmentHistory.rows.map(({ id }) => id),
        corrections: corrections.rows.map(({ id }) => id),
        retentionReviews: retentionReviews.rows.map(({ id }) => id),
        profileConflicts: profileConflicts.rows.map(({ id }) => id),
        futureAssignments: futureAssignments.rows.map(({ id }) => id),
      };
    });
    assert.deepEqual(visibleA, {
      units: [unitA],
      positions: [positionA],
      profiles: [profileA],
      contractors: [contractorProfileA],
      reviews: [reviewA],
      assignmentHistory: [assignmentHistoryA],
      corrections: [correctionA],
      retentionReviews: [retentionReviewA],
      profileConflicts: [profileConflictA],
      futureAssignments: [futureAssignmentA],
    });

    await assert.rejects(
      withOrganization(app, contextA, async (_transaction, client) => client.query(
        'INSERT INTO workforce.organization_units (organization_id,id,name,update_owner_name) VALUES ($1,$2,$3,$4)',
        [organizationB, randomUUID(), 'Cross-tenant unit', 'Unauthorized Owner'],
      )),
      (error: { code?: string }) => error.code === '42501',
    );
    await assert.rejects(
      withOrganization(app, contextA, async (_transaction, client) => client.query(
        'INSERT INTO workforce.employee_profiles (organization_id,id,person_id,role,manager_id,work_location,engagement_category,occupation,job_title) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)',
        [organizationB, randomUUID(), randomUUID(), 'Cross-tenant profile', randomUUID(), 'Toronto, Ontario', 'employee', 'Specialist', 'Cross-tenant Profile'],
      )),
      (error: { code?: string }) => error.code === '42501',
    );
    await assert.rejects(
      withOrganization(app, contextA, async (_transaction, client) => client.query(
        'INSERT INTO workforce.contractor_profiles (organization_id,id,person_id,work_details,occupation) VALUES ($1,$2,$3,$4,$5)',
        [organizationB, randomUUID(), randomUUID(), 'Cross-tenant work', 'Consultant'],
      )),
      (error: { code?: string }) => error.code === '42501',
    );
    await assert.rejects(
      withOrganization(app, contextA, async (_transaction, client) => client.query(
        'INSERT INTO workforce.contractor_classification_reviews (organization_id,id,profile_id) VALUES ($1,$2,$3)',
        [organizationB, randomUUID(), contractorProfileB],
      )),
      (error: { code?: string }) => error.code === '42501',
    );
    await assert.rejects(
      withOrganization(app, contextA, async (_transaction, client) => client.query(
        'INSERT INTO workforce.employee_assignment_history (organization_id,id,profile_id,previous_manager_id,previous_work_location) VALUES ($1,$2,$3,$4,$5)',
        [organizationB, randomUUID(), profileB, randomUUID(), 'Cross-tenant location'],
      )),
      (error: { code?: string }) => error.code === '42501',
    );
    await assert.rejects(
      withOrganization(app, contextA, async (_transaction, client) => client.query(
        'INSERT INTO workforce.employee_profile_corrections (organization_id,id,profile_id,decision_date,previous_profile,corrected_profile) VALUES ($1,$2,$3,$4,$5::jsonb,$6::jsonb)',
        [organizationB, randomUUID(), profileB, '2026-01-15', JSON.stringify({ managerId: 'manager-b' }), JSON.stringify({ managerId: 'manager-c' })],
      )),
      (error: { code?: string }) => error.code === '42501',
    );
    await assert.rejects(
      withOrganization(app, contextA, async (_transaction, client) => client.query(
        'INSERT INTO workforce.employee_retention_reviews (organization_id,id,profile_id,review_date,retention_basis,review_outcome) VALUES ($1,$2,$3,$4,$5,$6)',
        [organizationB, randomUUID(), profileB, '2026-01-01', 'Cross-tenant policy', 'Retain'],
      )),
      (error: { code?: string }) => error.code === '42501',
    );
    await assert.rejects(
      withOrganization(app, contextA, async (_transaction, client) => client.query(
        'INSERT INTO workforce.employee_profile_conflicts (organization_id,id,profile_id,existing_values,existing_source,proposed_values,proposed_source) VALUES ($1,$2,$3,$4::jsonb,$5,$6::jsonb,$7)',
        [organizationB, randomUUID(), profileB, JSON.stringify({ managerId: 'manager-c', workLocation: 'Ottawa, Ontario' }), 'Approved organization record', JSON.stringify({ managerId: 'manager-d', workLocation: 'Montreal, Quebec' }), 'Worker-submitted change'],
      )),
      (error: { code?: string }) => error.code === '42501',
    );
    await assert.rejects(
      withOrganization(app, contextA, async (_transaction, client) => client.query(
        'INSERT INTO workforce.future_employee_assignments (organization_id,id,profile_id,effective_date,manager_id,work_location) VALUES ($1,$2,$3,$4,$5,$6)',
        [organizationB, randomUUID(), profileB, '2099-01-01', randomUUID(), 'Cross-tenant location'],
      )),
      (error: { code?: string }) => error.code === '42501',
    );

    const unchangedB = await withOrganization(owner, contextB, async (_transaction, client) => {
      const units = await client.query<{ id: string }>('SELECT id FROM workforce.organization_units ORDER BY id');
      const positions = await client.query<{ id: string }>('SELECT id FROM workforce.positions ORDER BY id');
      const profiles = await client.query<{ id: string }>('SELECT id FROM workforce.employee_profiles ORDER BY id');
      const contractors = await client.query<{ id: string }>('SELECT id FROM workforce.contractor_profiles ORDER BY id');
      const reviews = await client.query<{ id: string }>('SELECT id FROM workforce.contractor_classification_reviews ORDER BY id');
      const assignmentHistory = await client.query<{ id: string }>('SELECT id FROM workforce.employee_assignment_history ORDER BY id');
      const corrections = await client.query<{ id: string }>('SELECT id FROM workforce.employee_profile_corrections ORDER BY id');
      const retentionReviews = await client.query<{ id: string }>('SELECT id FROM workforce.employee_retention_reviews ORDER BY id');
      const profileConflicts = await client.query<{ id: string }>('SELECT id FROM workforce.employee_profile_conflicts ORDER BY id');
      const futureAssignments = await client.query<{ id: string }>('SELECT id FROM workforce.future_employee_assignments ORDER BY id');
      return {
        units: units.rows.map(({ id }) => id),
        positions: positions.rows.map(({ id }) => id),
        profiles: profiles.rows.map(({ id }) => id),
        contractors: contractors.rows.map(({ id }) => id),
        reviews: reviews.rows.map(({ id }) => id),
        assignmentHistory: assignmentHistory.rows.map(({ id }) => id),
        corrections: corrections.rows.map(({ id }) => id),
        retentionReviews: retentionReviews.rows.map(({ id }) => id),
        profileConflicts: profileConflicts.rows.map(({ id }) => id),
        futureAssignments: futureAssignments.rows.map(({ id }) => id),
      };
    });
    assert.deepEqual(unchangedB, {
      units: [unitB],
      positions: [positionB],
      profiles: [profileB],
      contractors: [contractorProfileB],
      reviews: [reviewB],
      assignmentHistory: [assignmentHistoryB],
      corrections: [correctionB],
      retentionReviews: [retentionReviewB],
      profileConflicts: [profileConflictB],
      futureAssignments: [futureAssignmentB],
    });
  } finally {
    for (const organizationId of [organizationA, organizationB]) {
      const context = organizationId === organizationA ? contextA : contextB;
      await withOrganization(owner, context, async (_transaction, client) => {
        await client.query('DELETE FROM workforce.contractor_classification_reviews WHERE organization_id=$1', [organizationId]);
        await client.query('DELETE FROM workforce.contractor_profiles WHERE organization_id=$1', [organizationId]);
        await client.query('DELETE FROM workforce.employee_assignment_history WHERE organization_id=$1', [organizationId]);
        await client.query('DELETE FROM workforce.employee_retention_reviews WHERE organization_id=$1', [organizationId]);
        await client.query('DELETE FROM workforce.employee_profile_conflicts WHERE organization_id=$1', [organizationId]);
        await client.query('DELETE FROM workforce.employee_profile_corrections WHERE organization_id=$1', [organizationId]);
        await client.query('DELETE FROM workforce.positions WHERE organization_id=$1', [organizationId]);
        await client.query('DELETE FROM workforce.future_employee_assignments WHERE organization_id=$1', [organizationId]);
        await client.query('DELETE FROM workforce.employee_profiles WHERE organization_id=$1', [organizationId]);
        await client.query('DELETE FROM workforce.organization_units WHERE organization_id=$1', [organizationId]);
      });
    }
    await Promise.all([owner.close(), app.close()]);
  }
});
