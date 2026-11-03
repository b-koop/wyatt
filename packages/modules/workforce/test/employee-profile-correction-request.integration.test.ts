import { strict as assert } from 'node:assert';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { createDatabase, withOrganization } from '@wyatt/db';
import { migrateModule } from '@wyatt/db/migrate';
import type { ExecutionContext, OrganizationId, PrincipalId } from '@wyatt/kernel';
import {
  listPendingEmployeeProfileCorrectionRequests,
  submitEmployeeProfileCorrectionRequest,
} from '../src/application/employee-profile-correction-request.js';
import { CORRECT_EMPLOYEE_PROFILE_PERMISSION } from '../src/application/employee-correction.js';
import {
  LINK_EMPLOYEE_PROFILE_ACCOUNT_PERMISSION,
  linkEmployeeProfileAccount,
} from '../src/application/link-employee-profile-account.js';
import { workforceMigrations } from '../src/migrations.js';
import { PostgresEmployeeProfileRepository } from '../src/infrastructure/postgres-employee-profile-repository.js';
import { PostgresEmployeeProfileAccountRepository } from '../src/infrastructure/postgres-employee-profile-account-repository.js';

const ownerUrl = process.env.DATABASE_OWNER_URL;
const appUrl = process.env.DATABASE_APP_URL;
if (!ownerUrl || !appUrl) throw new Error('DATABASE_OWNER_URL and DATABASE_APP_URL are required for workforce correction request integration tests');

test('Postgres keeps employee correction requests pending and visible only in the active organization', async () => {
  await migrateModule(ownerUrl, 'workforce', workforceMigrations);
  const owner = createDatabase(ownerUrl);
  const app = createDatabase(appUrl);
  const organizationA = randomUUID() as OrganizationId;
  const organizationB = randomUUID() as OrganizationId;
  const profileA = randomUUID();
  const profileB = randomUUID();
  const employeePrincipalId = `wyatt-${randomUUID()}` as PrincipalId;
  const administratorPrincipalId = `wyatt-admin-${randomUUID()}` as PrincipalId;
  const now = new Date('2026-03-01T09:30:00.000Z');
  const employeeContext = (organizationId: OrganizationId): ExecutionContext => ({
    organizationId,
    principal: { id: employeePrincipalId, kind: 'user', permissions: [] },
    now,
  });
  const profileValues = (organizationId: OrganizationId, id: string, role: string) => [
    organizationId, id, `person-${randomUUID()}`, role, `manager-${randomUUID()}`,
    'Toronto, Ontario', 'employee', 'Human Resources Specialist', 'Workforce Operations Lead',
  ];

  try {
    for (const [organizationId, profileId, role] of [
      [organizationA, profileA, 'People Operations Manager'],
      [organizationB, profileB, 'Finance Manager'],
    ] as const) {
      await withOrganization(owner, { organizationId }, async (_transaction, client) => {
        await client.query(
          'INSERT INTO workforce.employee_profiles (organization_id,id,person_id,role,manager_id,work_location,engagement_category,occupation,job_title) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)',
          profileValues(organizationId, profileId, role),
        );
      });
    }

    const administratorContext: ExecutionContext = {
      organizationId: organizationA,
      principal: {
        id: administratorPrincipalId,
        kind: 'user',
        permissions: [LINK_EMPLOYEE_PROFILE_ACCOUNT_PERMISSION],
      },
      now,
    };
    const accountLink = await withOrganization(app, administratorContext, (transaction) =>
      linkEmployeeProfileAccount(administratorContext, {
        employeeProfileId: profileA,
        employeePrincipalId,
      }, new PostgresEmployeeProfileAccountRepository(transaction)),
    );
    assert.deepEqual(accountLink, {
      ok: true,
      value: {
        organizationId: organizationA,
        employeeProfileId: profileA,
        employeePrincipalId,
        linkedByPrincipalId: administratorPrincipalId,
        linkedAt: now,
      },
    });

    const ownContext = employeeContext(organizationA);
    const submission = await withOrganization(app, ownContext, (transaction) => {
      const repository = new PostgresEmployeeProfileRepository(transaction);
      return submitEmployeeProfileCorrectionRequest(ownContext, {
        field: 'occupation',
        proposedValue: 'Human Resources Consultant',
      }, repository, repository);
    });
    if (!submission.ok) throw new Error(`Expected linked employee correction request, received ${submission.error.code}`);
    assert.deepEqual(submission.value, {
      requestId: submission.value.requestId,
      field: 'occupation',
      proposedValue: 'Human Resources Consultant',
      status: 'pending',
    });

    const reviewerContext: ExecutionContext = {
      organizationId: organizationA,
      principal: {
        id: administratorPrincipalId,
        kind: 'user',
        permissions: [CORRECT_EMPLOYEE_PROFILE_PERMISSION],
      },
      now,
    };
    const pendingForReviewer = await withOrganization(app, reviewerContext, (transaction) =>
      listPendingEmployeeProfileCorrectionRequests(
        reviewerContext,
        profileA,
        new PostgresEmployeeProfileRepository(transaction),
      ),
    );
    assert.deepEqual(pendingForReviewer, {
      ok: true,
      value: [{
        requestId: submission.value.requestId,
        profileId: profileA,
        field: 'occupation',
        proposedValue: 'Human Resources Consultant',
        status: 'pending',
        submittedAt: now,
      }],
    });

    const samePrincipalInOtherOrganization = employeeContext(organizationB);
    const crossOrganizationSubmission = await withOrganization(app, samePrincipalInOtherOrganization, (transaction) => {
      const repository = new PostgresEmployeeProfileRepository(transaction);
      return submitEmployeeProfileCorrectionRequest(samePrincipalInOtherOrganization, {
        field: 'occupation',
        proposedValue: 'Other organization value',
      }, repository, repository);
    });
    assert.deepEqual(crossOrganizationSubmission, { ok: false, error: { code: 'not_found' } });

    const otherOrganizationRequests = await withOrganization(app, {
      ...reviewerContext,
      organizationId: organizationB,
    }, (transaction) =>
      listPendingEmployeeProfileCorrectionRequests(
        { ...reviewerContext, organizationId: organizationB },
        profileA,
        new PostgresEmployeeProfileRepository(transaction),
      ),
    );
    assert.deepEqual(otherOrganizationRequests, { ok: true, value: [] });

    const tableSecurity = await withOrganization(owner, { organizationId: organizationA }, async (_transaction, client) =>
      client.query<{ readonly relrowsecurity: boolean; readonly relforcerowsecurity: boolean }>(`
        SELECT relrowsecurity, relforcerowsecurity
        FROM pg_class
        WHERE oid = 'workforce.employee_profile_correction_requests'::regclass
      `),
    );
    assert.deepEqual(tableSecurity.rows, [{ relrowsecurity: true, relforcerowsecurity: true }]);
  } finally {
    for (const organizationId of [organizationA, organizationB]) {
      await withOrganization(owner, { organizationId }, async (_transaction, client) => {
        await client.query('DELETE FROM workforce.employee_profile_correction_requests WHERE organization_id=$1', [organizationId]);
        await client.query('DELETE FROM workforce.employee_profile_account_links WHERE organization_id=$1', [organizationId]);
        await client.query('DELETE FROM workforce.employee_profiles WHERE organization_id=$1', [organizationId]);
      });
    }
    await Promise.all([owner.close(), app.close()]);
  }
});
