import { strict as assert } from 'node:assert';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import type { ExecutionContext, OrganizationId, PrincipalId } from '@wyatt/kernel';
import { getContractorInvitationExpiry } from '../src/application/get-contractor-invitation-expiry.js';
import type { ContractorInvitationExpiryReader, WorkspaceRecord } from '../src/application/ports.js';

const organizationId = randomUUID() as OrganizationId;
const creatorId = randomUUID() as PrincipalId;
const workspace: WorkspaceRecord = {
  id: organizationId,
  name: 'Pine & Alder Studio',
  primaryOperatingJurisdiction: 'United States',
  createdByPrincipalId: creatorId,
};

function context(principalId: PrincipalId = creatorId): ExecutionContext {
  return {
    organizationId,
    principal: { id: principalId, kind: 'user', permissions: [] },
    now: new Date('2026-01-01T00:00:00.000Z'),
  };
}

test("an organization's initial administrator can read its configured invitation expiry", async () => {
  const repository: ContractorInvitationExpiryReader = {
    find: async () => workspace,
    getContractorInvitationExpiryDays: async () => 30,
  };

  const result = await getContractorInvitationExpiry(context(), repository);

  assert.deepEqual(result, { ok: true, value: { expiryDays: 30 } });
});

test('an unset contractor invitation expiry is unavailable to issue an invitation', async () => {
  const repository: ContractorInvitationExpiryReader = {
    find: async () => workspace,
    getContractorInvitationExpiryDays: async () => undefined,
  };

  const result = await getContractorInvitationExpiry(context(), repository);

  assert.deepEqual(result, { ok: false, error: { code: 'not_found' } });
});

test('a workspace member cannot read the initial administrator invitation policy', async () => {
  let expiryRead = false;
  const repository: ContractorInvitationExpiryReader = {
    find: async () => workspace,
    getContractorInvitationExpiryDays: async () => {
      expiryRead = true;
      return 30;
    },
  };

  const result = await getContractorInvitationExpiry(context(randomUUID() as PrincipalId), repository);

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(expiryRead, false);
});
