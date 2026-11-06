import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { ExecutionContext, OrganizationId, PrincipalId } from '@wyatt/kernel';
import type { EmployeeProfile } from '../src/index.js';
import {
  getOwnEmployeeProfile,
  type EmployeeOwnProfileReader,
} from '../src/application/get-own-employee-profile.js';

const organizationId = '11111111-1111-4111-8111-111111111112' as OrganizationId;
const employeePrincipalId = 'wyatt-employee-728' as PrincipalId;
const now = new Date('2026-03-01T09:30:00.000Z');
const profile: EmployeeProfile = {
  id: '11111111-1111-4111-8111-111111111113',
  organizationId,
  personId: 'person-internal-104',
  role: 'People Operations Manager',
  managerId: 'manager-internal-209',
  workLocation: 'Toronto, Ontario',
  engagementCategory: 'employee',
  occupation: 'Human Resources Specialist',
  jobTitle: 'Workforce Operations Lead',
};

function context(kind: 'user' | 'client' = 'user'): ExecutionContext {
  return {
    organizationId,
    principal: { id: employeePrincipalId, kind, permissions: [] },
    now,
  };
}

test('a linked employee sees only the profile fields intended for employee review', async () => {
  const result = await getOwnEmployeeProfile(context(), {
    async getOwn() {
      return profile;
    },
  });

  assert.deepEqual(result, {
    ok: true,
    value: {
      role: 'People Operations Manager',
      workLocation: 'Toronto, Ontario',
      engagementCategory: 'employee',
      occupation: 'Human Resources Specialist',
      jobTitle: 'Workforce Operations Lead',
    },
  });
});

test('an employee without an account-to-profile link cannot read a profile', async () => {
  let readAttempted = false;
  const reader: EmployeeOwnProfileReader = {
    async getOwn() {
      readAttempted = true;
      return undefined;
    },
  };
  const result = await getOwnEmployeeProfile(context(), reader);

  assert.deepEqual(result, { ok: false, error: { code: 'not_found' } });
  assert.equal(readAttempted, true);
});

test('a client principal cannot read an employee profile as a worker', async () => {
  let readAttempted = false;
  const result = await getOwnEmployeeProfile(context('client'), {
    async getOwn() {
      readAttempted = true;
      return profile;
    },
  });

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(readAttempted, false);
});
