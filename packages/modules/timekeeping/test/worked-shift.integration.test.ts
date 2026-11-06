import { strict as assert } from 'node:assert';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { createDatabase, withOrganization } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import { migrateModule } from '@wyatt/db/migrate';
import { organizationMigrations } from '@wyatt/organization/migrations';
import { createWyattApplication } from '@wyatt/service';
import { timekeepingMigrations } from '../src/migrations.js';

const ownerUrl = process.env.DATABASE_OWNER_URL;
const appUrl = process.env.DATABASE_APP_URL;
if (!ownerUrl || !appUrl) throw new Error('DATABASE_OWNER_URL and DATABASE_APP_URL are required for timekeeping RLS integration tests');

test('Postgres worked shifts isolate organizations under forced RLS and a non-bypass app role', async () => {
  await migrateModule(ownerUrl, 'organization', organizationMigrations);
  await migrateModule(ownerUrl, 'timekeeping', timekeepingMigrations);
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
           VALUES ($1, 'Timekeeping RLS test', 'United States', $2)`,
          [organizationId, `creator-${organizationId}`],
        );
      });
      createdOrganizations.push(organizationId);
    }

    const wyatt = createWyattApplication({ database: app, organizationBaseDomain: 'example.test' });
    const result = await wyatt.modules.timekeeping.recordWorkedShift({
      organizationId: organizationA,
      principal: {
        id: 'employee-a' as ExecutionContext['principal']['id'],
        kind: 'user',
        permissions: ['timekeeping.shift.record'],
      },
      now: new Date('2026-01-15T00:00:00.000Z'),
    }, {
      startedAt: '2026-01-14T09:00:00.000Z',
      endedAt: '2026-01-14T17:30:00.000Z',
      unpaidBreakMinutes: 30,
    });
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.value.startedAt, '2026-01-14T09:00:00.000Z');
      assert.equal(result.value.endedAt, '2026-01-14T17:30:00.000Z');
      assert.equal(result.value.unpaidBreakMinutes, 30);
      assert.equal(result.value.status, 'submitted');
    }

    const withoutOrganization = await app.pool.query('SELECT id FROM timekeeping.worked_shifts');
    assert.equal(withoutOrganization.rowCount, 0);
    const visibleA = await withOrganization(app, { organizationId: organizationA }, async (_transaction, client) =>
      client.query<{ started_at: string; ended_at: string; unpaid_break_minutes: number; status: string }>(
        `SELECT started_at, ended_at, unpaid_break_minutes, status FROM timekeeping.worked_shifts`,
      ),
    );
    assert.deepEqual(visibleA.rows, [{
      started_at: '2026-01-14T09:00:00.000Z',
      ended_at: '2026-01-14T17:30:00.000Z',
      unpaid_break_minutes: 30,
      status: 'submitted',
    }]);
    const visibleB = await withOrganization(app, { organizationId: organizationB }, async (_transaction, client) =>
      client.query('SELECT id FROM timekeeping.worked_shifts'),
    );
    assert.equal(visibleB.rowCount, 0);
  } finally {
    for (const organizationId of createdOrganizations) {
      await owner.pool.query('DELETE FROM organization.workspaces WHERE organization_id=$1', [organizationId]);
    }
    await Promise.all([owner.close(), app.close()]);
  }
});
