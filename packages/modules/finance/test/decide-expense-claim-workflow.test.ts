import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { ExpenseClaim } from '../src/contracts.js';
import { decideExpenseClaimWorkflow } from '../src/application/decide-expense-claim-workflow.js';

const context: ExecutionContext = {
  organizationId: 'organization-a' as ExecutionContext['organizationId'],
  principal: {
    id: 'worker-a' as ExecutionContext['principal']['id'],
    kind: 'client',
    permissions: ['finance.expense.workflow.decide'],
  },
  now: new Date('2026-01-20T00:00:00.000Z'),
};

const pendingClaim: ExpenseClaim = {
  id: '00000000-0000-4000-8000-000000000001',
  organizationId: context.organizationId,
  employeePrincipalId: 'employee-a' as ExecutionContext['principal']['id'],
  amount: 42.75,
  transactionDate: '2026-01-14',
  currency: 'EUR',
  purpose: 'Parking for a customer site visit',
  receiptReference: 'receipt://claim-1',
  possibleDuplicate: false,
  reviewStatus: 'pending_review',
  submittedAt: new Date('2026-01-15T00:00:00.000Z'),
};

for (const decision of [
  { outcome: 'approved' as const, reasons: ['within policy', 'receipt verified'] },
  { outcome: 'rejected' as const, reasons: ['outside policy', 'duplicate expense'] },
]) {
  test(`finance history preserves every reason when the decision is ${decision.outcome}`, async () => {
    const terminalClaim: ExpenseClaim = { ...pendingClaim, reviewStatus: decision.outcome };
    let received: unknown[] | undefined;
    const result = await decideExpenseClaimWorkflow(context, {
      claimId: pendingClaim.id,
      outcome: decision.outcome,
      reasons: decision.reasons,
    }, {
      async decidePendingClaim(...args) {
        received = args;
        return terminalClaim;
      },
    });

    assert.deepEqual(received, [
      context.organizationId,
      context.principal.id,
      pendingClaim.id,
      decision.outcome,
      decision.reasons,
      context.now,
    ]);
    assert.deepEqual(result, { ok: true, value: terminalClaim });
  });
}

test('a workflow decision without a reason is rejected', async () => {
  let invoked = false;
  const result = await decideExpenseClaimWorkflow(context, {
    claimId: pendingClaim.id,
    outcome: 'approved',
    reasons: [],
  }, {
    async decidePendingClaim() {
      invoked = true;
      return pendingClaim;
    },
  });

  assert.deepEqual(result, { ok: false, error: { code: 'invalid_input' } });
  assert.equal(invoked, false);
});

test('a caller without finance decision permission cannot apply a claim decision', async () => {
  let invoked = false;
  const result = await decideExpenseClaimWorkflow({
    ...context,
    principal: { ...context.principal, permissions: ['finance.expense.review.read'] },
  }, {
    claimId: pendingClaim.id,
    outcome: 'approved',
    reasons: ['within policy'],
  }, {
    async decidePendingClaim() {
      invoked = true;
      return pendingClaim;
    },
  });

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(invoked, false);
});

test('a user cannot act as the finance workflow decision worker', async () => {
  let invoked = false;
  const result = await decideExpenseClaimWorkflow({
    ...context,
    principal: { ...context.principal, kind: 'user' },
  }, {
    claimId: pendingClaim.id,
    outcome: 'approved',
    reasons: ['within policy'],
  }, {
    async decidePendingClaim() {
      invoked = true;
      return pendingClaim;
    },
  });

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(invoked, false);
});

test('a decision with an invalid claim identifier is rejected', async () => {
  let invoked = false;
  const result = await decideExpenseClaimWorkflow(context, {
    claimId: 'not-a-claim-id',
    outcome: 'approved',
    reasons: ['within policy'],
  }, {
    async decidePendingClaim() {
      invoked = true;
      return pendingClaim;
    },
  });

  assert.deepEqual(result, { ok: false, error: { code: 'invalid_input' } });
  assert.equal(invoked, false);
});

test('a late workflow decision cannot change a claim that is no longer pending', async () => {
  let invoked = false;
  const result = await decideExpenseClaimWorkflow(context, {
    claimId: pendingClaim.id,
    outcome: 'approved',
    reasons: ['within policy'],
  }, {
    async decidePendingClaim() {
      invoked = true;
      return undefined;
    },
  });

  assert.equal(invoked, true);
  assert.deepEqual(result, { ok: false, error: { code: 'conflict' } });
});
