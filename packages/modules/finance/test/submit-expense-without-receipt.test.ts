import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { ExecutionContext } from '@wyatt/kernel';
import { submitExpenseClaim } from '../src/application/submit-expense-claim.js';
import type { ExpenseClaim } from '../src/contracts.js';

const context: ExecutionContext = {
  organizationId: 'organization-a' as ExecutionContext['organizationId'],
  principal: {
    id: 'employee-a' as ExecutionContext['principal']['id'],
    kind: 'user',
    permissions: ['finance.expense.submit'],
  },
  now: new Date('2026-01-20T00:00:00.000Z'),
};

const explanation = 'The supplier did not provide a receipt for the parking purchase.';
const expenseWithoutReceipt = {
  amount: 42.75,
  transactionDate: '2026-01-14',
  currency: 'USD',
  purpose: 'Parking for a customer site visit',
  missingReceiptExplanation: explanation,
};

test('an employee can submit an expense without a receipt and preserve the explanation for review', async () => {
  const savedInputs: unknown[] = [];
  const repository = {
    async hasExactMatchingClaim() {
      return false;
    },
    async create(organizationId: ExpenseClaim['organizationId'], employeePrincipalId: ExpenseClaim['employeePrincipalId'], input: typeof expenseWithoutReceipt, submittedAt: Date, possibleDuplicate?: boolean) {
      savedInputs.push(input);
      return {
        id: '00000000-0000-4000-8000-000000000001',
        organizationId,
        employeePrincipalId,
        ...input,
        possibleDuplicate: possibleDuplicate ?? false,
        reviewStatus: 'pending_review' as const,
        submittedAt,
      };
    },
  };

  const result = await submitExpenseClaim(context, expenseWithoutReceipt, repository);

  assert.deepEqual(result, {
    ok: true,
    value: {
      id: '00000000-0000-4000-8000-000000000001',
      organizationId: context.organizationId,
      employeePrincipalId: context.principal.id,
      ...expenseWithoutReceipt,
      possibleDuplicate: false,
      reviewStatus: 'pending_review',
      submittedAt: context.now,
    },
  });
  assert.deepEqual(savedInputs, [expenseWithoutReceipt]);
});

test('an expense without a receipt cannot be submitted without a non-blank explanation', async () => {
  let persisted = false;
  let matchingClaimsLookedUp = false;
  const invalidInputs = [
    { ...expenseWithoutReceipt, missingReceiptExplanation: '  ' },
    {
      amount: expenseWithoutReceipt.amount,
      transactionDate: expenseWithoutReceipt.transactionDate,
      currency: expenseWithoutReceipt.currency,
      purpose: expenseWithoutReceipt.purpose,
    },
  ];
  const repository = {
    async hasExactMatchingClaim() {
      matchingClaimsLookedUp = true;
      return false;
    },
    async create() {
      persisted = true;
      throw new Error('An expense without a receipt explanation must not be persisted');
    },
  };

  for (const invalidInput of invalidInputs) {
    const result = await submitExpenseClaim(context, invalidInput, repository);
    assert.deepEqual(result, { ok: false, error: { code: 'invalid_input' } });
  }
  assert.equal(persisted, false);
  assert.equal(matchingClaimsLookedUp, false);
});
