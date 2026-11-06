import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { ExecutionContext, OrganizationId, PrincipalId } from '@wyatt/kernel';
import {
  LINK_EMPLOYEE_PROFILE_ACCOUNT_PERMISSION,
  linkEmployeeProfileAccount,
} from '../src/application/link-employee-profile-account.js';
import type {
  EmployeeProfileAccountLink,
  EmployeeProfileAccountLinkRepository,
} from '../src/application/link-employee-profile-account.js';

const organizationId = '11111111-1111-4111-8111-111111111112' as OrganizationId;
const employeeProfileId = '11111111-1111-4111-8111-111111111113';
const employeePrincipalId = 'wyatt-employee-728' as PrincipalId;
const administratorId = 'wyatt-administrator-104' as PrincipalId;
const now = new Date('2026-03-01T09:30:00.000Z');

function context(permissions: readonly string[] = [LINK_EMPLOYEE_PROFILE_ACCOUNT_PERMISSION]): ExecutionContext {
  return {
    organizationId,
    principal: { id: administratorId, kind: 'user', permissions },
    now,
  };
}

function linkRecord(overrides: Partial<EmployeeProfileAccountLink> = {}): EmployeeProfileAccountLink {
  return {
    organizationId,
    employeeProfileId,
    employeePrincipalId,
    linkedByPrincipalId: administratorId,
    linkedAt: now,
    ...overrides,
  };
}

test('an authorized administrator links an employee account to its workforce profile', async () => {
  let persisted: EmployeeProfileAccountLink | undefined;
  const result = await linkEmployeeProfileAccount(context(), { employeeProfileId, employeePrincipalId }, {
    async link(record) {
      persisted = record;
      return { status: 'linked', value: record };
    },
  });

  assert.deepEqual(result, { ok: true, value: linkRecord() });
  assert.deepEqual(persisted, linkRecord());
});

test('an employee account cannot be linked to a second workforce profile in the same organization', async () => {
  const result = await linkEmployeeProfileAccount(context(), { employeeProfileId, employeePrincipalId }, {
    async link() {
      return { status: 'conflict' };
    },
  });

  assert.deepEqual(result, { ok: false, error: { code: 'conflict' } });
});

test('a principal without employee-profile linking authority cannot link an account', async () => {
  let persistenceAttempted = false;
  const result = await linkEmployeeProfileAccount(context([]), { employeeProfileId, employeePrincipalId }, {
    async link() {
      persistenceAttempted = true;
      return { status: 'linked', value: linkRecord() };
    },
  });

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(persistenceAttempted, false);
});
test('a client principal cannot link an employee account even when it has the linking permission', async () => {
  let persistenceAttempted = false;
  const clientContext: ExecutionContext = {
    ...context(),
    principal: { ...context().principal, kind: 'client' },
  };
  const result = await linkEmployeeProfileAccount(clientContext, { employeeProfileId, employeePrincipalId }, {
    async link() {
      persistenceAttempted = true;
      return { status: 'linked', value: linkRecord() };
    },
  });

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(persistenceAttempted, false);
});

test('an administrator cannot link an account to a workforce profile in another organization', async () => {
  const result = await linkEmployeeProfileAccount(context(), { employeeProfileId, employeePrincipalId }, {
    async link() {
      return { status: 'profile_not_found' };
    },
  });

  assert.deepEqual(result, { ok: false, error: { code: 'not_found' } });
});

test('an account link requires a valid profile identifier and a non-empty Wyatt principal identifier', async () => {
  let persistenceAttempted = false;
  const repository: EmployeeProfileAccountLinkRepository = {
    async link() {
      persistenceAttempted = true;
      return { status: 'linked', value: linkRecord() };
    },
  };

  const invalidProfile = await linkEmployeeProfileAccount(context(), { employeeProfileId: 'not-a-uuid', employeePrincipalId }, repository);
  const invalidPrincipal = await linkEmployeeProfileAccount(context(), { employeeProfileId, employeePrincipalId: '   ' }, repository);

  assert.deepEqual(invalidProfile, { ok: false, error: { code: 'invalid_input' } });
  assert.deepEqual(invalidPrincipal, { ok: false, error: { code: 'invalid_input' } });
  assert.equal(persistenceAttempted, false);
});
