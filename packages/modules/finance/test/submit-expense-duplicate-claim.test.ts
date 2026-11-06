import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { OrganizationId, PrincipalId, ExecutionContext } from '@wyatt/kernel';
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

const matchingExpense: SubmitExpenseClaimInput = {
  amount: 42.75,
  transactionDate: '2026-01-14',
  currency: 'USD',
  purpose: 'Taxi fare after the customer visit',
  receiptReference: 'receipts/expense-002',
};

test("an employee's matching expense is flagged for review without being rejected", async () => {
  let matchLookups = 0;
  let savedAsPossibleDuplicate: boolean | undefined;
  const repository = {
    async hasExactMatchingClaim(
      _organizationId: OrganizationId,
      _employeePrincipalId: PrincipalId,
      _input: SubmitExpenseClaimInput,
    ): Promise<boolean> {
      matchLookups += 1;
      return true;
    },
    async create(
      organizationId: OrganizationId,
      employeePrincipalId: PrincipalId,
      input: SubmitExpenseClaimInput,
      submittedAt: Date,
      possibleDuplicate?: boolean,
    ): Promise<ExpenseClaim> {
      savedAsPossibleDuplicate = possibleDuplicate;
      return {
        id: '00000000-0000-4000-8000-000000000002',
        organizationId,
        employeePrincipalId,
        ...input,
        possibleDuplicate: possibleDuplicate ?? false,
        reviewStatus: 'pending_review',
        submittedAt,
      } as ExpenseClaim;
    },
  };

  const result = await submitExpenseClaim(context, matchingExpense, repository);

  assert.equal(matchLookups, 1, 'the employee’s existing claims must be checked before accepting the submission');
  assert.equal(savedAsPossibleDuplicate, true, 'a matching claim must be marked in the saved record');
  assert.equal(result.ok, true, 'a possible duplicate remains an accepted expense claim');
  if (!result.ok) assert.fail('the matching claim must be sent for review, not rejected');
  assert.equal('possibleDuplicate' in result.value ? result.value.possibleDuplicate : undefined, true);
  assert.equal(result.value.reviewStatus, 'pending_review');
});
