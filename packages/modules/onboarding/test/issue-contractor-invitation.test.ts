import { strict as assert } from 'node:assert';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import type { ExecutionContext, OrganizationId, PrincipalId } from '@wyatt/kernel';
import { createHash } from 'node:crypto';
import { resendContractorInvitation } from '../src/application/resend-contractor-invitation.js';
import { issueContractorInvitation } from '../src/application/issue-contractor-invitation.js';
import type {
  ContractingBusinessIdentityRecord,
  ContractorInvitationEventPublisher,
  ContractorInvitationExpiryReader,
  ContractorInvitationRecord,
  ContractorInvitationRepository,
  WorkspaceAdministratorReader,
} from '../src/application/ports.js';
import type { ContractorInvitationIssuedEvent } from '../src/contracts.js';

function createContext(): ExecutionContext {
  return {
    organizationId: randomUUID() as OrganizationId,
    principal: { id: randomUUID() as PrincipalId, kind: 'user', permissions: [] },
    now: new Date('2026-01-01T00:00:00.000Z'),
  };
}

function createDependencies(
  context: ExecutionContext,
  options: { readonly identity?: ContractingBusinessIdentityRecord; readonly expiryDays?: number; readonly authorized?: boolean } = {},
) {
  const identity = options.identity ?? {
    organizationId: context.organizationId,
    legalName: 'Pine & Alder Studio',
    businessAddress: '17 Example Way, Denver, CO 80202',
    confirmedByPrincipalId: context.principal.id,
    confirmedAt: context.now,
  };
  const invitations = new Map<string, ContractorInvitationRecord>();
  const events: ContractorInvitationIssuedEvent[] = [];
  const repository: ContractorInvitationRepository = {
    findContractingBusinessIdentity: async (organizationId) => organizationId === context.organizationId ? identity : undefined,
    saveInvitation: async (record) => {
      invitations.set(record.id, record);
      return record;
    },
    findPendingInvitation: async (organizationId, invitationId) => {
      const record = invitations.get(invitationId);
      return record?.organizationId === organizationId && record.status === 'pending' ? record : undefined;
    },
    rotatePendingInvitationToken: async (organizationId, invitationId, tokenHash) => {
      const record = invitations.get(invitationId);
      if (!record || record.organizationId !== organizationId || record.status !== 'pending') return undefined;
      const updated = { ...record, tokenHash };
      invitations.set(invitationId, updated);
      return updated;
    },
  };
  const workspaceAdministrator: WorkspaceAdministratorReader = {
    isInitialAdministrator: async () => options.authorized ?? true,
  };
  const invitationExpiry: ContractorInvitationExpiryReader = {
    getConfiguredExpiryDays: async () => options.expiryDays ?? 30,
  };
  const eventPublisher: ContractorInvitationEventPublisher = {
    publish: async (event) => { events.push(event); },
  };
  return {
    invitations,
    events,
    repository,
    workspaceAdministrator,
    invitationExpiry,
    eventPublisher,
    transaction: {},
  };
}

const validInput = { contractorName: 'Riley Morgan', destinationEmail: 'riley.morgan@example.test' };

test('an authorized administrator can issue a pending invitation for a named contractor', async () => {
  const context = createContext();
  const dependencies = createDependencies(context);
  const result = await issueContractorInvitation(context, validInput, dependencies);

  assert.deepEqual(result, {
    ok: true,
    value: {
      id: [...dependencies.invitations.keys()][0],
      contractorName: 'Riley Morgan',
      destinationEmail: 'riley.morgan@example.test',
      expiresAt: new Date('2026-01-31T00:00:00.000Z'),
      status: 'pending',
    },
  });
  assert.equal(dependencies.invitations.size, 1);
  const saved = [...dependencies.invitations.values()][0]!;
  assert.equal(saved.organizationId, context.organizationId);
  assert.equal(saved.issuedByPrincipalId, context.principal.id);
  assert.equal(saved.issuedAt.toISOString(), context.now.toISOString());
  assert.equal(saved.tokenHash.byteLength, 32);
  assert.equal(dependencies.events.length, 1);
  const event = dependencies.events[0]!;
  assert.equal(event.aggregateId, saved.id);
  assert.equal(event.type, 'onboarding.contractor-invitation-issued.v1');
  assert.equal(event.occurredAt.toISOString(), context.now.toISOString());
  assert.equal(event.payload.invitationId, saved.id);
  assert.equal(event.payload.contractorName, 'Riley Morgan');
  assert.equal(event.payload.destinationEmail, 'riley.morgan@example.test');
  assert.equal(event.payload.businessName, 'Pine & Alder Studio');
  assert.equal(event.payload.expiresAt, '2026-01-31T00:00:00.000Z');
  assert.ok(event.payload.token.length >= 40);
  assert.notEqual(Buffer.from(event.payload.token, 'base64url').toString('hex'), Buffer.from(saved.tokenHash).toString('hex'));
});

