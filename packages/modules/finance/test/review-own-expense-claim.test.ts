import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { OwnExpenseClaimDetails } from '../src/contracts.js';
import { getOwnExpenseClaim } from '../src/application/get-own-expense-claim.js';

const context: ExecutionContext = {
  organizationId: 'organization-a' as ExecutionContext['organizationId'],
  principal: {
    id: 'employee-a' as ExecutionContext['principal']['id'],
    kind: 'user',
    permissions: ['finance.expense.read.own'],
  },
  now: new Date('2026-01-20T00:00:00.000Z'),
};

const expenseClaim: OwnExpenseClaimDetails = {
  id: '00000000-0000-4000-8000-000000000001',
  amount: 42.75,
  transactionDate: '2026-01-14',
  currency: 'EUR',
  conversionBasis: null,
  purpose: 'Parking for a customer site visit',
  possibleDuplicate: false,
  reviewStatus: 'pending_review',
  decisionHistory: [{
    eventType: 'submitted',
    amount: 42.75,
    transactionDate: '2026-01-14',
    currency: 'EUR',
    purpose: 'Parking for a customer site visit',
    possibleDuplicate: false,
    reviewStatus: 'pending_review',
    recordedAt: context.now,
  }],
};

test('an employee sees their own original expense claim details and decision history', async () => {
  const result = await getOwnExpenseClaim(context, { claimId: expenseClaim.id }, {
    async findOwnClaim(organizationId, principalId, claimId) {
      assert.equal(organizationId, context.organizationId);
      assert.equal(principalId, context.principal.id);
      assert.equal(claimId, expenseClaim.id);
      return expenseClaim;
    },
  });

  assert.deepEqual(result, { ok: true, value: expenseClaim });
});

test('an employee cannot review another employee’s expense claim', async () => {
  const result = await getOwnExpenseClaim(context, { claimId: expenseClaim.id }, {
    async findOwnClaim() {
      return undefined;
    },
  });

  assert.deepEqual(result, { ok: false, error: { code: 'not_found' } });
});

test('an employee without expense-review authority cannot read claim details', async () => {
  let readClaim = false;
  const result = await getOwnExpenseClaim({
    ...context,
    principal: { ...context.principal, permissions: [] },
  }, { claimId: expenseClaim.id }, {
    async findOwnClaim() {
      readClaim = true;
      return expenseClaim;
    },
  });

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(readClaim, false);
});
