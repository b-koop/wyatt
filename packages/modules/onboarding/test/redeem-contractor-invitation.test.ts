import { strict as assert } from 'node:assert';
import { createHash, randomUUID } from 'node:crypto';
import { test } from 'node:test';
import type { ExecutionContext, OrganizationId, PrincipalId } from '@wyatt/kernel';
import { redeemContractorInvitation } from '../src/application/redeem-contractor-invitation.js';

const invitationToken = Buffer.alloc(32, 7).toString('base64url');
const invitationEmail = 'riley.morgan@example.test';

test("redeeming a pending invitation with a matching verified email publishes membership work", async () => {
  const organizationId = randomUUID() as OrganizationId;
  const principalId = randomUUID() as PrincipalId;
  const invitationId = randomUUID();
  const now = new Date('2026-01-01T00:00:00.000Z');
  const invitation = {
    id: invitationId,
    organizationId,
    contractorName: 'Riley Morgan',
    destinationEmail: invitationEmail,
    tokenHash: createHash('sha256').update(invitationToken).digest(),
    expiresAt: new Date('2026-01-31T00:00:00.000Z'),
    status: 'pending' as const,
    issuedByPrincipalId: randomUUID() as PrincipalId,
    issuedAt: new Date('2025-12-31T00:00:00.000Z'),
  };
  const context = {
    organizationId,
    principal: {
      id: principalId,
      kind: 'user',
      permissions: [],
      verifiedContactEmail: invitationEmail,
    },
    now,
  } as ExecutionContext;
  const events: unknown[] = [];
  let redeemed = false;

  const result = await redeemContractorInvitation(context, { token: invitationToken }, {
    repository: {
      findPendingInvitationByToken: async (scope: OrganizationId, tokenHash: Uint8Array) =>
        scope === organizationId && Buffer.from(tokenHash).equals(invitation.tokenHash) ? invitation : undefined,
      redeemInvitation: async (scope: OrganizationId, id: string, redeemer: PrincipalId, redeemedAt: Date) => {
        if (scope !== organizationId || id !== invitationId || redeemer !== principalId || redeemedAt !== now) return false;
        redeemed = true;
        return true;
      },
    },
    eventPublisher: {
      publish: async (event: unknown) => { events.push(event); },
    },
  });

  assert.deepEqual(result, {
    ok: true,
    value: {
      invitationId,
      organizationId,
      contractorName: 'Riley Morgan',
    },
  });
  assert.equal(redeemed, true);
  assert.equal(events.length, 1);
  const event = events[0] as {
    readonly id: string;
    readonly aggregateId: string;
    readonly type: string;
    readonly occurredAt: Date;
    readonly payload: unknown;
  };
  assert.match(event.id, /^[0-9a-f-]{36}$/);
  assert.equal(event.aggregateId, invitationId);
  assert.equal(event.type, 'onboarding.contractor-invitation-redeemed.v1');
  assert.equal(event.occurredAt, now);
  assert.deepEqual(event.payload, { invitationId, principalId });
});

test("a provider account without a verified contact email cannot redeem a contractor invitation", async () => {
  const organizationId = randomUUID() as OrganizationId;
  let invitationLookups = 0;
  let membershipWrites = 0;
  let membershipWorkPublished = false;
  const result = await redeemContractorInvitation({
    organizationId,
    principal: {
      id: randomUUID() as PrincipalId,
      kind: 'user',
      permissions: [],
    },
    now: new Date('2026-01-01T00:00:00.000Z'),
  } as ExecutionContext, { token: invitationToken }, {
    repository: {
      findPendingInvitationByToken: async () => {
        invitationLookups += 1;
        return undefined;
      },
      redeemInvitation: async () => {
        membershipWrites += 1;
        return true;
      },
    },
    eventPublisher: {
      publish: async () => { membershipWorkPublished = true; },
    },
  });

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(invitationLookups, 0);
  assert.equal(membershipWrites, 0);
  assert.equal(membershipWorkPublished, false);
});

test("a verified contractor with a different contact email cannot redeem an invitation", async () => {
  const organizationId = randomUUID() as OrganizationId;
  const principalId = randomUUID() as PrincipalId;
  const invitationId = randomUUID();
  const now = new Date('2026-01-01T00:00:00.000Z');
  const invitation = {
    id: invitationId,
    organizationId,
    contractorName: 'Riley Morgan',
    destinationEmail: invitationEmail,
    tokenHash: createHash('sha256').update(invitationToken).digest(),
    expiresAt: new Date('2026-01-31T00:00:00.000Z'),
    status: 'pending' as const,
    issuedByPrincipalId: randomUUID() as PrincipalId,
    issuedAt: new Date('2025-12-31T00:00:00.000Z'),
  };
  let invitationLookups = 0;
  let invitationRedemptions = 0;
  let membershipWorkPublished = false;
  const result = await redeemContractorInvitation({
    organizationId,
    principal: {
      id: principalId,
      kind: 'user',
      permissions: [],
      verifiedContactEmail: 'different@example.test',
    },
    now,
  } as ExecutionContext, { token: invitationToken }, {
    repository: {
      findPendingInvitationByToken: async (scope: OrganizationId, tokenHash: Uint8Array) => {
        invitationLookups += 1;
        return scope === organizationId && Buffer.from(tokenHash).equals(invitation.tokenHash) ? invitation : undefined;
      },
      redeemInvitation: async () => {
        invitationRedemptions += 1;
        return true;
      },
    },
    eventPublisher: {
      publish: async () => { membershipWorkPublished = true; },
    },
  });

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(invitationLookups, 1);
  assert.equal(invitationRedemptions, 0);
  assert.equal(invitation.status, 'pending');
  assert.equal(membershipWorkPublished, false);
});
