import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { ExecutionContext } from '@wyatt/kernel';
import { createLegalHold, purgeRecruitingRecord, releaseLegalHold } from '../src/application/purge-recruiting-record.js';
import type { RecruitingLegalHoldRepository, RecruitingRecordPurgeRepository } from '../src/application/purge-recruiting-record.js';

const context: ExecutionContext = {
  organizationId: '00000000-0000-4000-8000-000000000001' as ExecutionContext['organizationId'],
  principal: {
    id: '00000000-0000-4000-8000-000000000002' as ExecutionContext['principal']['id'],
    kind: 'client',
    permissions: ['recruiting.records.purge'],
  },
  now: new Date('2026-01-08T00:00:00.000Z'),
};

const record = {
  recordType: 'requisition',
  recordId: '00000000-0000-4000-8000-000000000003',
  jobId: '00000000-0000-4000-8000-000000000006',
} as const;

test('the retention worker preserves a hiring record when an active claim hold exists', async () => {
  let purgeCalls = 0;
  const repository: RecruitingRecordPurgeRepository = {
    async hasActiveLegalHold() { return true; },
    async purgeRecord() { purgeCalls += 1; return 'purged'; },
  };

  const result = await purgeRecruitingRecord(context, record, repository);

  assert.deepEqual(result, { ok: true, value: 'preserved' });
  assert.equal(purgeCalls, 0);
});

test('only an administrator with legal-hold authority can create or release a claim hold', async () => {
  let repositoryCalls = 0;
  const legalHoldRepository: RecruitingLegalHoldRepository = {
    async lockRecord() { repositoryCalls += 1; return true; },
    async createHold() {
      repositoryCalls += 1;
      return {
        id: '00000000-0000-4000-8000-000000000004',
        claimId: '00000000-0000-4000-8000-000000000005',
        recordType: 'requisition' as const,
        recordId: record.recordId,
        createdAt: context.now,
      };
    },
    async releaseHold() { repositoryCalls += 1; return undefined; },
  };
  const unauthorized = {
    ...context,
    principal: { ...context.principal, kind: 'user' as const, permissions: [] },
  };

  assert.deepEqual(await createLegalHold(unauthorized, {
    claimId: '00000000-0000-4000-8000-000000000005',
    recordType: 'requisition',
    recordId: record.recordId,
  }, legalHoldRepository), { ok: false, error: { code: 'forbidden' } });
  assert.deepEqual(await releaseLegalHold(unauthorized, {
    holdId: '00000000-0000-4000-8000-000000000004',
  }, legalHoldRepository), { ok: false, error: { code: 'forbidden' } });
  assert.equal(repositoryCalls, 0);
});

test('a worker without retention-purge authority cannot invoke record deletion', async () => {
  let repositoryCalls = 0;
  const repository: RecruitingRecordPurgeRepository = {
    async hasActiveLegalHold() { repositoryCalls += 1; return false; },
    async purgeRecord() { repositoryCalls += 1; return 'purged'; },
  };
  const unauthorized = { ...context, principal: { ...context.principal, permissions: [] } };

  assert.deepEqual(await purgeRecruitingRecord(unauthorized, record, repository), {
    ok: false,
    error: { code: 'forbidden' },
  });
  assert.equal(repositoryCalls, 0);
});
