import { strict as assert } from 'node:assert';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { createDatabase, withOrganization } from '@wyatt/db';
import { migrateModule } from '@wyatt/db/migrate';
import type { ExecutionContext } from '@wyatt/kernel';
import { organizationMigrations } from '@wyatt/organization/migrations';
import { createWyattApplication } from '@wyatt/service';
import { financeMigrations } from '../src/migrations.js';

const ownerUrl = process.env.DATABASE_OWNER_URL;
const appUrl = process.env.DATABASE_APP_URL;
if (!ownerUrl || !appUrl) throw new Error('DATABASE_OWNER_URL and DATABASE_APP_URL are required for expense claim correction integration tests');

const returnReason = 'Please update the receipt evidence to match the submitted expense.';
const correctedPurpose = 'Parking for the customer visit at the corrected location';
const correctedReceiptReference = 'receipts/expense-001-corrected';

test('a returned expense claim keeps its submitted amount, date, and currency when the employee corrects purpose and receipt evidence', async () => {
  await migrateModule(ownerUrl, 'organization', organizationMigrations);
  await migrateModule(ownerUrl, 'finance', financeMigrations);
  const owner = createDatabase(ownerUrl);
  const app = createDatabase(appUrl);
  const organizationA = randomUUID() as ExecutionContext['organizationId'];
  const organizationB = randomUUID() as ExecutionContext['organizationId'];
  const createdOrganizations: string[] = [];

  try {
    for (const organizationId of [organizationA, organizationB]) {
      await withOrganization(owner, { organizationId }, async (_transaction, client) => {
        await client.query(
          `INSERT INTO organization.workspaces (organization_id, name, primary_operating_jurisdiction, created_by_principal_id)
           VALUES ($1, 'Expense correction test', 'United States', $2)`,
          [organizationId, `creator-${organizationId}`],
        );
      });
      createdOrganizations.push(organizationId);
    }

    const wyatt = createWyattApplication({ database: app, organizationBaseDomain: 'example.test' });
    const employeeContext: ExecutionContext = {
      organizationId: organizationA,
      principal: {
        id: 'employee-a' as ExecutionContext['principal']['id'],
        kind: 'user',
        permissions: ['finance.expense.submit', 'finance.expense.read.own'],
      },
      now: new Date('2026-01-20T00:00:00.000Z'),
    };
    const reviewerContext: ExecutionContext = {
      ...employeeContext,
      principal: {
        id: 'reviewer-a' as ExecutionContext['principal']['id'],
        kind: 'user',
        permissions: ['finance.expense.review.return'],
      },
    };
    const submission = await wyatt.modules.finance.submitExpenseClaim(employeeContext, {
      amount: 42.75,
      transactionDate: '2026-01-14',
      currency: 'USD',
      purpose: 'Parking for a customer site visit',
      receiptReference: 'receipts/expense-001',
    });
    assert.equal(submission.ok, true);
    if (!submission.ok) assert.fail('the employee claim must be submitted before it can be returned');

    const returned = await wyatt.modules.finance.returnExpenseClaim(reviewerContext, {
      claimId: submission.value.id,
      reason: returnReason,
    });
    assert.equal(returned.ok, true);
    if (!returned.ok) assert.fail('a different reviewer must return the pending claim before correction');

    const employeeCorrectionContext: ExecutionContext = {
      ...employeeContext,
      principal: {
        ...employeeContext.principal,
        permissions: [...employeeContext.principal.permissions, 'finance.expense.correct.own'],
      },
    };
    const correction = await wyatt.modules.finance.correctReturnedExpenseClaim(employeeCorrectionContext, {
      claimId: submission.value.id,
      purpose: correctedPurpose,
      receiptReference: correctedReceiptReference,
    });
    assert.equal(correction.ok, true);
    if (!correction.ok) assert.fail('the employee must be able to correct and resubmit their returned claim');
    assert.deepEqual({
      amount: correction.value.amount,
      transactionDate: correction.value.transactionDate,
      currency: correction.value.currency,
      purpose: correction.value.purpose,
      receiptReference: correction.value.receiptReference,
      reviewStatus: correction.value.reviewStatus,
    }, {
      amount: 42.75,
      transactionDate: '2026-01-14',
      currency: 'USD',
      purpose: correctedPurpose,
      receiptReference: correctedReceiptReference,
      reviewStatus: 'pending_review',
    });

    const ownClaim = await wyatt.modules.finance.getOwnExpenseClaim(employeeContext, { claimId: submission.value.id });
    assert.equal(ownClaim.ok, true);
    if (!ownClaim.ok) assert.fail('the employee must see their corrected claim and decision history');
    assert.deepEqual(ownClaim.value.decisionHistory.map((entry) => ({
      eventType: entry.eventType,
      amount: entry.amount,
      transactionDate: entry.transactionDate,
      currency: entry.currency,
      purpose: entry.purpose,
      receiptReference: entry.receiptReference,
      reviewStatus: entry.reviewStatus,
      reason: entry.reason,
    })), [
      {
        eventType: 'submitted',
        amount: 42.75,
        transactionDate: '2026-01-14',
        currency: 'USD',
        purpose: 'Parking for a customer site visit',
        receiptReference: 'receipts/expense-001',
        reviewStatus: 'pending_review',
        reason: undefined,
      },
      {
        eventType: 'returned',
        amount: 42.75,
        transactionDate: '2026-01-14',
        currency: 'USD',
        purpose: 'Parking for a customer site visit',
        receiptReference: 'receipts/expense-001',
        reviewStatus: 'returned',
        reason: returnReason,
      },
      {
        eventType: 'corrected',
        amount: 42.75,
        transactionDate: '2026-01-14',
        currency: 'USD',
        purpose: correctedPurpose,
        receiptReference: correctedReceiptReference,
        reviewStatus: 'pending_review',
        reason: undefined,
      },
    ]);

    const otherEmployee = await wyatt.modules.finance.correctReturnedExpenseClaim({
      ...employeeCorrectionContext,
      principal: { ...employeeCorrectionContext.principal, id: 'employee-b' as ExecutionContext['principal']['id'] },
    }, {
      claimId: submission.value.id,
      purpose: 'Another employee cannot change this claim',
      receiptReference: 'receipts/other-employee',
    });
    assert.deepEqual(otherEmployee, { ok: false, error: { code: 'not_found' } });

    const otherOrganization = await wyatt.modules.finance.correctReturnedExpenseClaim({
      ...employeeCorrectionContext,
      organizationId: organizationB,
    }, {
      claimId: submission.value.id,
      purpose: 'Another organization cannot change this claim',
      receiptReference: 'receipts/other-organization',
    });
    assert.deepEqual(otherOrganization, { ok: false, error: { code: 'not_found' } });

    const repeatedCorrection = await wyatt.modules.finance.correctReturnedExpenseClaim(employeeCorrectionContext, {
      claimId: submission.value.id,
      purpose: 'A pending claim cannot be corrected a second time',
      receiptReference: 'receipts/expense-001-second-correction',
    });
    assert.deepEqual(repeatedCorrection, { ok: false, error: { code: 'not_found' } });

    const originalClaim = await withOrganization(app, { organizationId: organizationA }, async (_transaction, client) =>
      client.query<{ amount: string; transaction_date: string; currency: string; purpose: string; receipt_reference: string; review_status: string }>(
        `SELECT amount::text AS amount, to_char(transaction_date, 'YYYY-MM-DD') AS transaction_date,
          currency, purpose, receipt_reference, review_status FROM finance.expense_claims WHERE id=$1`,
        [submission.value.id],
      ),
    );
    assert.deepEqual(originalClaim.rows, [{
      amount: '42.75',
      transaction_date: '2026-01-14',
      currency: 'USD',
      purpose: 'Parking for a customer site visit',
      receipt_reference: 'receipts/expense-001',
      review_status: 'pending_review',
    }]);

    const historyTable = await app.pool.query<{ relrowsecurity: boolean; relforcerowsecurity: boolean; can_update: boolean; can_delete: boolean }>(
      `SELECT c.relrowsecurity, c.relforcerowsecurity,
         has_table_privilege(current_user, 'finance.expense_claim_history', 'UPDATE') AS can_update,
         has_table_privilege(current_user, 'finance.expense_claim_history', 'DELETE') AS can_delete
       FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
       WHERE n.nspname='finance' AND c.relname='expense_claim_history' AND c.relkind='r'`,
    );
    assert.deepEqual(historyTable.rows, [{ relrowsecurity: true, relforcerowsecurity: true, can_update: false, can_delete: false }]);
    assert.equal((await app.pool.query('SELECT id FROM finance.expense_claim_history')).rowCount, 0);
    const hiddenHistory = await withOrganization(app, { organizationId: organizationB }, async (_transaction, client) =>
      client.query('SELECT id FROM finance.expense_claim_history'),
    );
    assert.equal(hiddenHistory.rowCount, 0);
  } finally {
    for (const organizationId of createdOrganizations) {
      await owner.pool.query('DELETE FROM organization.workspaces WHERE organization_id=$1', [organizationId]);
    }
    await Promise.all([owner.close(), app.close()]);
  }
});
