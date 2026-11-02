import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { WorkspaceRecord, WorkspaceRepository } from '../src/application/ports.js';
import { createWorkspace } from '../src/application/create-workspace.js';
import { workspaceIdFromHost } from '../src/contracts.js';
import { getWorkspace } from '../src/application/get-workspace.js';
import { configureContractorInvitationExpiry } from '../src/application/configure-contractor-invitation-expiry.js';

const ORGANIZATION_ID = '00000000-0000-4000-8000-000000000001' as ExecutionContext['organizationId'];
const CREATOR_ID = 'creator-a' as ExecutionContext['principal']['id'];

function context(permissions: readonly string[] = ['organization.create']): ExecutionContext {
  return {
    organizationId: ORGANIZATION_ID,
    principal: { id: CREATOR_ID, kind: 'user', permissions },
    now: new Date('2026-01-01T00:00:00.000Z'),
  };
}

function memoryRepository(records: WorkspaceRecord[]): WorkspaceRepository {
  return {
    async create(record) {
      records.push(record);
      return record;
    },
    async find(organizationId) {
      return records.find((record) => record.id === organizationId);
    },
  };
}

test('a person can create a named workspace for a primary operating jurisdiction', async () => {
  const records: WorkspaceRecord[] = [];
  const result = await createWorkspace(context(), {
    name: '  Harbor Works  ',
    primaryOperatingJurisdiction: '  Ontario, Canada  ',
  }, memoryRepository(records), 'example.test');

  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.deepEqual(result.value, {
    id: ORGANIZATION_ID,
    name: 'Harbor Works',
    primaryOperatingJurisdiction: 'Ontario, Canada',
    createdByPrincipalId: CREATOR_ID,
    isInitialAdministrator: true,
    host: `workspace-${ORGANIZATION_ID}.example.test`,
  });
  assert.deepEqual(records, [{
    id: ORGANIZATION_ID,
    name: 'Harbor Works',
    primaryOperatingJurisdiction: 'Ontario, Canada',
    createdByPrincipalId: CREATOR_ID,
  }]);
});

test('a workspace cannot be created without its name and primary operating jurisdiction', async () => {
  let createCalls = 0;
  const repository: WorkspaceRepository = {
    async create(record) {
      createCalls += 1;
      return record;
    },
    async find() {
      return undefined;
    },
  };

  for (const input of [
    { name: '   ', primaryOperatingJurisdiction: 'Ontario, Canada' },
    { name: 'Harbor Works', primaryOperatingJurisdiction: '   ' },
  ]) {
    const result = await createWorkspace(context(), input, repository, 'example.test');
    assert.deepEqual(result, { ok: false, error: { code: 'invalid_input' } });
  }
  assert.equal(createCalls, 0, 'invalid workspace details must not reach persistence');
});
test('a person without organization creation access cannot create a workspace', async () => {
  let createCalls = 0;
  const repository: WorkspaceRepository = {
    async create(record) {
      createCalls += 1;
      return record;
    },
    async find() {
      return undefined;
    },
  };

  const result = await createWorkspace(context([]), {
    name: 'Harbor Works',
    primaryOperatingJurisdiction: 'Ontario, Canada',
  }, repository, 'example.test');

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(createCalls, 0, 'unauthorized workspace details must not reach persistence');
});

test('only the workspace creator can read it as its initial administrator', async () => {
  const record: WorkspaceRecord = {
    id: ORGANIZATION_ID,
    name: 'Harbor Works',
    primaryOperatingJurisdiction: 'Ontario, Canada',
    createdByPrincipalId: CREATOR_ID,
  };
  const repository = memoryRepository([record]);
  const creatorResult = await getWorkspace(context(), repository, 'example.test');
  const otherContext = {
    ...context(),
    principal: { ...context().principal, id: 'member-b' as ExecutionContext['principal']['id'] },
  };
  const otherResult = await getWorkspace(otherContext, repository, 'example.test');

  assert.equal(creatorResult.ok && creatorResult.value.isInitialAdministrator, true);
  assert.deepEqual(otherResult, { ok: false, error: { code: 'forbidden' } });
});


test('a generated workspace host resolves only for its configured base domain', () => {
  assert.equal(
    workspaceIdFromHost(`workspace-${ORGANIZATION_ID}.example.test:3000`, 'example.test'),
    ORGANIZATION_ID,
  );
  assert.equal(
    workspaceIdFromHost(`workspace-${ORGANIZATION_ID}.attacker.test`, 'example.test'),
    undefined,
  );
});

test("an organization's initial administrator can configure a whole-calendar-day invitation expiry", async () => {
  const record: WorkspaceRecord = {
    id: ORGANIZATION_ID,
    name: 'Harbor Works',
    primaryOperatingJurisdiction: 'Ontario, Canada',
    createdByPrincipalId: CREATOR_ID,
  };
  let savedExpiryDays: number | undefined;
  const repository = {
    async find() {
      return record;
    },
    async setContractorInvitationExpiryDays(_organizationId: WorkspaceRecord['id'], expiryDays: number) {
      savedExpiryDays = expiryDays;
      return expiryDays;
    },
  };

  for (const expiryDays of [1, 30, 90]) {
    const result = await configureContractorInvitationExpiry(context(), expiryDays, repository);
    assert.deepEqual(result, { ok: true, value: { expiryDays } });
    assert.equal(savedExpiryDays, expiryDays);
  }
});

test('an organization cannot configure invitation expiry below one or above ninety calendar days', async () => {
  let repositoryCalls = 0;
  const repository = {
    async find() {
      repositoryCalls += 1;
      return undefined;
    },
    async setContractorInvitationExpiryDays() {
      repositoryCalls += 1;
      return undefined;
    },
  };

  for (const expiryDays of [0, -1, 91, 1.5, Number.NaN]) {
    const result = await configureContractorInvitationExpiry(context(), expiryDays, repository);
    assert.deepEqual(result, { ok: false, error: { code: 'invalid_input' } });
  }
  assert.equal(repositoryCalls, 0, 'an invalid policy must not query or update organization data');
});

test("only an organization's initial administrator can configure its invitation expiry", async () => {
  let updateCalls = 0;
  const repository = {
    async find() {
      return {
        id: ORGANIZATION_ID,
        name: 'Harbor Works',
        primaryOperatingJurisdiction: 'Ontario, Canada',
        createdByPrincipalId: CREATOR_ID,
      };
    },
    async setContractorInvitationExpiryDays() {
      updateCalls += 1;
      return 30;
    },
  };
  const otherPrincipalContext = {
    ...context(),
    principal: { ...context().principal, id: 'member-b' as ExecutionContext['principal']['id'] },
  };

  const result = await configureContractorInvitationExpiry(otherPrincipalContext, 30, repository);

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(updateCalls, 0, "a non-administrator must not change the organization's invitation policy");
});
