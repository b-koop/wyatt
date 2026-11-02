import { strict as assert } from 'node:assert';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import type { ExecutionContext, OrganizationId, PrincipalId } from '@wyatt/kernel';
import { recordContractingBusinessIdentity } from '../src/application/record-contracting-business-identity.js';
import type { ContractingBusinessIdentityRecord, ContractingBusinessIdentityRepository, WorkspaceAdministratorReader } from '../src/application/ports.js';

function createContext(): ExecutionContext {
  return {
    organizationId: randomUUID() as OrganizationId,
    principal: { id: randomUUID() as PrincipalId, kind: 'user', permissions: [] },
    now: new Date('2026-05-10T12:00:00.000Z'),
  };
}

function createMemoryRepository(records: Map<OrganizationId, ContractingBusinessIdentityRecord>): ContractingBusinessIdentityRepository {
  return {
    save: async (record) => {
      records.set(record.organizationId, record);
      return record;
    },
  };
}

test("an authorized organization administrator records the supplied legal business name and address", async () => {
  const context = createContext();
  const records = new Map<OrganizationId, ContractingBusinessIdentityRecord>();
  const workspaceAdministrator: WorkspaceAdministratorReader = { isInitialAdministrator: async () => true };
  const result = await recordContractingBusinessIdentity(
    context,
    { legalName: ' Pine & Alder Studio ', businessAddress: ' 17 Example Way, Denver, CO 80202 ' },
    {},
    createMemoryRepository(records),
    workspaceAdministrator,
  );

  assert.deepEqual(result, {
    ok: true,
    value: { legalName: 'Pine & Alder Studio', businessAddress: '17 Example Way, Denver, CO 80202' },
  });
  assert.deepEqual(records.get(context.organizationId), {
    organizationId: context.organizationId,
    legalName: 'Pine & Alder Studio',
    businessAddress: '17 Example Way, Denver, CO 80202',
    confirmedByPrincipalId: context.principal.id,
    confirmedAt: context.now,
  });
});

test("only an organization's initial administrator can record its contracting business identity", async () => {
  const context = createContext();
  let saveCalled = false;
  const repository: ContractingBusinessIdentityRepository = {
    save: async (record) => {
      saveCalled = true;
      return record;
    },
  };
  const workspaceAdministrator: WorkspaceAdministratorReader = { isInitialAdministrator: async () => false };
  const result = await recordContractingBusinessIdentity(
    context,
    { legalName: 'Pine & Alder Studio', businessAddress: '17 Example Way, Denver, CO 80202' },
    {},
    repository,
    workspaceAdministrator,
  );

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(saveCalled, false);
});

test('business identity recording rejects missing values and unrelated sensitive details', async () => {
  const context = createContext();
  const records = new Map<OrganizationId, ContractingBusinessIdentityRecord>();
  const repository = createMemoryRepository(records);
  const workspaceAdministrator: WorkspaceAdministratorReader = { isInitialAdministrator: async () => true };

  for (const input of [
    { legalName: '', businessAddress: '17 Example Way, Denver, CO 80202' },
    { legalName: 'Pine & Alder Studio', businessAddress: '   ' },
    { legalName: 'Pine & Alder Studio', businessAddress: '17 Example Way, Denver, CO 80202', ein: '12-3456789' },
  ]) {
    const result = await recordContractingBusinessIdentity(context, input, {}, repository, workspaceAdministrator);
    assert.deepEqual(result, { ok: false, error: { code: 'invalid_input' } });
  }

  assert.equal(records.size, 0);
});
