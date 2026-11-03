import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { ExecutionContext } from '@wyatt/kernel';
import { submitExpenseClaim } from '../src/application/submit-expense-claim.js';
import type { ExpenseClaim, SubmitExpenseClaimInput } from '../src/contracts.js';

const context: ExecutionContext = {
  organizationId: 'organization-a' as ExecutionContext['organizationId'],
  principal: {
    id: 'employee-a' as ExecutionContext['principal']['id'],
    kind: 'user',
    permissions: ['finance.expense.submit'],
  },
  now: new Date('2026-01-20T00:00:00.000Z'),
};

const expense: SubmitExpenseClaimInput = {
  amount: 42.75,
  transactionDate: '2026-01-14',
  currency: 'USD',
  purpose: 'Parking for a customer site visit',
  receiptReference: 'receipts/expense-001',
};

test('an employee sees a submitted expense with its receipt reference and pending review status', async () => {
  let persisted: (ExpenseClaim & { readonly possibleDuplicate: boolean }) | undefined;
  const repository = {
    async hasExactMatchingClaim() {
      return false;
    },
    async create(organizationId: ExpenseClaim['organizationId'], employeePrincipalId: ExpenseClaim['employeePrincipalId'], input: SubmitExpenseClaimInput, submittedAt: Date, possibleDuplicate?: boolean) {
      persisted = {
        id: '00000000-0000-4000-8000-000000000001',
        organizationId,
        employeePrincipalId,
        ...input,
        possibleDuplicate: possibleDuplicate ?? false,
        reviewStatus: 'pending_review',
        submittedAt,
      };
      return persisted;
    },
  };

  const result = await submitExpenseClaim(context, expense, repository);

  assert.deepEqual(result, { ok: true, value: persisted });
  assert.equal(persisted?.amount, expense.amount);
  assert.equal(persisted?.transactionDate, expense.transactionDate);
  assert.equal(persisted?.currency, expense.currency);
  assert.equal(persisted?.purpose, expense.purpose);
  assert.equal(persisted?.receiptReference, expense.receiptReference);
  assert.equal(persisted?.reviewStatus, 'pending_review');
});

test('an employee without expense-submission authority cannot persist a claim', async () => {
  let persisted = false;
  let matchingClaimsLookedUp = false;
  const repository = {
    async hasExactMatchingClaim() {
      matchingClaimsLookedUp = true;
      return false;
    },
    async create() {
      persisted = true;
      throw new Error('A caller without expense-submission authority must not persist a claim');
    },
  };
  const result = await submitExpenseClaim({
    ...context,
    principal: { ...context.principal, permissions: [] },
  }, expense, repository);

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(persisted, false);
  assert.equal(matchingClaimsLookedUp, false);
});

test('an expense with a non-positive amount is rejected before persistence', async () => {
  let persisted = false;
  let matchingClaimsLookedUp = false;
  const repository = {
    async hasExactMatchingClaim() {
      matchingClaimsLookedUp = true;
      return false;
    },
    async create() {
      persisted = true;
      throw new Error('An invalid expense must not be persisted');
    },
  };
  const result = await submitExpenseClaim(context, { ...expense, amount: 0 }, repository);

  assert.deepEqual(result, { ok: false, error: { code: 'invalid_input' } });
  assert.equal(persisted, false);
  assert.equal(matchingClaimsLookedUp, false);
});
