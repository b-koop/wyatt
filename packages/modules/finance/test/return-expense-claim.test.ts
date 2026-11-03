import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { ExecutionContext } from '@wyatt/kernel';
import { returnExpenseClaim } from '../src/application/return-expense-claim.js';
import type { ExpenseClaim } from '../src/contracts.js';

const reviewerContext: ExecutionContext = {
  organizationId: 'organization-a' as ExecutionContext['organizationId'],
  principal: {
    id: 'reviewer-a' as ExecutionContext['principal']['id'],
    kind: 'user',
    permissions: ['finance.expense.review.return'],
  },
  now: new Date('2026-01-20T00:00:00.000Z'),
};

const returnInput = {
  claimId: '00000000-0000-4000-8000-000000000001',
  reason: 'Please update the receipt evidence to match the submitted expense.',
};

test('a reviewer returns an employee expense claim with a reason', async () => {
  const returnedClaim = {
    id: returnInput.claimId,
    organizationId: reviewerContext.organizationId,
    employeePrincipalId: 'employee-a' as ExecutionContext['principal']['id'],
    amount: 42.75,
    transactionDate: '2026-01-14',
    currency: 'USD',
    purpose: 'Parking for a customer site visit',
    receiptReference: 'receipts/expense-001',
    possibleDuplicate: false,
    reviewStatus: 'returned',
    submittedAt: new Date('2026-01-20T00:00:00.000Z'),
  } as unknown as ExpenseClaim;
  let recordedReason: string | undefined;
  const result = await returnExpenseClaim(reviewerContext, returnInput, {
    async returnClaim(organizationId, reviewerPrincipalId, claimId, reason, returnedAt) {
      assert.equal(organizationId, reviewerContext.organizationId);
      assert.equal(reviewerPrincipalId, reviewerContext.principal.id);
      assert.equal(claimId, returnInput.claimId);
      assert.equal(returnedAt.getTime(), reviewerContext.now.getTime());
      recordedReason = reason;
      return returnedClaim;
    },
  });

  assert.equal(result.ok, true, 'a returned claim must not be treated as approved or rejected permanently');
  if (!result.ok) assert.fail('an authorized reviewer must be able to return the claim with a reason');
  assert.equal(result.value.reviewStatus, 'returned');
  assert.equal(recordedReason, returnInput.reason);
});

test('a reviewer cannot return an expense claim without a reason', async () => {
  let returnAttempted = false;
  const result = await returnExpenseClaim(reviewerContext, { ...returnInput, reason: '  ' }, {
    async returnClaim() {
      returnAttempted = true;
      return undefined;
    },
  });

  assert.deepEqual(result, { ok: false, error: { code: 'invalid_input' } });
  assert.equal(returnAttempted, false);
});

test('a person without return authority cannot change an expense claim', async () => {
  let returnAttempted = false;
  const result = await returnExpenseClaim({
    ...reviewerContext,
    principal: { ...reviewerContext.principal, permissions: [] },
  }, returnInput, {
    async returnClaim() {
      returnAttempted = true;
      return undefined;
    },
  });

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(returnAttempted, false);
});
