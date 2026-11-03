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
if (!ownerUrl || !appUrl) throw new Error('DATABASE_OWNER_URL and DATABASE_APP_URL are required for expense claim return integration tests');

const returnReason = 'Please update the receipt evidence to match the submitted expense.';

test('a reviewer return is visible with its reason in the employee claim history without changing the original submission', async () => {
  await migrateModule(ownerUrl, 'organization', organizationMigrations);
  await migrateModule(ownerUrl, 'finance', financeMigrations);
  const owner = createDatabase(ownerUrl);
  const app = createDatabase(appUrl);
  const organizationA = randomUUID() as ExecutionContext['organizationId'];
  const organizationB = randomUUID() as ExecutionContext['organizationId'];
  const createdOrganizations: string[] = [];

  try {
    const role = await app.pool.query<{ current_user: string; rolsuper: boolean; rolbypassrls: boolean }>(
      'SELECT current_user, (SELECT rolsuper FROM pg_roles WHERE rolname=current_user) AS rolsuper, (SELECT rolbypassrls FROM pg_roles WHERE rolname=current_user) AS rolbypassrls',
    );
    assert.deepEqual(role.rows[0], { current_user: 'wyatt_app', rolsuper: false, rolbypassrls: false });

    for (const organizationId of [organizationA, organizationB]) {
      await withOrganization(owner, { organizationId }, async (_transaction, client) => {
        await client.query(
          `INSERT INTO organization.workspaces (organization_id, name, primary_operating_jurisdiction, created_by_principal_id)
           VALUES ($1, 'Expense return test', 'United States', $2)`,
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
    const employeeWithReturnPermission: ExecutionContext = {
      ...employeeContext,
      principal: { ...employeeContext.principal, permissions: ['finance.expense.read.own', 'finance.expense.review.return'] },
    };
    const reviewerContext: ExecutionContext = {
      ...employeeContext,
      principal: {
        id: 'reviewer-a' as ExecutionContext['principal']['id'],
        kind: 'user',
        permissions: ['finance.expense.review.return'],
      },
    };
    const claimResult = await wyatt.modules.finance.submitExpenseClaim(employeeContext, {
      amount: 42.75,
      transactionDate: '2026-01-14',
      currency: 'USD',
      purpose: 'Parking for a customer site visit',
      receiptReference: 'receipts/expense-001',
    });
    assert.equal(claimResult.ok, true);
    if (!claimResult.ok) assert.fail('the employee claim must be submitted before review');

    const selfReturn = await wyatt.modules.finance.returnExpenseClaim(employeeWithReturnPermission, {
      claimId: claimResult.value.id,
      reason: returnReason,
    });
    assert.deepEqual(selfReturn, { ok: false, error: { code: 'not_found' } }, 'the submitting employee cannot return their own claim');

    const returned = await wyatt.modules.finance.returnExpenseClaim(reviewerContext, {
      claimId: claimResult.value.id,
      reason: returnReason,
    });
    assert.equal(returned.ok, true);
    if (!returned.ok) assert.fail('a different authorized reviewer must be able to return the pending claim');
    assert.equal(returned.value.reviewStatus, 'returned');

    const repeatedReturn = await wyatt.modules.finance.returnExpenseClaim(reviewerContext, {
      claimId: claimResult.value.id,
      reason: returnReason,
    });
    assert.deepEqual(repeatedReturn, { ok: false, error: { code: 'not_found' } }, 'a returned claim cannot be returned a second time');

    const employeeView = await wyatt.modules.finance.getOwnExpenseClaim(employeeContext, { claimId: claimResult.value.id });
    assert.equal(employeeView.ok, true);
    if (!employeeView.ok) assert.fail('the employee must be able to review their own returned claim');
    assert.equal(employeeView.value.reviewStatus, 'returned');
    assert.deepEqual(employeeView.value.decisionHistory.map((entry) => ({
      eventType: entry.eventType,
      purpose: entry.purpose,
      reviewStatus: entry.reviewStatus,
      reason: entry.reason,
    })), [
      {
        eventType: 'submitted',
        purpose: 'Parking for a customer site visit',
        reviewStatus: 'pending_review',
        reason: undefined,
      },
      {
        eventType: 'returned',
        purpose: 'Parking for a customer site visit',
        reviewStatus: 'returned',
        reason: returnReason,
      },
    ]);

    const otherOrganizationView = await wyatt.modules.finance.getOwnExpenseClaim({
      ...employeeContext,
      organizationId: organizationB,
    }, { claimId: claimResult.value.id });
    assert.deepEqual(otherOrganizationView, { ok: false, error: { code: 'not_found' } });

    const originalClaim = await withOrganization(app, { organizationId: organizationA }, async (_transaction, client) =>
      client.query<{ review_status: string; purpose: string; receipt_reference: string }>(
        `SELECT review_status, purpose, receipt_reference FROM finance.expense_claims WHERE id=$1`,
        [claimResult.value.id],
      ),
    );
    assert.deepEqual(originalClaim.rows, [{
      review_status: 'pending_review',
      purpose: 'Parking for a customer site visit',
      receipt_reference: 'receipts/expense-001',
    }], 'returning a claim must append a decision rather than mutate its original submission');

    const historyTable = await app.pool.query<{
      relrowsecurity: boolean;
      relforcerowsecurity: boolean;
      can_update: boolean;
      can_delete: boolean;
    }>(
      `SELECT c.relrowsecurity, c.relforcerowsecurity,
         has_table_privilege(current_user, 'finance.expense_claim_history', 'UPDATE') AS can_update,
         has_table_privilege(current_user, 'finance.expense_claim_history', 'DELETE') AS can_delete
       FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
       WHERE n.nspname='finance' AND c.relname='expense_claim_history' AND c.relkind='r'`,
    );
    assert.deepEqual(historyTable.rows, [{
      relrowsecurity: true,
      relforcerowsecurity: true,
      can_update: false,
      can_delete: false,
    }]);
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
