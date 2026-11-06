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
if (!ownerUrl || !appUrl) throw new Error('DATABASE_OWNER_URL and DATABASE_APP_URL are required for schedule-publication integration tests');

test('a schedule administrator publishes reviewed shifts that assigned employees can review', async () => {
  await migrateModule(ownerUrl, 'organization', organizationMigrations);
  await migrateModule(ownerUrl, 'timekeeping', timekeepingMigrations);
  const owner = createDatabase(ownerUrl);
  const app = createDatabase(appUrl);
  const organizationA = randomUUID() as ExecutionContext['organizationId'];
  const organizationB = randomUUID() as ExecutionContext['organizationId'];
  const administratorId = 'administrator-a' as ExecutionContext['principal']['id'];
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
           VALUES ($1, 'Schedule publication test', 'United States', $2)`,
          [organizationId, `creator-${organizationId}`],
        );
      });
      createdOrganizations.push(organizationId);
    }

    const wyatt = createWyattApplication({ database: app, organizationBaseDomain: 'example.test' });
    const publish = await wyatt.modules.timekeeping.publishSchedule({
      organizationId: organizationA,
      principal: {
        id: administratorId,
        kind: 'user',
        permissions: ['timekeeping.schedule.publish'],
      },
      now: new Date('2026-01-10T12:00:00.000Z'),
    }, {
      shifts: [{
        employeePrincipalId: employeeId,
        label: 'Opening shift',
        startsAtLocalTime: '09:00',
        endsAtLocalTime: '17:00',
        effectiveFrom: '2026-01-12',
        effectiveThrough: '2026-01-16',
      }, {
        employeePrincipalId: employeeId,
        label: 'Closing shift',
        startsAtLocalTime: '17:00',
        endsAtLocalTime: '23:00',
        effectiveFrom: '2026-01-15',
        effectiveThrough: '2026-01-15',
      }],
    });
    assert.equal(publish.ok, true);
    if (publish.ok) {
      assert.equal(publish.value.publishedShiftCount, 2);
      assert.equal(publish.value.publishedByPrincipalId, administratorId);
      assert.equal(publish.value.publishedAt.toISOString(), '2026-01-10T12:00:00.000Z');
    }

    const withoutOrganization = await app.pool.query('SELECT id FROM timekeeping.published_shifts');
    assert.equal(withoutOrganization.rowCount, 0);
    const employeeContext = (organizationId: ExecutionContext['organizationId']): ExecutionContext => ({
      organizationId,
      principal: {
        id: employeeId,
        kind: 'user',
        permissions: ['timekeeping.schedule.read.own'],
      },
      now: new Date('2026-01-15T00:00:00.000Z'),
    });
    const visibleA = await wyatt.modules.timekeeping.getOwnSchedule(employeeContext(organizationA), {
      startDate: '2026-01-14',
      endDate: '2026-01-15',
    });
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

    const visibleB = await wyatt.modules.timekeeping.getOwnSchedule(employeeContext(organizationB), {
      startDate: '2026-01-14',
      endDate: '2026-01-15',
    });
    assert.deepEqual(visibleB, { ok: true, value: { shifts: [] } });

    const unauthorizedPublish = await wyatt.modules.timekeeping.publishSchedule({
      organizationId: organizationA,
      principal: { id: 'unauthorized' as ExecutionContext['principal']['id'], kind: 'user', permissions: [] },
      now: new Date('2026-01-10T13:00:00.000Z'),
    }, { shifts: [{
      employeePrincipalId: employeeId,
      label: 'Unauthorized shift',
      startsAtLocalTime: '09:00',
      endsAtLocalTime: '17:00',
      effectiveFrom: '2026-01-12',
      effectiveThrough: '2026-01-16',
    }] });
    assert.deepEqual(unauthorizedPublish, { ok: false, error: { code: 'forbidden' } });

    const stillTwoShifts = await wyatt.modules.timekeeping.getOwnSchedule(employeeContext(organizationA), {
      startDate: '2026-01-14',
      endDate: '2026-01-15',
    });
    assert.equal(stillTwoShifts.ok && stillTwoShifts.value.shifts.length, 2);
  } finally {
    for (const organizationId of createdOrganizations) {
      await owner.pool.query('DELETE FROM organization.workspaces WHERE organization_id=$1', [organizationId]);
    }
    await Promise.all([owner.close(), app.close()]);
  }
});
