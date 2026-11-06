import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { ExecutionContext } from '@wyatt/kernel';
import { correctReturnedExpenseClaim } from '../src/application/correct-returned-expense-claim.js';
import type { ExpenseClaim } from '../src/contracts.js';

const employeeContext: ExecutionContext = {
  organizationId: 'organization-a' as ExecutionContext['organizationId'],
  principal: {
    id: 'employee-a' as ExecutionContext['principal']['id'],
    kind: 'user',
    permissions: ['finance.expense.correct.own'],
  },
  now: new Date('2026-01-20T00:00:00.000Z'),
};

const correctionInput = {
  claimId: '00000000-0000-4000-8000-000000000001',
  purpose: 'Parking for the customer visit at the corrected location',
  receiptReference: 'receipts/expense-001-corrected',
};

test('an employee corrects purpose and receipt evidence on a returned expense claim without changing its amount, date, or currency', async () => {
  const correctedClaim: ExpenseClaim = {
    id: correctionInput.claimId,
    organizationId: employeeContext.organizationId,
    employeePrincipalId: employeeContext.principal.id,
    amount: 42.75,
    transactionDate: '2026-01-14',
    currency: 'USD',
    purpose: correctionInput.purpose,
    receiptReference: correctionInput.receiptReference,
    possibleDuplicate: false,
    reviewStatus: 'pending_review',
    submittedAt: new Date('2026-01-20T00:00:00.000Z'),
  };
  let recordedCorrection: unknown;
  const result = await correctReturnedExpenseClaim(employeeContext, correctionInput, {
    async correctReturnedClaim(organizationId, employeePrincipalId, claimId, correction, correctedAt) {
      assert.equal(organizationId, employeeContext.organizationId);
      assert.equal(employeePrincipalId, employeeContext.principal.id);
      assert.equal(claimId, correctionInput.claimId);
      assert.equal(correctedAt.getTime(), employeeContext.now.getTime());
      recordedCorrection = correction;
      return correctedClaim;
    },
  });

  assert.equal(result.ok, true, 'the employee must be able to resubmit a returned claim for review');
  if (!result.ok) assert.fail('the corrected claim must return to pending review');
  assert.equal(result.value.reviewStatus, 'pending_review');
  assert.equal(result.value.amount, 42.75);
  assert.equal(result.value.transactionDate, '2026-01-14');
  assert.equal(result.value.currency, 'USD');
  assert.equal(result.value.purpose, correctionInput.purpose);
  assert.equal(result.value.receiptReference, correctionInput.receiptReference);
  assert.deepEqual(recordedCorrection, {
    purpose: correctionInput.purpose,
    receiptReference: correctionInput.receiptReference,
  });
});

test('a returned expense claim cannot be corrected with a blank purpose', async () => {
  let correctionAttempted = false;
  const result = await correctReturnedExpenseClaim(employeeContext, {
    ...correctionInput,
    purpose: '  ',
  }, {
    async correctReturnedClaim() {
      correctionAttempted = true;
      return undefined;
    },
  });

  assert.deepEqual(result, { ok: false, error: { code: 'invalid_input' } });
  assert.equal(correctionAttempted, false);
});

test('a returned expense claim cannot be corrected without receipt evidence or an explanation', async () => {
  let correctionAttempted = false;
  const result = await correctReturnedExpenseClaim(employeeContext, {
    claimId: correctionInput.claimId,
    purpose: correctionInput.purpose,
  }, {
    async correctReturnedClaim() {
      correctionAttempted = true;
      return undefined;
    },
  });

  assert.deepEqual(result, { ok: false, error: { code: 'invalid_input' } });
  assert.equal(correctionAttempted, false);
});

test('a person without own-expense correction authority cannot change a returned expense claim', async () => {
  let correctionAttempted = false;
  const result = await correctReturnedExpenseClaim({
    ...employeeContext,
    principal: { ...employeeContext.principal, permissions: [] },
  }, correctionInput, {
    async correctReturnedClaim() {
      correctionAttempted = true;
      return undefined;
    },
  });

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(correctionAttempted, false);
});
