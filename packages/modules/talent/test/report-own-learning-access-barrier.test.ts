import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  LearningAccessBarrierReport,
  ReportOwnLearningAccessBarrierInput,
} from '../src/contracts.js';
import type { LearningAccessBarrierReportRepository } from '../src/application/ports.js';
import { reportOwnLearningAccessBarrier } from '../src/application/report-own-learning-access-barrier.js';

const context: ExecutionContext = {
  organizationId: 'organization-a' as ExecutionContext['organizationId'],
  principal: {
    id: 'worker-a' as ExecutionContext['principal']['id'],
    kind: 'user',
    permissions: ['talent.learning.access_barrier.report.own'],
  },
  now: new Date('2026-02-06T00:00:00.000Z'),
};

const report: ReportOwnLearningAccessBarrierInput = {
  assignmentReference: 'required-learning-2026-01',
  accessBarrier: 'The required training video has no captions.',
};

test('a worker sees an unresolved access report and a visible need for support', async () => {
  let saved: LearningAccessBarrierReport | undefined;
  const repository: LearningAccessBarrierReportRepository = {
    async create(organizationId, workerPrincipalId, input, recordedAt) {
      saved = {
        id: 'barrier-report-1',
        organizationId,
        workerPrincipalId,
        ...input,
        status: 'unresolved',
        supportNeeded: true,
        recordedAt,
      };
      return saved;
    },
  };

  const result = await reportOwnLearningAccessBarrier(context, report, repository);

  assert.deepEqual(result, { ok: true, value: saved });
  assert.deepEqual(saved, {
    id: 'barrier-report-1',
    organizationId: context.organizationId,
    workerPrincipalId: context.principal.id,
    ...report,
    status: 'unresolved',
    supportNeeded: true,
    recordedAt: context.now,
  });
});

test('a worker without access-barrier reporting permission cannot report a barrier', async () => {
  let persisted = false;
  const repository: LearningAccessBarrierReportRepository = {
    async create() {
      persisted = true;
      throw new Error('An unauthorized access barrier must not be persisted');
    },
  };
  const unauthorizedContext = {
    ...context,
    principal: { ...context.principal, permissions: [] },
  } as ExecutionContext;

  const result = await reportOwnLearningAccessBarrier(unauthorizedContext, report, repository);

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(persisted, false);
});

test('a client identity cannot report an access barrier as a worker', async () => {
  let persisted = false;
  const repository: LearningAccessBarrierReportRepository = {
    async create() {
      persisted = true;
      throw new Error('A client identity must not report a worker access barrier');
    },
  };
  const clientContext = {
    ...context,
    principal: { ...context.principal, kind: 'client' as const },
  } as ExecutionContext;

  const result = await reportOwnLearningAccessBarrier(clientContext, report, repository);

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(persisted, false);
});

test('an access report with a blank assignment reference or barrier is rejected before persistence', async () => {
  let persisted = false;
  const repository: LearningAccessBarrierReportRepository = {
    async create() {
      persisted = true;
      throw new Error('An invalid access barrier must not be persisted');
    },
  };
  const invalidReports = [
    { ...report, assignmentReference: '  ' },
    { ...report, accessBarrier: '\u0001' },
  ];

  for (const input of invalidReports) {
    const result = await reportOwnLearningAccessBarrier(context, input, repository);
    assert.deepEqual(result, { ok: false, error: { code: 'invalid_input' } });
  }
  assert.equal(persisted, false);
});
