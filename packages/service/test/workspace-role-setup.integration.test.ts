import { strict as assert } from 'node:assert';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { createDatabase, withOrganization } from '@wyatt/db';
import type { ExecutionContext, OrganizationId, Principal, Result } from '@wyatt/kernel';
import { createWyattApplication } from '../src/index.js';

function requireValue<T>(result: Result<T>): T {
  if (!result.ok) assert.fail(`Expected success, received ${result.error.code}`);
  return result.value;
}

function account(prefix: string, permissions: readonly string[] = []): Principal {
  const id = `${prefix}-${randomUUID()}` as Principal['id'];
  return { id, kind: 'user', permissions, verifiedContactEmail: `${id}@example.test` };
}

test('Wyatt resolves and revokes workspace roles for verified linked staff through the initial administrator', async () => {
  const ownerUrl = process.env.DATABASE_OWNER_URL;
  const appUrl = process.env.DATABASE_APP_URL;
  assert.ok(ownerUrl && appUrl, 'DATABASE_OWNER_URL and DATABASE_APP_URL are required for workspace-role integration tests');

  const owner = createDatabase(ownerUrl);
  const app = createDatabase(appUrl);
  const wyatt = createWyattApplication({ database: app, organizationBaseDomain: 'localtest.me' });
  const organizations: OrganizationId[] = [];
  const adminPermissions = [
    'organization.create',
    'workforce.employee_profile.create',
    'workforce.employee_profile.account_link',
    'timekeeping.time_away.policy.register',
  ];
  const administrator = account('initial-administrator', adminPermissions);
  const otherAdministrator = account('other-administrator', adminPermissions);
  const staff = account('linked-employee');
  const now = new Date('2026-06-01T12:00:00Z');

  async function createWorkspace(principal: Principal, name: string): Promise<ExecutionContext> {
    const workspace = requireValue(await wyatt.bootstrap.organization.createWorkspace(principal, {
      name,
      primaryOperatingJurisdiction: 'Ontario, Canada',
    }));
    organizations.push(workspace.id);
    return { organizationId: workspace.id, principal, now };
  }

  async function linkEmployee(context: ExecutionContext, principal: Principal) {
    const profile = requireValue(await wyatt.modules.workforce.createEmployeeProfile(context, {
      personId: randomUUID(),
      role: 'Staff',
      managerId: 'manager',
      engagementCategory: 'employee',
      occupation: 'Office administrator',
      jobTitle: 'Office administrator',
    }));
    requireValue(await wyatt.modules.workforce.linkEmployeeProfileAccount(context, {
      employeeProfileId: profile.id,
      employeePrincipalId: principal.id,
    }));
  }

  const { access, timekeeping } = wyatt.modules;
  try {
    const role = await app.pool.query<{ current_user: string; rolsuper: boolean; rolbypassrls: boolean }>(
      'SELECT current_user, rolsuper, rolbypassrls FROM pg_roles WHERE rolname = current_user',
    );
    assert.deepEqual(role.rows[0], { current_user: 'wyatt_app', rolsuper: false, rolbypassrls: false });

    const workspace = await createWorkspace(administrator, 'Harbor Works');
    const unrelated = await createWorkspace(otherAdministrator, 'Other Works');
    await linkEmployee(workspace, staff);
    await linkEmployee(workspace, administrator);

    const staffContext = { ...workspace, principal: staff };
    const unrelatedStaffContext = { ...unrelated, principal: staff };
    const employeeAssignment = { targetPrincipalId: staff.id, roleId: 'employee' } as const;
    const hrAssignment = { targetPrincipalId: staff.id, roleId: 'hr-reviewer' } as const;
    const forbidden = { ok: false, error: { code: 'forbidden' } };

    assert.deepEqual(await access.getOwnWorkspacePermissions(staffContext, {}), { ok: true, value: [] });
    assert.deepEqual(await timekeeping.listOwnTimeAwayRequests(staffContext, {}), forbidden);
    assert.deepEqual(await access.listWorkspaceRoleAssignments(staffContext, {}), forbidden);
    assert.deepEqual(await access.grantWorkspaceRole(staffContext, hrAssignment), forbidden);
    assert.deepEqual(await access.grantWorkspaceRole(workspace, {
      ...employeeAssignment, targetPrincipalId: administrator.id,
    }), forbidden);
    assert.deepEqual(await access.grantWorkspaceRole(unrelated, employeeAssignment), {
      ok: false, error: { code: 'not_found' },
    });

    assert.equal(requireValue(await access.grantWorkspaceRole(workspace, employeeAssignment)), true);
    assert.equal(requireValue(await access.grantWorkspaceRole(workspace, hrAssignment)), true);
    assert.deepEqual(requireValue(await access.listWorkspaceRoleAssignments(workspace, {})), [
      { ...employeeAssignment, grantedAt: now, grantedBy: administrator.id },
      { ...hrAssignment, grantedAt: now, grantedBy: administrator.id },
    ]);
    assert.deepEqual(await access.listWorkspaceRoleAssignments(unrelated, {}), { ok: true, value: [] });
    assert.deepEqual(await access.getOwnWorkspacePermissions(unrelatedStaffContext, {}), { ok: true, value: [] });
    assert.deepEqual(await access.getOwnWorkspacePermissions({
      ...staffContext, principal: { id: staff.id, kind: 'user', permissions: [] },
    }, {}), forbidden);

    const permissions = requireValue(await access.getOwnWorkspacePermissions(staffContext, {}));
    assert.deepEqual([...permissions].sort(), [
      'onboarding.employee.evidence.review',
      'timekeeping.time_away.read.own',
      'timekeeping.time_away.submit.own',
    ]);
    const employeeContext = { ...staffContext, principal: { ...staff, permissions } };
    const request = {
      requestReference: randomUUID(),
      policyReference: 'personal-leave',
      startDate: '2026-06-10',
      endDate: '2026-06-11',
    };
    assert.equal(requireValue(await timekeeping.registerTimeAwayPolicy(workspace, {
      policyReference: request.policyReference,
    })), true);
    const requestId = requireValue(await timekeeping.submitTimeAwayRequest(employeeContext, request));
    assert.deepEqual(requireValue(await timekeeping.listOwnTimeAwayRequests(employeeContext, {})), [
      { id: requestId, ...request, status: 'pending', submittedAt: now },
    ]);

    assert.deepEqual(await access.revokeWorkspaceRole(staffContext, employeeAssignment), forbidden);
    assert.equal(requireValue(await access.revokeWorkspaceRole(workspace, employeeAssignment)), true);
    const remainingPermissions = requireValue(await access.getOwnWorkspacePermissions(staffContext, {}));
    assert.deepEqual(remainingPermissions, ['onboarding.employee.evidence.review']);
    const revokedContext = { ...staffContext, principal: { ...staff, permissions: remainingPermissions } };
    assert.deepEqual(await timekeeping.listOwnTimeAwayRequests(revokedContext, {}), forbidden);
    assert.deepEqual(await timekeeping.submitTimeAwayRequest(revokedContext, {
      ...request, requestReference: randomUUID(),
    }), forbidden);
  } finally {
    try {
      for (const organizationId of organizations) {
        await withOrganization(owner, { organizationId }, async (_transaction, client) => {
          await client.query('DELETE FROM timekeeping.time_away_requests WHERE organization_id = $1', [organizationId]);
          await client.query('DELETE FROM timekeeping.time_away_policies WHERE organization_id = $1', [organizationId]);
          await client.query('DELETE FROM workforce.employee_profile_account_links WHERE organization_id = $1', [organizationId]);
          await client.query('DELETE FROM workforce.employee_profiles WHERE organization_id = $1', [organizationId]);
          await client.query('DELETE FROM organization.workspaces WHERE organization_id = $1', [organizationId]);
        });
      }
    } finally {
      await Promise.all([owner.close(), app.close()]);
    }
  }
});
