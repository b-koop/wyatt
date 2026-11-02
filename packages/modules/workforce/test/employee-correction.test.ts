import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { ExecutionContext } from '@wyatt/kernel';
import {
  correctEmployeeProfile,
  listEmployeeProfileCorrectionHistory,
} from '../src/application/employee-correction.js';
import type { EmployeeCorrectionRepository } from '../src/application/employee-correction.js';
import type { CorrectEmployeeProfileInput } from '../src/index.js';

const context: ExecutionContext = {
  organizationId: 'organization-a' as ExecutionContext['organizationId'],
  principal: {
    id: 'administrator-a' as ExecutionContext['principal']['id'],
    kind: 'user',
    permissions: [],
  },
  now: new Date('2026-01-01T00:00:00.000Z'),
};

const correction: CorrectEmployeeProfileInput = {
  profileId: 'profile-a',
  decisionDate: '2026-02-15',
  correctedProfile: {
    personId: 'person-corrected',
    role: 'People Operations Manager',
    managerId: 'manager-a',
    workLocation: 'Calgary, Alberta',
    engagementCategory: 'employee',
    occupation: 'Human Resources Consultant',
    jobTitle: 'Workforce Operations Lead',
  },
};

const repository: EmployeeCorrectionRepository = {
  async correct() {
    throw new Error('Unauthorized correction reached the repository');
  },
  async listCorrectionHistory() {
    throw new Error('Unauthorized correction-history read reached the repository');
  },
};

test('does not record a worker-profile correction without correction permission', async () => {
  const result = await correctEmployeeProfile(context, correction, repository);

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
});

test('does not disclose correction decisions without correction-history permission', async () => {
  const result = await listEmployeeProfileCorrectionHistory(context, 'profile-a', repository);

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
});
