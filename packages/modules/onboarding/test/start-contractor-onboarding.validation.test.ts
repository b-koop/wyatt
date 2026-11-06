import { strict as assert } from 'node:assert';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { createOnboardingModule } from '../src/index.ts';

test('checks permission and input before requiring workspace profiles', async () => {
  const module = createOnboardingModule({ workspaceAdministrator: { isInitialAdministrator: async () => false } });
  const baseContext: ExecutionContext = {
    organizationId: randomUUID() as ExecutionContext['organizationId'],
    principal: { id: 'contractor-test' as ExecutionContext['principal']['id'], kind: 'user', permissions: [] },
    now: new Date('2026-11-04T12:00:00.000Z'),
  };
  const uow = { transaction: {} };

  const unauthorized = await module.operations.startContractorOnboarding(baseContext, { workState: 'CA', startDate: '2026-02-03' }, uow);
  assert.deepEqual(unauthorized, { ok: false, error: { code: 'forbidden' } });

  const authorized = await module.operations.startContractorOnboarding({
    ...baseContext,
    principal: { ...baseContext.principal, permissions: ['onboarding.start'] },
  }, { workState: 'CA', startDate: '2026-02-31' }, uow);
  assert.deepEqual(authorized, { ok: false, error: { code: 'invalid_input' } });
});
import type { ExecutionContext } from '@wyatt/kernel';
import { startContractorOnboarding } from '../src/application/start-contractor-onboarding.ts';
import type { ContractorOnboardingRepository } from '../src/application/ports.ts';
import { ok } from '@wyatt/kernel';
import type { ContractorOnboardingProfileReader } from '../src/application/ports.ts';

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
  const profileReader: ContractorOnboardingProfileReader = { getForOrganization: async () => ok([]) };

  const result = await startContractorOnboarding(context, { workState: 'CA', startDate: '2026-02-31' }, repository, profileReader);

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
  const profileReader: ContractorOnboardingProfileReader = { getForOrganization: async () => ok([]) };

  const result = await startContractorOnboarding(context, { workState: 'CA', startDate: '2026-2-3' }, repository, profileReader);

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

  const profileReader: ContractorOnboardingProfileReader = { getForOrganization: async () => ok([]) };
  const result = await startContractorOnboarding(context, { workState: 'CA', startDate: '0099-01-01' }, repository, profileReader);

  assert.equal(result.ok, true);
  assert.equal(saved.length, 1);
  assert.equal((saved[0] as { startDate: string }).startDate, '0099-01-01');
});
