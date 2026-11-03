import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { ExecutionContext } from '@wyatt/kernel';
import { submitBusinessNeedRequest } from '../src/application/submit-business-need-request.js';
import type { BusinessNeedRequest, SubmitBusinessNeedRequestInput } from '../src/contracts.js';
import type { BusinessNeedRequestRepository } from '../src/application/ports.js';

const context: ExecutionContext = {
  organizationId: 'organization-a' as ExecutionContext['organizationId'],
  principal: {
    id: 'requester-a' as ExecutionContext['principal']['id'],
    kind: 'user',
    permissions: ['procurement.request.create'],
  },
  now: new Date('2026-01-01T00:00:00.000Z'),
};

const request: SubmitBusinessNeedRequestInput = {
  item: 'safety glasses',
  quantity: 12,
  workSite: 'North Plant',
  requestedDeliveryDate: '2026-01-15',
  purpose: 'Replace damaged protective equipment',
};

test('an authorized requester records a defined business need for review without authorizing a purchase', async () => {
  let persisted: BusinessNeedRequest | undefined;
  const repository: BusinessNeedRequestRepository = {
    async create(organizationId, requesterPrincipalId, input, createdAt) {
      persisted = {
        id: '00000000-0000-4000-8000-000000000001',
        organizationId,
        requesterPrincipalId,
        ...input,
        status: 'pending_review',
        commitmentStatus: input.priorCommitmentMadeWithoutApproval ? 'unauthorized_commitment' : 'none',
        createdAt,
      };
      return persisted;
    },
  };

  const result = await submitBusinessNeedRequest(context, request, repository);

  assert.deepEqual(result, { ok: true, value: persisted });
  assert.equal(persisted?.status, 'pending_review');
  assert.equal(persisted?.requestedDeliveryDate, request.requestedDeliveryDate);
  assert.equal(persisted?.purpose, request.purpose);
});

test('a requester without request-creation authority cannot persist a business need', async () => {
  let persisted = false;
  const result = await submitBusinessNeedRequest({
    ...context,
    principal: { ...context.principal, permissions: [] },
  }, request, {
    async create() {
      persisted = true;
      throw new Error('A caller without request-creation authority must not persist a request');
    },
  });

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(persisted, false);
});

test('a request with a zero quantity is rejected before persistence', async () => {
  let persisted = false;
  const result = await submitBusinessNeedRequest(context, { ...request, quantity: 0 }, {
    async create() {
      persisted = true;
      throw new Error('An invalid request must not be persisted');
    },
  });

  assert.deepEqual(result, { ok: false, error: { code: 'invalid_input' } });
  assert.equal(persisted, false);
});

test('a requester records a prior unapproved supplier commitment for review without recording an approved order', async () => {
  let persisted: BusinessNeedRequest | undefined;
  const repository: BusinessNeedRequestRepository = {
    async create(organizationId, requesterPrincipalId, input, createdAt) {
      persisted = {
        id: '00000000-0000-4000-8000-000000000002',
        organizationId,
        requesterPrincipalId,
        ...input,
        status: 'pending_review',
        commitmentStatus: input.priorCommitmentMadeWithoutApproval ? 'unauthorized_commitment' : 'none',
        createdAt,
      };
      return persisted;
    },
  };

  const result = await submitBusinessNeedRequest(context, {
    ...request,
    priorCommitmentMadeWithoutApproval: true,
  }, repository);
  const recorded = result.ok ? result.value : undefined;

  assert.equal(recorded?.commitmentStatus, 'unauthorized_commitment');
  assert.equal(recorded?.status, 'pending_review');
});

test('a requester sees delivery location identified when a business need is incomplete', async () => {
  let persisted = false;
  const requestWithoutLocation = {
    item: request.item,
    quantity: request.quantity,
    requestedDeliveryDate: request.requestedDeliveryDate,
    purpose: request.purpose,
  };
  const result = await submitBusinessNeedRequest(context, requestWithoutLocation, {
    async create() {
      persisted = true;
      throw new Error('A request without delivery location must not be persisted');
    },
  });

  assert.deepEqual(result, {
    ok: false,
    error: { code: 'invalid_input', details: { missingFields: ['deliveryLocation'] } },
  });
  assert.equal(persisted, false);
});
