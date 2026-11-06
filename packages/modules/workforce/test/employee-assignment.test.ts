import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { ExecutionContext } from '@wyatt/kernel';
import {
  listEmployeeProfileAssignmentHistory,
  updateEmployeeProfileAssignment,
} from '../src/application/employee-assignment.js';
import type { EmployeeAssignmentRepository } from '../src/application/employee-assignment.js';

const context: ExecutionContext = {
  organizationId: 'organization-a' as ExecutionContext['organizationId'],
  principal: {
    id: 'administrator-a' as ExecutionContext['principal']['id'],
    kind: 'user',
    permissions: [],
  },
  now: new Date('2026-01-01T00:00:00.000Z'),
};

const repository: EmployeeAssignmentRepository = {
  async update() {
    throw new Error('Unauthorized update reached the repository');
  },
  async listAssignmentHistory() {
    throw new Error('Unauthorized history read reached the repository');
  },
};

test('does not update a worker assignment without the assignment-update permission', async () => {
  const result = await updateEmployeeProfileAssignment(context, {
    profileId: 'profile-a',
    managerId: 'manager-b',
    workLocation: 'Vancouver, British Columbia',
  }, repository);

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
});

test('does not reveal prior worker assignments without the history-review permission', async () => {
  const result = await listEmployeeProfileAssignmentHistory(context, 'profile-a', repository);

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
});
