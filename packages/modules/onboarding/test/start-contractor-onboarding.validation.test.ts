import { strict as assert } from 'node:assert';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import type { ExecutionContext } from '@wyatt/kernel';
import { startContractorOnboarding } from '../src/application/start-contractor-onboarding.ts';
import type { ContractorOnboardingRepository } from '../src/application/ports.ts';

test('rejects an impossible calendar start date without saving a record', async () => {
  const context: ExecutionContext = {
    organizationId: randomUUID() as ExecutionContext['organizationId'],
    principal: { id: 'contractor-test' as ExecutionContext['principal']['id'], kind: 'user', permissions: ['onboarding.start'] },
    now: new Date('2026-11-04T12:00:00.000Z'),
  };
  const saved: unknown[] = [];
  const repository: ContractorOnboardingRepository = {
    save: async (record) => {
      saved.push(record);
      return record;
    },
  };

  const result = await startContractorOnboarding(context, { workState: 'CA', startDate: '2026-02-31' }, repository);

  assert.deepEqual(result, { ok: false, error: { code: 'invalid_input' } });
  assert.equal(saved.length, 0);
});

test('rejects a non-canonical date-only start date without saving a record', async () => {
  const context: ExecutionContext = {
    organizationId: randomUUID() as ExecutionContext['organizationId'],
    principal: { id: 'contractor-test' as ExecutionContext['principal']['id'], kind: 'user', permissions: ['onboarding.start'] },
    now: new Date('2026-11-04T12:00:00.000Z'),
  };
  const saved: unknown[] = [];
  const repository: ContractorOnboardingRepository = {
    save: async (record) => {
      saved.push(record);
      return record;
    },
  };

  const result = await startContractorOnboarding(context, { workState: 'CA', startDate: '2026-2-3' }, repository);

  assert.deepEqual(result, { ok: false, error: { code: 'invalid_input' } });
  assert.equal(saved.length, 0);
});
test('accepts a valid date-only start date in years 0001–0099 and saves it unchanged', async () => {
  const context: ExecutionContext = {
    organizationId: randomUUID() as ExecutionContext['organizationId'],
    principal: { id: 'contractor-test' as ExecutionContext['principal']['id'], kind: 'user', permissions: ['onboarding.start'] },
    now: new Date('2026-11-04T12:00:00.000Z'),
  };
  const saved: unknown[] = [];
  const repository: ContractorOnboardingRepository = {
    save: async (record) => {
      saved.push(record);
      return record;
    },
  };

  const result = await startContractorOnboarding(context, { workState: 'CA', startDate: '0099-01-01' }, repository);

  assert.equal(result.ok, true);
  assert.equal(saved.length, 1);
  assert.equal((saved[0] as { startDate: string }).startDate, '0099-01-01');
});
