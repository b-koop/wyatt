import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { PerformanceObjective, RecordOwnPerformanceObjectiveInput } from '../src/contracts.js';
import type { PerformanceObjectiveRepository } from '../src/application/ports.js';
import { recordOwnPerformanceObjective } from '../src/application/record-own-performance-objective.js';

const context: ExecutionContext = {
  organizationId: 'organization-a' as ExecutionContext['organizationId'],
  principal: {
    id: 'worker-a' as ExecutionContext['principal']['id'],
    kind: 'user',
    permissions: ['talent.objective.record.own'],
  },
  now: new Date('2026-02-06T00:00:00.000Z'),
};

const objective: RecordOwnPerformanceObjectiveInput = {
  objective: 'Improve role-specific handoff quality',
  successMeasure: 'Record 10 complete handoffs by the review date',
  reviewDate: '2026-09-30',
};

test('a worker sees the agreed objective, success measure, and review date', async () => {
  let saved: PerformanceObjective | undefined;
  const repository: PerformanceObjectiveRepository = {
    async create(organizationId, workerPrincipalId, input, recordedAt) {
      saved = {
        id: '00000000-0000-4000-8000-000000000002',
        organizationId,
        workerPrincipalId,
        ...input,
        recordedAt,
      };
      return saved;
    },
  };

  const result = await recordOwnPerformanceObjective(context, objective, repository);

  assert.deepEqual(result, { ok: true, value: saved });
  assert.equal(saved?.objective, objective.objective);
  assert.equal(saved?.successMeasure, objective.successMeasure);
  assert.equal(saved?.reviewDate, objective.reviewDate);
  assert.equal(saved?.workerPrincipalId, context.principal.id);
  assert.equal(saved?.recordedAt.toISOString(), context.now.toISOString());
});

test('a worker without objective-recording authority cannot record an objective', async () => {
  let recorded = false;
  const result = await recordOwnPerformanceObjective({
    ...context,
    principal: { ...context.principal, permissions: [] },
  }, objective, {
    async create() {
      recorded = true;
      throw new Error('A worker without objective-recording authority must not record an objective');
    },
  });

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(recorded, false);
});

test('a client identity cannot record a worker performance objective', async () => {
  let recorded = false;
  const result = await recordOwnPerformanceObjective({
    ...context,
    principal: {
      id: 'client-a' as ExecutionContext['principal']['id'],
      kind: 'client',
      permissions: ['talent.objective.record.own'],
    },
  }, objective, {
    async create() {
      recorded = true;
      throw new Error('A client identity must not record a worker performance objective');
    },
  });

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(recorded, false);
});

test('an objective without a success measure is rejected before persistence', async () => {
  let recorded = false;
  const result = await recordOwnPerformanceObjective(context, { ...objective, successMeasure: ' ' }, {
    async create() {
      recorded = true;
      throw new Error('An objective without a success measure must not be recorded');
    },
  });

  assert.deepEqual(result, { ok: false, error: { code: 'invalid_input' } });
  assert.equal(recorded, false);
});

test('an objective with an invalid review date is rejected before persistence', async () => {
  let recorded = false;
  const result = await recordOwnPerformanceObjective(context, { ...objective, reviewDate: '2026-02-30' }, {
    async create() {
      recorded = true;
      throw new Error('An invalid objective review date must not be recorded');
    },
  });

  assert.deepEqual(result, { ok: false, error: { code: 'invalid_input' } });
  assert.equal(recorded, false);
});
