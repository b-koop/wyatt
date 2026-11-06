import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { ExecutionContext } from '@wyatt/kernel';
import {
  listFutureEmployeeAssignments,
  scheduleFutureEmployeeAssignment,
  type FutureEmployeeAssignmentRepository,
} from '../src/application/future-employee-assignment.js';
import type { ScheduleFutureEmployeeAssignmentInput } from '../src/index.js';

const context: ExecutionContext = {
  organizationId: 'organization-a' as ExecutionContext['organizationId'],
  principal: {
    id: 'administrator-a' as ExecutionContext['principal']['id'],
    kind: 'user',
    permissions: [],
  },
  now: new Date('2026-01-01T00:00:00.000Z'),
};

const assignment: ScheduleFutureEmployeeAssignmentInput = {
  profileId: 'profile-a',
  effectiveDate: '2099-01-01',
  managerId: 'manager-b',
  workLocation: 'Vancouver, British Columbia',
};

const repository: FutureEmployeeAssignmentRepository = {
  async schedule() {
    throw new Error('Unauthorized future assignment reached the repository');
  },
  async list() {
    throw new Error('Unauthorized future assignment review reached the repository');
  },
};

test('does not schedule a future worker assignment without scheduling permission', async () => {
  const result = await scheduleFutureEmployeeAssignment(context, assignment, repository);

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
});

test('does not disclose a future worker assignment without reviewer permission', async () => {
  const result = await listFutureEmployeeAssignments(context, 'profile-a', repository);

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
});
