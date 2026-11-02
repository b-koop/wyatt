import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { ExecutionContext } from '@wyatt/kernel';
import { openApprovedRequisition } from '../src/application/open-approved-requisition.js';
import { getRequisition } from '../src/application/get-requisition.js';
import type { ApprovedRequisitionInput, Requisition } from '../src/contracts.js';
import type { RequisitionRepository } from '../src/application/ports.js';

const context: ExecutionContext = {
  organizationId: 'organization-a' as ExecutionContext['organizationId'],
  principal: {
    id: 'recruiter-a' as ExecutionContext['principal']['id'],
    kind: 'user',
    permissions: ['recruiting.requisition.open'],
  },
  now: new Date('2026-01-01T00:00:00.000Z'),
};

const approvedNeed: ApprovedRequisitionInput = {
  roleTitle: 'People Operations Manager',
  approvedBudgetReference: 'budget-approval-2026-17',
  location: 'Denver, Colorado',
  hiringManagerId: 'manager-a',
};

test('an authorized recruiter opens an approved role and the hiring manager sees sourcing has started', async () => {
  let persisted: Requisition | undefined;
  const repository: RequisitionRepository = {
    async create(organizationId, input, openedAt) {
      persisted = { id: '00000000-0000-4000-8000-000000000001', organizationId, ...input, status: 'sourcing', openedAt };
      return persisted;
    },
    async get() {
      return persisted;
    },
  };

  const result = await openApprovedRequisition(context, approvedNeed, repository);

  assert.deepEqual(result, {
    ok: true,
    value: {
      id: '00000000-0000-4000-8000-000000000001',
      organizationId: 'organization-a',
      ...approvedNeed,
      status: 'sourcing',
      openedAt: context.now,
    },
  });
  assert.deepEqual(persisted, result.ok ? result.value : undefined);
  assert.equal(result.ok, true);
  if (!result.ok) return;
  const managerView = await getRequisition({
    ...context,
    principal: { id: approvedNeed.hiringManagerId as ExecutionContext['principal']['id'], kind: 'user', permissions: [] },
  }, result.value.id, repository);
  assert.deepEqual(managerView, {
    ok: true,
    value: { ...result.value, status: 'sourcing' },
  });
});

test('a person without requisition-opening authority cannot open an approved role', async () => {
  let persisted = false;
  const result = await openApprovedRequisition({
    ...context,
    principal: { ...context.principal, permissions: [] },
  }, approvedNeed, {
    async create() {
      persisted = true;
      throw new Error('A caller without requisition-opening authority must not persist a requisition');
    },
    async get() {
      return undefined;
    },
  });

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(persisted, false);
});