test('a second pending invitation for the same email is rejected without changing the original invitation', async () => {
  const context = createContext();
  const dependencies = createDependencies(context);
  const originalResult = await issueContractorInvitation(context, validInput, dependencies);
  assert.equal(originalResult.ok, true);
  const originalInvitation = [...dependencies.invitations.values()][0]!;

  dependencies.repository.saveInvitation = async () => undefined;
  const duplicateResult = await issueContractorInvitation(context, {
    contractorName: 'Riley Morgan',
    destinationEmail: 'RILEY.MORGAN@example.test',
  }, dependencies);

  assert.deepEqual(duplicateResult, { ok: false, error: { code: 'conflict' } });
  assert.equal(dependencies.invitations.size, 1);
  assert.equal([...dependencies.invitations.values()][0], originalInvitation);
  assert.equal(dependencies.events.length, 1, 'a rejected duplicate must not publish another invitation email');
});

test('an administrator can resend a pending invitation with a new link and its original expiry', async () => {
  const context = createContext();
  const dependencies = createDependencies(context);
  const original = await issueContractorInvitation(context, validInput, dependencies);
  assert.equal(original.ok, true);
  const existing = [...dependencies.invitations.values()][0]!;
  const previousToken = dependencies.events[0]!.payload.token;

  const result = await resendContractorInvitation(context, existing.id, dependencies);

  assert.equal(result.ok, true);
  assert.equal(dependencies.invitations.size, 1);
  const resent = [...dependencies.invitations.values()][0]!;
  assert.equal(resent.id, existing.id);
  assert.equal(resent.status, 'pending');
  assert.equal(resent.expiresAt.toISOString(), existing.expiresAt.toISOString());
  assert.notDeepEqual(resent.tokenHash, existing.tokenHash);
  assert.deepEqual(resent.tokenHash, createHash('sha256').update(dependencies.events[1]!.payload.token).digest());
  assert.notEqual(dependencies.events[1]!.payload.token, previousToken);
});

test('a resend request with a malformed invitation identifier is rejected before persistence', async () => {
  const context = createContext();
  const dependencies = createDependencies(context);

  const result = await resendContractorInvitation(context, 'not-a-uuid', dependencies);

  assert.deepEqual(result, { ok: false, error: { code: 'invalid_input' } });
  assert.equal(dependencies.invitations.size, 0);
  assert.equal(dependencies.events.length, 0);
});

test('a contractor invitation cannot be issued before contracting business identity is recorded', async () => {
  const context = createContext();
  const dependencies = createDependencies(context, { identity: undefined });
  dependencies.repository.findContractingBusinessIdentity = async () => undefined;
  let invitationSaved = false;
  dependencies.repository.saveInvitation = async (record) => {
    invitationSaved = true;
    return record;
  };
  const result = await issueContractorInvitation(context, validInput, dependencies);

  assert.deepEqual(result, { ok: false, error: { code: 'not_found' } });
  assert.equal(invitationSaved, false);
  assert.equal(dependencies.events.length, 0);
});

test('a contractor invitation cannot be issued without configured organization expiry', async () => {
  const context = createContext();
  const dependencies = createDependencies(context, { expiryDays: undefined });
  dependencies.invitationExpiry.getConfiguredExpiryDays = async () => undefined;
  const result = await issueContractorInvitation(context, validInput, dependencies);

  assert.deepEqual(result, { ok: false, error: { code: 'conflict' } });
  assert.equal(dependencies.invitations.size, 0);
  assert.equal(dependencies.events.length, 0);
});

test("only the organization's initial administrator can issue a contractor invitation", async () => {
  const context = createContext();
  const dependencies = createDependencies(context, { authorized: false });
  dependencies.repository.findContractingBusinessIdentity = async () => { throw new Error('identity lookup must not run'); };
  const result = await issueContractorInvitation(context, validInput, dependencies);

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(dependencies.invitations.size, 0);
  assert.equal(dependencies.events.length, 0);
});

test('contractor invitation issuance requires a non-empty name and valid destination email', async () => {
  const context = createContext();
  const dependencies = createDependencies(context);
  dependencies.repository.findContractingBusinessIdentity = async () => { throw new Error('identity lookup must not run'); };
  for (const input of [
    { contractorName: ' ', destinationEmail: 'riley.morgan@example.test' },
    { contractorName: 'Riley Morgan', destinationEmail: 'not-an-email' },
    { contractorName: 'Riley Morgan', destinationEmail: 'riley.morgan@example.test', ein: '12-3456789' },
  ]) {
    const result = await issueContractorInvitation(context, input, dependencies);
    assert.deepEqual(result, { ok: false, error: { code: 'invalid_input' } });
  }

  assert.equal(dependencies.invitations.size, 0);
});
