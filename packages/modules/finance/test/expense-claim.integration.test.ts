import { strict as assert } from 'node:assert';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { createDatabase, withOrganization } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import { migrateModule } from '@wyatt/db/migrate';
import { organizationMigrations } from '@wyatt/organization/migrations';
import { createWyattApplication } from '@wyatt/service';
import { financeMigrations } from '../src/migrations.js';

const ownerUrl = process.env.DATABASE_OWNER_URL;
const appUrl = process.env.DATABASE_APP_URL;
if (!ownerUrl || !appUrl) throw new Error('DATABASE_OWNER_URL and DATABASE_APP_URL are required for finance RLS integration tests');

test('an employee can review only their own expense claim in their organization', async () => {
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
           VALUES ($1, 'Finance RLS test', 'United States', $2)`,
          [organizationId, `creator-${organizationId}`],
        );
      });
      createdOrganizations.push(organizationId);
    }

    const wyatt = createWyattApplication({ database: app, organizationBaseDomain: 'example.test' });
    const result = await wyatt.modules.finance.submitExpenseClaim({
      organizationId: organizationA,
      principal: {
        id: 'employee-a' as ExecutionContext['principal']['id'],
        kind: 'user',
        permissions: ['finance.expense.submit'],
      },
      now: new Date('2026-01-20T00:00:00.000Z'),
    }, {
      amount: 42.75,
      transactionDate: '2026-01-14',
      currency: 'USD',
      purpose: 'Parking for a customer site visit',
      receiptReference: 'receipts/expense-001',
    });
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.value.reviewStatus, 'pending_review');
      assert.equal(result.value.receiptReference, 'receipts/expense-001');
    }

    if (!result.ok) throw new Error('The submitted expense claim must be available for review');
    const employeeContext: ExecutionContext = {
      organizationId: organizationA,
      principal: {
        id: 'employee-a' as ExecutionContext['principal']['id'],
        kind: 'user',
        permissions: ['finance.expense.read.own'],
      },
      now: new Date('2026-01-20T00:00:00.000Z'),
    };
    const ownClaim = await wyatt.modules.finance.getOwnExpenseClaim(employeeContext, { claimId: result.value.id });
    assert.deepEqual(ownClaim, {
      ok: true,
      value: {
        id: result.value.id,
        amount: 42.75,
        currency: 'USD',
        transactionDate: '2026-01-14',
        conversionBasis: null,
        purpose: 'Parking for a customer site visit',
        receiptReference: 'receipts/expense-001',
        possibleDuplicate: false,
        reviewStatus: 'pending_review',
        decisionHistory: [{
          eventType: 'submitted',
          amount: 42.75,
          transactionDate: '2026-01-14',
          currency: 'USD',
          purpose: 'Parking for a customer site visit',
          receiptReference: 'receipts/expense-001',
          possibleDuplicate: false,
          reviewStatus: 'pending_review',
          recordedAt: new Date('2026-01-20T00:00:00.000Z'),
        }],
      },
    });

    const anotherEmployeeClaim = await wyatt.modules.finance.getOwnExpenseClaim({
      ...employeeContext,
      principal: { ...employeeContext.principal, id: 'employee-b' as ExecutionContext['principal']['id'] },
    }, { claimId: result.value.id });
    assert.deepEqual(anotherEmployeeClaim, { ok: false, error: { code: 'not_found' } });

    const otherOrganizationClaim = await wyatt.modules.finance.getOwnExpenseClaim({
      ...employeeContext,
      organizationId: organizationB,
    }, { claimId: result.value.id });
    assert.deepEqual(otherOrganizationClaim, { ok: false, error: { code: 'not_found' } });

    const employeeWithoutReviewPermission = await wyatt.modules.finance.getOwnExpenseClaim({
      ...employeeContext,
      principal: { ...employeeContext.principal, permissions: [] },
    }, { claimId: result.value.id });
    assert.deepEqual(employeeWithoutReviewPermission, { ok: false, error: { code: 'forbidden' } });

    const withoutOrganization = await app.pool.query('SELECT id FROM finance.expense_claims');
    assert.equal(withoutOrganization.rowCount, 0);
    const visibleA = await withOrganization(app, { organizationId: organizationA }, async (_transaction, client) =>
      client.query<{ amount: string; transaction_date: string; currency: string; purpose: string; receipt_reference: string; review_status: string }>(
        `SELECT amount::text AS amount, to_char(transaction_date, 'YYYY-MM-DD') AS transaction_date,
          currency, purpose, receipt_reference, review_status FROM finance.expense_claims`,
      ),
    );
    assert.deepEqual(visibleA.rows, [{
      amount: '42.75',
      transaction_date: '2026-01-14',
      currency: 'USD',
      purpose: 'Parking for a customer site visit',
      receipt_reference: 'receipts/expense-001',
      review_status: 'pending_review',
    }]);
    const visibleB = await withOrganization(app, { organizationId: organizationB }, async (_transaction, client) =>
      client.query('SELECT id FROM finance.expense_claims'),
    );
    assert.equal(visibleB.rowCount, 0);
  } finally {
    for (const organizationId of createdOrganizations) {
      await owner.pool.query('DELETE FROM organization.workspaces WHERE organization_id=$1', [organizationId]);
    }
    await Promise.all([owner.close(), app.close()]);
  }
});
