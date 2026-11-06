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
if (!ownerUrl || !appUrl) throw new Error('DATABASE_OWNER_URL and DATABASE_APP_URL are required for missing-receipt claim integration tests');

const missingReceiptExplanation = 'The supplier did not provide a receipt for the parking purchase.';

test('an expense without a receipt explanation stays pending review inside its organization', async () => {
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
           VALUES ($1, 'Missing receipt test', 'United States', $2)`,
          [organizationId, `creator-${organizationId}`],
        );
      });
      createdOrganizations.push(organizationId);
    }

    const catalog = await owner.pool.query<{ relrowsecurity: boolean; relforcerowsecurity: boolean; owner: string }>(
      `SELECT c.relrowsecurity, c.relforcerowsecurity, r.rolname AS owner
       FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace JOIN pg_roles r ON r.oid=c.relowner
       WHERE n.nspname='finance' AND c.relname='expense_claims' AND c.relkind='r'`,
    );
    assert.equal(catalog.rowCount, 1);
    assert.equal(catalog.rows[0]?.relrowsecurity, true);
    assert.equal(catalog.rows[0]?.relforcerowsecurity, true);
    assert.notEqual(catalog.rows[0]?.owner, 'wyatt_app');

    const wyatt = createWyattApplication({ database: app, organizationBaseDomain: 'example.test' });
    const employeeContext: ExecutionContext = {
      organizationId: organizationA,
      principal: {
        id: 'employee-a' as ExecutionContext['principal']['id'],
        kind: 'user',
        permissions: ['finance.expense.submit'],
      },
      now: new Date('2026-01-20T00:00:00.000Z'),
    };
    const result = await wyatt.modules.finance.submitExpenseClaim(employeeContext, {
      amount: 42.75,
      transactionDate: '2026-01-14',
      currency: 'USD',
      purpose: 'Parking for a customer site visit',
      missingReceiptExplanation,
    });
    if (!result.ok) assert.fail(`The employee's expense explanation must be preserved: ${result.error.code}`);
    assert.deepEqual({
      organizationId: result.value.organizationId,
      employeePrincipalId: result.value.employeePrincipalId,
      receiptReference: result.value.receiptReference,
      missingReceiptExplanation: result.value.missingReceiptExplanation,
      reviewStatus: result.value.reviewStatus,
    }, {
      organizationId: organizationA,
      employeePrincipalId: employeeContext.principal.id,
      receiptReference: undefined,
      missingReceiptExplanation,
      reviewStatus: 'pending_review',
    });

    const withoutOrganization = await app.pool.query('SELECT id FROM finance.expense_claims');
    assert.equal(withoutOrganization.rowCount, 0, 'expense claims must be hidden without an organization context');
    const visibleA = await withOrganization(app, { organizationId: organizationA }, async (_transaction, client) =>
      client.query<{
        employee_principal_id: string;
        receipt_reference: string | null;
        missing_receipt_explanation: string | null;
        review_status: string;
      }>(`SELECT employee_principal_id, receipt_reference, missing_receipt_explanation, review_status
        FROM finance.expense_claims`),
    );
    assert.deepEqual(visibleA.rows, [{
      employee_principal_id: employeeContext.principal.id,
      receipt_reference: null,
      missing_receipt_explanation: missingReceiptExplanation,
      review_status: 'pending_review',
    }]);
    const visibleB = await withOrganization(app, { organizationId: organizationB }, async (_transaction, client) =>
      client.query('SELECT id FROM finance.expense_claims'),
    );
    assert.equal(visibleB.rowCount, 0, 'another organization must not see the claim or its explanation');
  } finally {
    for (const organizationId of createdOrganizations) {
      await owner.pool.query('DELETE FROM organization.workspaces WHERE organization_id=$1', [organizationId]);
    }
    await Promise.all([owner.close(), app.close()]);
  }
});
