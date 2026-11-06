import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { ProposedSupplier, ProposeSupplierInput } from '../src/contracts.js';
import type { SupplierProposalRepository } from '../src/application/ports.js';
import { proposeSupplier } from '../src/application/propose-supplier.js';

const context: ExecutionContext = {
  organizationId: 'organization-a' as ExecutionContext['organizationId'],
  principal: {
    id: 'buyer-a' as ExecutionContext['principal']['id'],
    kind: 'user',
    permissions: ['procurement.supplier.propose'],
  },
  now: new Date('2026-02-06T00:00:00.000Z'),
};

const input: ProposeSupplierInput = {
  businessIdentity: 'North Star Safety Supplies',
  contactDetails: 'Morgan Lee, morgan@example.test',
};

const proposal: ProposedSupplier = {
  id: 'proposal-1',
  organizationId: context.organizationId,
  proposedByPrincipalId: context.principal.id,
  businessIdentity: input.businessIdentity,
  contactDetails: input.contactDetails,
  status: 'proposed',
  proposedAt: context.now,
};

test('a buyer records the supplied supplier identity and contact details as proposed, not approved for purchasing', async () => {
  let saved: ProposedSupplier | undefined;
  const repository: SupplierProposalRepository = {
    async create(organizationId, proposedByPrincipalId, value, proposedAt) {
      saved = { ...proposal, organizationId, proposedByPrincipalId, ...value, proposedAt };
      return saved;
    },
  };

  const result = await proposeSupplier(context, input, repository);

  assert.deepEqual(result, { ok: true, value: proposal });
  assert.deepEqual(saved, proposal);
});

test('a principal without supplier-proposal authority cannot create a proposed supplier', async () => {
  let persisted = false;
  const repository: SupplierProposalRepository = {
    async create() {
      persisted = true;
      return proposal;
    },
  };
  const unauthorizedContext = {
    ...context,
    principal: { ...context.principal, permissions: [] },
  } as ExecutionContext;

  const result = await proposeSupplier(unauthorizedContext, input, repository);

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(persisted, false);
});

test('a client identity cannot propose a supplier as a buyer', async () => {
  let persisted = false;
  const repository: SupplierProposalRepository = {
    async create() {
      persisted = true;
      return proposal;
    },
  };
  const clientContext = {
    ...context,
    principal: { ...context.principal, kind: 'client' as const },
  } as ExecutionContext;

  const result = await proposeSupplier(clientContext, input, repository);

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(persisted, false);
});

test('a proposed supplier with blank identity or contact details is rejected before persistence', async () => {
  let persisted = false;
  const repository: SupplierProposalRepository = {
    async create() {
      persisted = true;
      return proposal;
    },
  };
  const invalidInputs = [
    { ...input, businessIdentity: '  ' },
    { ...input, contactDetails: '\u0000' },
  ];

  for (const invalidInput of invalidInputs) {
    const result = await proposeSupplier(context, invalidInput, repository);
    assert.deepEqual(result, { ok: false, error: { code: 'invalid_input' } });
  }
  assert.equal(persisted, false);
});
