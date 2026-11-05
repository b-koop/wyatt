import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { ExpenseClaimDetails } from '../src/contracts.js';
import { getExpenseClaimForReview } from '../src/application/get-expense-claim-for-review.js';

const reviewer: ExecutionContext = {
  organizationId: 'organization-a' as ExecutionContext['organizationId'],
  principal: {
    id: 'reviewer-a' as ExecutionContext['principal']['id'],
    kind: 'user',
    permissions: ['finance.expense.review.read'],
  },
  now: new Date('2026-01-20T00:00:00.000Z'),
};

const claim: ExpenseClaimDetails = {
  id: '00000000-0000-4000-8000-000000000001',
  amount: 42.75,
  transactionDate: '2026-01-14',
  currency: 'EUR',
  conversionBasis: null,
  purpose: 'Parking for a customer site visit',
  receiptReference: 'receipt://claim-1',
  employeePrincipalId: 'employee-a' as ExpenseClaimDetails['employeePrincipalId'],
  possibleDuplicate: false,
  reviewStatus: 'pending_review',
  decisionHistory: [],
};

test('an authorized non-claimant can read claim details and receipt evidence', async () => {
  let queried = false;
  const result = await getExpenseClaimForReview(reviewer, { claimId: claim.id }, {
    async findClaimForReview(organizationId, claimId) {
      queried = true;
      assert.equal(organizationId, reviewer.organizationId);
      assert.equal(claimId, claim.id);
      return claim;
    },
  });

  assert.equal(queried, true);
  assert.deepEqual(result, { ok: true, value: claim });
  assert.equal(result.ok && result.value.receiptReference, 'receipt://claim-1');
});

test('a person without finance review permission cannot read claim details', async () => {
  let queried = false;
  const result = await getExpenseClaimForReview({
    ...reviewer,
    principal: { ...reviewer.principal, permissions: [] },
  }, { claimId: claim.id }, {
    async findClaimForReview() {
      queried = true;
      return claim;
    },
  });

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(queried, false);
});

test('a claimant cannot use reviewer access to read their own claim', async () => {
  let queried = false;
  const result = await getExpenseClaimForReview({
    ...reviewer,
    principal: { ...reviewer.principal, id: claim.employeePrincipalId },
  }, { claimId: claim.id }, {
    async findClaimForReview() {
      queried = true;
      return claim;
    },
  });

  assert.equal(queried, true);
  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
});
