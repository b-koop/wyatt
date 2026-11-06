import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { ExecutionContext } from '@wyatt/kernel';
import { createEmployeeProfile } from '../src/application/create-employee-profile.js';
import type { CreateEmployeeProfileInput, EmployeeProfile } from '../src/index.js';
import { getEmployeeProfile } from '../src/application/get-employee-profile.js';

const context: ExecutionContext = {
  organizationId: 'organization-a' as ExecutionContext['organizationId'],
  principal: {
    id: 'administrator-a' as ExecutionContext['principal']['id'],
    kind: 'user',
    permissions: ['workforce.employee_profile.create'],
  },
  now: new Date('2026-01-01T00:00:00.000Z'),
};

const details: CreateEmployeeProfileInput = {
  personId: 'person-a',
  role: 'People Operations Manager',
  managerId: 'manager-a',
  workLocation: 'Toronto, Ontario',
  engagementCategory: 'employee',
  occupation: 'Human Resources Specialist',
  jobTitle: 'Workforce Operations Lead',
};

test('creates an employee profile with a distinct engagement category, occupation, and job title', async () => {
  let persisted: EmployeeProfile | undefined;
  const result = await createEmployeeProfile(context, details, {
    async findByPersonId() {
      return false;
    },
    async create(organizationId, input) {
      persisted = { id: 'profile-a', organizationId, ...input };
      return persisted;
    },
  });

  assert.deepEqual(result, {
    ok: true,
    value: { id: 'profile-a', organizationId: 'organization-a', ...details },
  });
  assert.deepEqual(persisted, result.ok ? result.value : undefined);
});

test('does not create an employee profile without the profile-creation permission', async () => {
  let persisted = false;
  const result = await createEmployeeProfile({
    ...context,
    principal: { ...context.principal, permissions: [] },
  }, details, {
    async findByPersonId() {
      throw new Error('Unauthorized possible-match lookup reached the repository');
    },
    async create(organizationId, input) {
      persisted = true;
      return { id: 'profile-a', organizationId, ...input };
    },
  });

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(persisted, false);
});

test('denies restricted employee-profile access without the profile-read permission', async () => {
  let queried = false;
  const result = await getEmployeeProfile(context, 'profile-a', {
    async get() {
      queried = true;
      return { id: 'profile-a', organizationId: 'organization-a', ...details };
    },
  });

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(queried, false);
});

test('returns an employee profile to a principal with the profile-read permission', async () => {
  const profile: EmployeeProfile = { id: 'profile-a', organizationId: 'organization-a', ...details };
  const result = await getEmployeeProfile({
    ...context,
    principal: { ...context.principal, permissions: ['workforce.employee_profile.read'] },
  }, profile.id, {
    async get(organizationId, profileId) {
      assert.equal(organizationId, 'organization-a');
      assert.equal(profileId, profile.id);
      return profile;
    },
  });

  assert.deepEqual(result, { ok: true, value: profile });
});

test('shows a possible match and does not create a second profile for an existing person identity', async () => {
  const existing: EmployeeProfile = { id: 'profile-existing', organizationId: 'organization-a', ...details };
  let created = false;
  const result = await createEmployeeProfile(context, details, {
    async findByPersonId(organizationId, personId) {
      assert.equal(organizationId, existing.organizationId);
      assert.equal(personId, existing.personId);
      return true;
    },
    async create() {
      created = true;
      return existing;
    },
  });

  assert.deepEqual(result, {
    ok: false,
    error: { code: 'conflict', details: { possibleMatch: true } },
  });
  assert.equal(created, false);
});
