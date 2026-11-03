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
if (!ownerUrl || !appUrl) throw new Error('DATABASE_OWNER_URL and DATABASE_APP_URL are required for time-record exception integration tests');

test('an authorized administrator records a missing clock-out note without changing the published schedule or exposing the note to another organization', async () => {
  await migrateModule(ownerUrl, 'organization', organizationMigrations);
  await migrateModule(ownerUrl, 'timekeeping', timekeepingMigrations);
  const owner = createDatabase(ownerUrl);
  const app = createDatabase(appUrl);
  const organizationA = randomUUID() as ExecutionContext['organizationId'];
  const organizationB = randomUUID() as ExecutionContext['organizationId'];
  const shiftId = randomUUID();
  const employeeId = 'employee-a' as ExecutionContext['principal']['id'];
  const createdOrganizations: string[] = [];

  try {
    for (const organizationId of [organizationA, organizationB]) {
      await withOrganization(owner, { organizationId }, async (_transaction, client) => {
        await client.query(
          `INSERT INTO organization.workspaces (organization_id, name, primary_operating_jurisdiction, created_by_principal_id)
           VALUES ($1, 'Timekeeping exception test', 'United States', $2)`,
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
        ) VALUES ($1::uuid, $2::uuid, $3, 'Opening shift', '09:00', '17:00', '2026-01-12', '2026-01-16', 'published')`,
        [organizationA, shiftId, employeeId],
      );
    });

    const wyatt = createWyattApplication({ database: app, organizationBaseDomain: 'example.test' });
    const administrator: ExecutionContext = {
      organizationId: organizationA,
      principal: {
        id: 'administrator-a' as ExecutionContext['principal']['id'],
        kind: 'user',
        permissions: ['timekeeping.exception.document'],
      },
      now: new Date('2026-01-15T00:00:00.000Z'),
    };
    const description = 'No clock-out was recorded for the scheduled shift.';
    const recorded = await wyatt.modules.timekeeping.documentTimeRecordException(administrator, {
      scheduleShiftId: shiftId,
      issue: 'missing_clock_out',
      description,
      nextAction: 'correction',
    });

    assert.equal(recorded.ok, true);
    if (!recorded.ok) return;
    assert.deepEqual(recorded.value, {
      id: recorded.value.id,
      scheduleShiftId: shiftId,
      employeePrincipalId: employeeId,
      issue: 'missing_clock_out',
      description,
      nextAction: 'correction',
      recordedByPrincipalId: administrator.principal.id,
      recordedAt: administrator.now,
    });

    const unauthorized = await wyatt.modules.timekeeping.documentTimeRecordException({
      ...administrator,
      principal: { ...administrator.principal, permissions: [] },
    }, {
      scheduleShiftId: shiftId,
      issue: 'missing_clock_out',
      description,
      nextAction: 'correction',
    });
    assert.deepEqual(unauthorized, { ok: false, error: { code: 'forbidden' } });

    const otherOrganization = await wyatt.modules.timekeeping.documentTimeRecordException({
      ...administrator,
      organizationId: organizationB,
    }, {
      scheduleShiftId: shiftId,
      issue: 'missing_clock_out',
      description,
      nextAction: 'correction',
    });
    assert.deepEqual(otherOrganization, { ok: false, error: { code: 'not_found' } });

    const rowsInA = await withOrganization(app, { organizationId: organizationA }, async (_transaction, client) =>
      client.query<{
        id: string;
        employee_principal_id: string;
        description: string;
        next_action: string;
      }>(
        `SELECT id, employee_principal_id, description, next_action
         FROM timekeeping.time_record_exception_notes
         WHERE organization_id=$1::uuid AND schedule_shift_id=$2::uuid`,
        [organizationA, shiftId],
      ),
    );
    assert.equal(rowsInA.rowCount, 1);
    assert.equal(rowsInA.rows[0]?.employee_principal_id, employeeId);
    assert.equal(rowsInA.rows[0]?.description, description);
    assert.equal(rowsInA.rows[0]?.next_action, 'correction');

    const rowsInB = await withOrganization(app, { organizationId: organizationB }, async (_transaction, client) =>
      client.query('SELECT id FROM timekeeping.time_record_exception_notes WHERE organization_id=$1::uuid', [organizationB]),
    );
    assert.equal(rowsInB.rowCount, 0);
    const withoutOrganization = await app.pool.query('SELECT id FROM timekeeping.time_record_exception_notes');
    assert.equal(withoutOrganization.rowCount, 0);

    const unchangedShift = await withOrganization(app, { organizationId: organizationA }, async (_transaction, client) =>
      client.query<{
        employee_principal_id: string;
        label: string;
        starts_at_local_time: string;
        ends_at_local_time: string;
        status: string;
      }>(
        `SELECT employee_principal_id, label, starts_at_local_time, ends_at_local_time, status
         FROM timekeeping.published_shifts WHERE organization_id=$1::uuid AND id=$2::uuid`,
        [organizationA, shiftId],
      ),
    );
    assert.deepEqual(unchangedShift.rows, [{
      employee_principal_id: employeeId,
      label: 'Opening shift',
      starts_at_local_time: '09:00',
      ends_at_local_time: '17:00',
      status: 'published',
    }]);
  } finally {
    for (const organizationId of createdOrganizations) {
      await owner.pool.query('DELETE FROM organization.workspaces WHERE organization_id=$1', [organizationId]);
    }
    await Promise.all([owner.close(), app.close()]);
  }
});
