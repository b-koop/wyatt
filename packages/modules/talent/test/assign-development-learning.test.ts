import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { AssignDevelopmentLearningInput, LearningAssignment } from '../src/contracts.js';
import type { LearningAssignmentRepository } from '../src/application/ports.js';
import { assignDevelopmentLearning } from '../src/application/assign-development-learning.js';
import { getOwnDevelopmentLearningAssignments } from '../src/application/get-own-development-learning-assignments.js';

const managerContext: ExecutionContext = {
  organizationId: 'organization-a' as ExecutionContext['organizationId'],
  principal: {
    id: 'manager-a' as ExecutionContext['principal']['id'],
    kind: 'user',
    permissions: ['talent.learning.assignment.create'],
  },
  now: new Date('2026-02-06T00:00:00.000Z'),
};

const input: AssignDevelopmentLearningInput = {
  workerPrincipalId: 'worker-a' as ExecutionContext['principal']['id'],
  learningReference: 'constructive-feedback-guidance',
  purpose: 'Practice clear, constructive feedback for regular team discussions.',
  dueDate: '2026-03-15',
};

const assignment: LearningAssignment = {
  id: 'assignment-1',
  organizationId: managerContext.organizationId,
  workerPrincipalId: input.workerPrincipalId,
  learningReference: input.learningReference,
  purpose: input.purpose,
  dueDate: input.dueDate,
  assignedByPrincipalId: managerContext.principal.id,
  assignedAt: managerContext.now,
};

test('a manager assigns learning with its purpose and due date for the worker to see', async () => {
  let saved: LearningAssignment | undefined;
  const repository: LearningAssignmentRepository = {
    async create(organizationId, managerPrincipalId, value, assignedAt) {
      saved = { ...assignment, organizationId, assignedByPrincipalId: managerPrincipalId, assignedAt };
      return saved;
    },
    async getOwn() {
      return [];
    },
  };

  const result = await assignDevelopmentLearning(managerContext, input, repository);

  assert.deepEqual(result, { ok: true, value: assignment });
  assert.deepEqual(saved, assignment);
});

test('a principal without learning-assignment authority cannot assign learning to a worker', async () => {
  let persisted = false;
  const repository: LearningAssignmentRepository = {
    async create() {
      persisted = true;
      return assignment;
    },
    async getOwn() {
      return [];
    },
  };
  const unauthorizedContext = {
    ...managerContext,
    principal: { ...managerContext.principal, permissions: [] },
  } as ExecutionContext;

  const result = await assignDevelopmentLearning(unauthorizedContext, input, repository);

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(persisted, false);
});

test('a client identity cannot assign learning as a manager', async () => {
  let persisted = false;
  const repository: LearningAssignmentRepository = {
    async create() {
      persisted = true;
      return assignment;
    },
    async getOwn() {
      return [];
    },
  };
  const clientContext = {
    ...managerContext,
    principal: { ...managerContext.principal, kind: 'client' as const },
  } as ExecutionContext;

  const result = await assignDevelopmentLearning(clientContext, input, repository);

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(persisted, false);
});

test('an assignment with a blank purpose, unsafe reference, or invalid due date is rejected before persistence', async () => {
  let persisted = false;
  const repository: LearningAssignmentRepository = {
    async create() {
      persisted = true;
      return assignment;
    },
    async getOwn() {
      return [];
    },
  };
  const invalidInputs = [
    { ...input, purpose: '  ' },
    { ...input, learningReference: 'unsafe\u0000reference' },
    { ...input, dueDate: '2026-02-30' },
  ];

  for (const invalidInput of invalidInputs) {
    const result = await assignDevelopmentLearning(managerContext, invalidInput, repository);
    assert.deepEqual(result, { ok: false, error: { code: 'invalid_input' } });
  }
  assert.equal(persisted, false);
});

test('a worker sees the exact learning purpose and due date for their own assignments', async () => {
  let requestedOrganization: ExecutionContext['organizationId'] | undefined;
  let requestedWorker: ExecutionContext['principal']['id'] | undefined;
  const repository: LearningAssignmentRepository = {
    async create() {
      return assignment;
    },
    async getOwn(organizationId, workerPrincipalId) {
      requestedOrganization = organizationId;
      requestedWorker = workerPrincipalId;
      return [assignment];
    },
  };
  const workerContext: ExecutionContext = {
    ...managerContext,
    principal: {
      id: input.workerPrincipalId,
      kind: 'user',
      permissions: ['talent.learning.assignment.read.own'],
    },
  };

  const result = await getOwnDevelopmentLearningAssignments(workerContext, repository);

  assert.deepEqual(result, { ok: true, value: [assignment] });
  assert.equal(requestedOrganization, workerContext.organizationId);
  assert.equal(requestedWorker, workerContext.principal.id);
});

test('a worker without own-assignment read authority cannot read learning assignments', async () => {
  let queried = false;
  const repository: LearningAssignmentRepository = {
    async create() {
      return assignment;
    },
    async getOwn() {
      queried = true;
      return [assignment];
    },
  };
  const unauthorizedContext: ExecutionContext = {
    ...managerContext,
    principal: { ...managerContext.principal, permissions: [] },
  };

  const result = await getOwnDevelopmentLearningAssignments(unauthorizedContext, repository);

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(queried, false);
});

test('a client identity cannot read worker learning assignments', async () => {
  let queried = false;
  const repository: LearningAssignmentRepository = {
    async create() {
      return assignment;
    },
    async getOwn() {
      queried = true;
      return [assignment];
    },
  };
  const clientContext = {
    ...managerContext,
    principal: { ...managerContext.principal, kind: 'client' as const, permissions: ['talent.learning.assignment.read.own'] },
  } as ExecutionContext;

  const result = await getOwnDevelopmentLearningAssignments(clientContext, repository);

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(queried, false);
});
