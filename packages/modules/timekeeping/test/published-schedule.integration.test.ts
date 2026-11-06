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
if (!ownerUrl || !appUrl) throw new Error('DATABASE_OWNER_URL and DATABASE_APP_URL are required for timekeeping schedule integration tests');

test('Postgres schedule review shows only the employee’s published shifts overlapping the requested range', async () => {
  await migrateModule(ownerUrl, 'organization', organizationMigrations);
  await migrateModule(ownerUrl, 'timekeeping', timekeepingMigrations);
  const owner = createDatabase(ownerUrl);
  const app = createDatabase(appUrl);
  const organizationA = randomUUID() as ExecutionContext['organizationId'];
  const organizationB = randomUUID() as ExecutionContext['organizationId'];
  const employeeId = 'employee-a' as ExecutionContext['principal']['id'];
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
           VALUES ($1, 'Schedule RLS test', 'United States', $2)`,
          [organizationId, `creator-${organizationId}`],
        );
      });
      createdOrganizations.push(organizationId);
    }

    await withOrganization(owner, { organizationId: organizationA }, async (_transaction, client) => {
      await client.query(
        `INSERT INTO timekeeping.published_shifts (
          organization_id, id, employee_principal_id, label, starts_at_local_time,
          ends_at_local_time, effective_from, effective_through, status
        ) VALUES
          ($1, $2, $3, 'Opening shift', '09:00', '17:00', '2026-01-12', '2026-01-16', 'published'),
          ($1, $4, $3, 'Closing shift', '17:00', '23:00', '2026-01-15', '2026-01-15', 'published'),
          ($1, $5, 'employee-b', 'Other employee shift', '10:00', '18:00', '2026-01-14', '2026-01-15', 'published'),
          ($1, $6, $3, 'Outside range', '08:00', '16:00', '2026-01-16', '2026-01-20', 'published')`,
        [organizationA, randomUUID(), employeeId, randomUUID(), randomUUID(), randomUUID()],
      );
    });

    const wyatt = createWyattApplication({ database: app, organizationBaseDomain: 'example.test' });
    const review = (organizationId: ExecutionContext['organizationId']) => wyatt.modules.timekeeping.getOwnSchedule({
      organizationId,
      principal: {
        id: employeeId,
        kind: 'user',
        permissions: ['timekeeping.schedule.read.own'],
      },
      now: new Date('2026-01-15T00:00:00.000Z'),
    }, { startDate: '2026-01-14', endDate: '2026-01-15' });

    const visibleA = await review(organizationA);
    assert.equal(visibleA.ok, true);
    if (visibleA.ok) {
      assert.deepEqual(visibleA.value.shifts.map(({ label, startsAtLocalTime, endsAtLocalTime, effectiveFrom, effectiveThrough }) => ({
        label,
        startsAtLocalTime,
        endsAtLocalTime,
        effectiveFrom,
        effectiveThrough,
      })), [{
        label: 'Opening shift',
        startsAtLocalTime: '09:00',
        endsAtLocalTime: '17:00',
        effectiveFrom: '2026-01-12',
        effectiveThrough: '2026-01-16',
      }, {
        label: 'Closing shift',
        startsAtLocalTime: '17:00',
        endsAtLocalTime: '23:00',
        effectiveFrom: '2026-01-15',
        effectiveThrough: '2026-01-15',
      }]);
    }

    const visibleB = await review(organizationB);
    assert.deepEqual(visibleB, { ok: true, value: { shifts: [] } });
  } finally {
    for (const organizationId of createdOrganizations) {
      await owner.pool.query('DELETE FROM organization.workspaces WHERE organization_id=$1', [organizationId]);
    }
    await Promise.all([owner.close(), app.close()]);
  }
});
