import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { ExecutionContext } from '@wyatt/kernel';
import {
  getEmployeeProfileConflict,
  submitEmployeeProfileConflict,
  type EmployeeProfileConflictRepository,
} from '../src/application/employee-profile-conflict.js';
import type { SubmitEmployeeProfileConflictInput } from '../src/index.js';

const context: ExecutionContext = {
  organizationId: 'organization-a' as ExecutionContext['organizationId'],
  principal: {
    id: 'administrator-a' as ExecutionContext['principal']['id'],
    kind: 'user',
    permissions: [],
  },
  now: new Date('2026-01-01T00:00:00.000Z'),
};

const conflict: SubmitEmployeeProfileConflictInput = {
  profileId: 'profile-a',
  existingValues: { managerId: 'manager-a', workLocation: 'Toronto, Ontario' },
  existingSource: 'Approved organization record',
  proposedValues: { managerId: 'manager-b', workLocation: 'Vancouver, British Columbia' },
  proposedSource: 'Worker-submitted change',
};

const repository: EmployeeProfileConflictRepository = {
  async submit() {
    throw new Error('Unauthorized conflicting-details submission reached the repository');
  },
  async getConflict() {
    throw new Error('Unauthorized conflicting-details read reached the repository');
  },
};

test('does not submit conflicting workforce details without submission permission', async () => {
  const result = await submitEmployeeProfileConflict(context, conflict, repository);

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
});

test('does not disclose conflicting workforce details without review permission', async () => {
  const result = await getEmployeeProfileConflict(context, 'conflict-a', repository);

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
});
