import { strict as assert } from 'node:assert';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { createDatabase, withOrganization } from '@wyatt/db';
import { migrateModule } from '@wyatt/db/migrate';
import type { ExecutionContext } from '@wyatt/kernel';
import { organizationMigrations } from '@wyatt/organization/migrations';
import { createWyattApplication } from '@wyatt/service';
import type { ExpenseClaim, SubmitExpenseClaimInput } from '../src/contracts.js';
import { financeMigrations } from '../src/migrations.js';

const ownerUrl = process.env.DATABASE_OWNER_URL;
const appUrl = process.env.DATABASE_APP_URL;
if (!ownerUrl || !appUrl) throw new Error('DATABASE_OWNER_URL and DATABASE_APP_URL are required for possible-duplicate claim integration tests');

function possibleDuplicate(claim: ExpenseClaim): boolean | undefined {
  return 'possibleDuplicate' in claim ? claim.possibleDuplicate : undefined;
}

test('an exact same-employee expense match is flagged for review without crossing employee or organization boundaries', async () => {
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
           VALUES ($1, 'Duplicate claim test', 'United States', $2)`,
          [organizationId, `creator-${organizationId}`],
        );
      });
      createdOrganizations.push(organizationId);
    }

    const wyatt = createWyattApplication({ database: app, organizationBaseDomain: 'example.test' });
    const employeeContext = (organizationId: ExecutionContext['organizationId'], employeeId: string): ExecutionContext => ({
      organizationId,
      principal: {
        id: employeeId as ExecutionContext['principal']['id'],
        kind: 'user',
        permissions: ['finance.expense.submit', 'finance.expense.read.own'],
      },
      now: new Date('2026-01-20T00:00:00.000Z'),
    });
    const original: SubmitExpenseClaimInput = {
      amount: 42.75,
      transactionDate: '2026-01-14',
      currency: 'USD',
      purpose: 'Parking for a customer site visit',
      receiptReference: 'receipts/expense-001',
    };
    const first = await wyatt.modules.finance.submitExpenseClaim(employeeContext(organizationA, 'employee-a'), original);
    assert.equal(first.ok, true);
    if (!first.ok) assert.fail('the employee’s first expense claim must be accepted');
    assert.equal(possibleDuplicate(first.value), false, 'a first claim is not a possible duplicate');
    assert.equal(first.value.reviewStatus, 'pending_review');

    const repeated = await wyatt.modules.finance.submitExpenseClaim(employeeContext(organizationA, 'employee-a'), {
      ...original,
      purpose: 'Taxi fare after the customer visit',
      receiptReference: 'receipts/expense-002',
    });
    assert.equal(repeated.ok, true, 'an exact transaction match must not be rejected');
    if (!repeated.ok) assert.fail('the possible duplicate must remain available for review');
    assert.equal(possibleDuplicate(repeated.value), true, 'matching employee, date, currency, and amount are flagged even when purpose differs');
    assert.equal(repeated.value.reviewStatus, 'pending_review');

    const differentAmount = await wyatt.modules.finance.submitExpenseClaim(employeeContext(organizationA, 'employee-a'), {
      ...original,
      amount: 43,
    });
    assert.equal(differentAmount.ok, true);
    if (!differentAmount.ok) assert.fail('a distinct transaction must be accepted');
    assert.equal(possibleDuplicate(differentAmount.value), false, 'a different amount is not an exact transaction match');

    const differentEmployee = await wyatt.modules.finance.submitExpenseClaim(employeeContext(organizationA, 'employee-b'), original);
    assert.equal(differentEmployee.ok, true);
    if (!differentEmployee.ok) assert.fail('another employee’s claim must be accepted');
    assert.equal(possibleDuplicate(differentEmployee.value), false, 'another employee’s claim is not a duplicate');

    const differentOrganization = await wyatt.modules.finance.submitExpenseClaim(employeeContext(organizationB, 'employee-a'), original);
    assert.equal(differentOrganization.ok, true);
    if (!differentOrganization.ok) assert.fail('the other organization’s claim must be accepted');
    assert.equal(possibleDuplicate(differentOrganization.value), false, 'another organization’s claim is not a duplicate');

    const concurrentExpense: SubmitExpenseClaimInput = {
      amount: 80,
      transactionDate: '2026-02-02',
      currency: 'CAD',
      purpose: 'Hotel for a client visit',
      receiptReference: 'receipts/expense-003',
    };
    const concurrentClaims = await Promise.all([
      wyatt.modules.finance.submitExpenseClaim(employeeContext(organizationA, 'employee-a'), concurrentExpense),
      wyatt.modules.finance.submitExpenseClaim(employeeContext(organizationA, 'employee-a'), {
        ...concurrentExpense,
        purpose: 'Hotel accommodation',
        receiptReference: 'receipts/expense-004',
      }),
    ]);
    const concurrentSuccesses = concurrentClaims.filter((claim): claim is Extract<typeof claim, { ok: true }> => claim.ok);
    assert.equal(concurrentSuccesses.length, 2, 'both matching claims remain submitted for human review');
    assert.deepEqual(concurrentSuccesses.map((claim) => possibleDuplicate(claim.value)).sort(), [false, true]);
    assert.ok(concurrentSuccesses.every((claim) => claim.value.reviewStatus === 'pending_review'));

    const relation = await app.pool.query<{ relrowsecurity: boolean; relforcerowsecurity: boolean }>(
      `SELECT c.relrowsecurity, c.relforcerowsecurity
       FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
       WHERE n.nspname='finance' AND c.relname='expense_claims' AND c.relkind='r'`,
    );
    assert.deepEqual(relation.rows, [{ relrowsecurity: true, relforcerowsecurity: true }]);
    const withoutOrganization = await app.pool.query('SELECT id FROM finance.expense_claims');
    assert.equal(withoutOrganization.rowCount, 0, 'possible-duplicate claims must be hidden without organization context');
    const visibleA = await withOrganization(app, { organizationId: organizationA }, async (_transaction, client) =>
      client.query<{ possible_duplicate: boolean }>('SELECT possible_duplicate FROM finance.expense_claims'),
    );
    assert.equal(visibleA.rows.filter((claim) => claim.possible_duplicate).length, 2);
    const visibleB = await withOrganization(app, { organizationId: organizationB }, async (_transaction, client) =>
      client.query('SELECT id FROM finance.expense_claims'),
    );
    assert.equal(visibleB.rowCount, 1, 'organization B sees only its own non-duplicate claim');
  } finally {
    for (const organizationId of createdOrganizations) {
      await owner.pool.query('DELETE FROM organization.workspaces WHERE organization_id=$1', [organizationId]);
    }
    await Promise.all([owner.close(), app.close()]);
  }
});
