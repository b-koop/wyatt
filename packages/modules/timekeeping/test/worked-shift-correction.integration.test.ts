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
if (!ownerUrl || !appUrl) throw new Error('DATABASE_OWNER_URL and DATABASE_APP_URL are required for timekeeping correction integration tests');

test('employees and authorized approvers review and approve a pending correction without changing the submitted record or crossing organization boundaries', async () => {
  await migrateModule(ownerUrl, 'organization', organizationMigrations);
  await migrateModule(ownerUrl, 'timekeeping', timekeepingMigrations);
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
           VALUES ($1, 'Timekeeping correction test', 'United States', $2)`,
          [organizationId, `creator-${organizationId}`],
        );
      });
      createdOrganizations.push(organizationId);
    }

    const wyatt = createWyattApplication({ database: app, organizationBaseDomain: 'example.test' });
    const now = new Date('2026-01-15T00:00:00.000Z');
    const employeeContext: ExecutionContext = {
      organizationId: organizationA,
      principal: {
        id: 'employee-a' as ExecutionContext['principal']['id'],
        kind: 'user',
        permissions: [
          'timekeeping.shift.record',
          'timekeeping.shift.correction.request.own',
          'timekeeping.shift.correction.read.own',
          'timekeeping.shift.correction.approve',
        ],
      },
      now,
    };
    const submitted = await wyatt.modules.timekeeping.recordWorkedShift(employeeContext, {
      startedAt: '2026-01-14T09:00:00.000Z',
      endedAt: '2026-01-14T17:30:00.000Z',
      unpaidBreakMinutes: 30,
    });
    assert.equal(submitted.ok, true);
    if (!submitted.ok) return;

    const request = await wyatt.modules.timekeeping.requestWorkedShiftCorrection(employeeContext, {
      workedShiftId: submitted.value.id,
      startedAt: '2026-01-14T08:45:00.000Z',
      endedAt: '2026-01-14T17:45:00.000Z',
      unpaidBreakMinutes: 45,
      reason: 'The submitted start and end times do not match the employee time record.',
    });
    assert.equal(request.ok, true);
    if (!request.ok) return;

    assert.equal(request.value.status, 'pending');
    assert.deepEqual(request.value.submittedShift, {
      startedAt: '2026-01-14T09:00:00.000Z',
      endedAt: '2026-01-14T17:30:00.000Z',
      unpaidBreakMinutes: 30,
      status: 'submitted',
      recordedAt: now,
    });
    assert.deepEqual(request.value.proposedShift, {
      startedAt: '2026-01-14T08:45:00.000Z',
      endedAt: '2026-01-14T17:45:00.000Z',
      unpaidBreakMinutes: 45,
    });
    assert.equal(request.value.reason, 'The submitted start and end times do not match the employee time record.');
    assert.equal(request.value.decisionHistory.length, 1);
    assert.equal(request.value.decisionHistory[0]?.eventType, 'requested');

    const duplicateRequest = await wyatt.modules.timekeeping.requestWorkedShiftCorrection(employeeContext, {
      workedShiftId: submitted.value.id,
      startedAt: '2026-01-14T08:45:00.000Z',
      endedAt: '2026-01-14T17:45:00.000Z',
      unpaidBreakMinutes: 45,
      reason: 'The submitted start and end times do not match the employee time record.',
    });
    assert.deepEqual(duplicateRequest, { ok: false, error: { code: 'conflict' } });


    const reviewerContext: ExecutionContext = {
      ...employeeContext,
      principal: {
        id: 'approver-a' as ExecutionContext['principal']['id'],
        kind: 'user',
        permissions: ['timekeeping.shift.correction.review', 'timekeeping.shift.correction.approve'],
      },
    };
    const reviewedByApprover = await wyatt.modules.timekeeping.getPendingWorkedShiftCorrection(
      reviewerContext,
      { correctionRequestId: request.value.id },
    );
    assert.deepEqual(reviewedByApprover, request);
    if (reviewedByApprover.ok) {
      assert.equal(reviewedByApprover.value.reason, request.value.reason);
      assert.deepEqual(reviewedByApprover.value.decisionHistory, request.value.decisionHistory);
    }

    const unauthorizedReviewer = await wyatt.modules.timekeeping.getPendingWorkedShiftCorrection({
      ...reviewerContext,
      principal: { ...reviewerContext.principal, permissions: [] },
    }, { correctionRequestId: request.value.id });
    assert.deepEqual(unauthorizedReviewer, { ok: false, error: { code: 'forbidden' } });

    const reviewerInOtherOrganization = await wyatt.modules.timekeeping.getPendingWorkedShiftCorrection({
      ...reviewerContext,
      organizationId: organizationB,
    }, { correctionRequestId: request.value.id });
    assert.deepEqual(reviewerInOtherOrganization, { ok: false, error: { code: 'not_found' } });
    const visibleCorrection = await wyatt.modules.timekeeping.getOwnWorkedShiftCorrection(employeeContext, {
      correctionRequestId: request.value.id,
    });
    assert.deepEqual(visibleCorrection, request);

    const selfApproval = await wyatt.modules.timekeeping.approveWorkedShiftCorrection(employeeContext, {
      correctionRequestId: request.value.id,
    });
    assert.deepEqual(selfApproval, { ok: false, error: { code: 'forbidden' } });

    const crossOrganizationApproval = await wyatt.modules.timekeeping.approveWorkedShiftCorrection({
      ...reviewerContext,
      organizationId: organizationB,
    }, { correctionRequestId: request.value.id });
    assert.deepEqual(crossOrganizationApproval, { ok: false, error: { code: 'not_found' } });

    const approved = await wyatt.modules.timekeeping.approveWorkedShiftCorrection(
      reviewerContext,
      { correctionRequestId: request.value.id },
    );
    assert.equal(approved.ok, true);
    if (!approved.ok) return;
    assert.equal(approved.value.status, 'approved');
    assert.deepEqual(approved.value.submittedShift, request.value.submittedShift);
    assert.equal(approved.value.reason, request.value.reason);
    assert.deepEqual(approved.value.decisionHistory.map(({ eventType }) => eventType), ['requested', 'approved']);
    assert.equal(approved.value.decisionHistory[1]?.status, 'approved');

    const visibleApprovedCorrection = await wyatt.modules.timekeeping.getOwnWorkedShiftCorrection(employeeContext, {
      correctionRequestId: request.value.id,
    });
    assert.deepEqual(visibleApprovedCorrection, approved);

    const repeatedApproval = await wyatt.modules.timekeeping.approveWorkedShiftCorrection(
      reviewerContext,
      { correctionRequestId: request.value.id },
    );
    assert.deepEqual(repeatedApproval, { ok: false, error: { code: 'conflict' } });

    const otherEmployee = await wyatt.modules.timekeeping.getOwnWorkedShiftCorrection({
      ...employeeContext,
      principal: {
        ...employeeContext.principal,
        id: 'employee-b' as ExecutionContext['principal']['id'],
      },
    }, { correctionRequestId: request.value.id });
    assert.deepEqual(otherEmployee, { ok: false, error: { code: 'not_found' } });

    const otherOrganization = await wyatt.modules.timekeeping.getOwnWorkedShiftCorrection({
      ...employeeContext,
      organizationId: organizationB,
    }, { correctionRequestId: request.value.id });
    assert.deepEqual(otherOrganization, { ok: false, error: { code: 'not_found' } });

    const original = await withOrganization(app, { organizationId: organizationA }, async (_transaction, client) =>
      client.query<{ started_at: string; ended_at: string; unpaid_break_minutes: number; status: string }>(
        'SELECT started_at, ended_at, unpaid_break_minutes, status FROM timekeeping.worked_shifts WHERE id=$1',
        [submitted.value.id],
      ),
    );
    assert.deepEqual(original.rows, [{
      started_at: '2026-01-14T09:00:00.000Z',
      ended_at: '2026-01-14T17:30:00.000Z',
      unpaid_break_minutes: 30,
      status: 'submitted',
    }]);

    const role = await app.pool.query<{ rls: boolean; forced: boolean; can_update: boolean; can_delete: boolean }>(
      `SELECT c.relrowsecurity AS rls, c.relforcerowsecurity AS forced,
         has_table_privilege(current_user, 'timekeeping.worked_shift_correction_history', 'UPDATE') AS can_update,
         has_table_privilege(current_user, 'timekeeping.worked_shift_correction_history', 'DELETE') AS can_delete
       FROM pg_class c WHERE c.oid='timekeeping.worked_shift_correction_history'::regclass`,
    );
    assert.deepEqual(role.rows[0], { rls: true, forced: true, can_update: false, can_delete: false });
    const unscopedCorrections = await app.pool.query('SELECT event_id FROM timekeeping.worked_shift_correction_history');
    assert.equal(unscopedCorrections.rowCount, 0);

    const decidedCorrection = await wyatt.modules.timekeeping.getPendingWorkedShiftCorrection(
      reviewerContext,
      { correctionRequestId: request.value.id },
    );
    assert.deepEqual(decidedCorrection, { ok: false, error: { code: 'not_found' } });
  } finally {
    for (const organizationId of createdOrganizations) {
      await owner.pool.query('DELETE FROM organization.workspaces WHERE organization_id=$1', [organizationId]);
    }
    await Promise.all([owner.close(), app.close()]);
  }
});

test('an authorized approver declines a pending correction with a reason while the employee sees decision history and the submitted shift stays unchanged', async () => {
  await migrateModule(ownerUrl, 'organization', organizationMigrations);
  await migrateModule(ownerUrl, 'timekeeping', timekeepingMigrations);
  const owner = createDatabase(ownerUrl);
  const app = createDatabase(appUrl);
  const organizationId = randomUUID() as ExecutionContext['organizationId'];

  try {
    await withOrganization(owner, { organizationId }, async (_transaction, client) => {
      await client.query(
        `INSERT INTO organization.workspaces (organization_id, name, primary_operating_jurisdiction, created_by_principal_id)
         VALUES ($1, 'Timekeeping decline test', 'United States', $2)`,
        [organizationId, `creator-${organizationId}`],
      );
    });

    const wyatt = createWyattApplication({ database: app, organizationBaseDomain: 'example.test' });
    const now = new Date('2026-01-15T00:00:00.000Z');
    const employeeContext: ExecutionContext = {
      organizationId,
      principal: {
        id: 'employee-decline-test' as ExecutionContext['principal']['id'],
        kind: 'user',
        permissions: [
          'timekeeping.shift.record',
          'timekeeping.shift.correction.request.own',
          'timekeeping.shift.correction.read.own',
        ],
      },
      now,
    };
    const submitted = await wyatt.modules.timekeeping.recordWorkedShift(employeeContext, {
      startedAt: '2026-01-14T09:00:00.000Z',
      endedAt: '2026-01-14T17:30:00.000Z',
      unpaidBreakMinutes: 30,
    });
    assert.equal(submitted.ok, true);
    if (!submitted.ok) return;

    const request = await wyatt.modules.timekeeping.requestWorkedShiftCorrection(employeeContext, {
      workedShiftId: submitted.value.id,
      startedAt: '2026-01-14T08:45:00.000Z',
      endedAt: '2026-01-14T17:45:00.000Z',
      unpaidBreakMinutes: 45,
      reason: 'The submitted start and end times do not match the employee time record.',
    });
    assert.equal(request.ok, true);
    if (!request.ok) return;

    const reason = 'The submitted shift values cannot be confirmed from the available time record.';
    const selfDecision = await wyatt.modules.timekeeping.declineWorkedShiftCorrection({
      ...employeeContext,
      principal: {
        ...employeeContext.principal,
        permissions: ['timekeeping.shift.correction.decline'],
      },
    }, { correctionRequestId: request.value.id, reason });
    assert.deepEqual(selfDecision, { ok: false, error: { code: 'forbidden' } });

    const reviewerContext: ExecutionContext = {
      ...employeeContext,
      principal: {
        id: 'approver-decline-test' as ExecutionContext['principal']['id'],
        kind: 'user',
        permissions: [
          'timekeeping.shift.correction.review',
          'timekeeping.shift.correction.decline',
        ],
      },
    };
    const declined = await wyatt.modules.timekeeping.declineWorkedShiftCorrection(reviewerContext, {
      correctionRequestId: request.value.id,
      reason,
    });
    assert.equal(declined.ok, true);
    if (!declined.ok) return;
    assert.equal(declined.value.status, 'declined');
    assert.equal(declined.value.reason, request.value.reason);
    assert.deepEqual(declined.value.decisionHistory.map(({ eventType }) => eventType), ['requested', 'declined']);
    assert.equal(declined.value.decisionHistory[1]?.reason, reason);

    const employeeView = await wyatt.modules.timekeeping.getOwnWorkedShiftCorrection(employeeContext, {
      correctionRequestId: request.value.id,
    });
    assert.deepEqual(employeeView, declined);

    const repeatedDecline = await wyatt.modules.timekeeping.declineWorkedShiftCorrection(reviewerContext, {
      correctionRequestId: request.value.id,
      reason,
    });
    assert.deepEqual(repeatedDecline, { ok: false, error: { code: 'conflict' } });
    const noLongerPending = await wyatt.modules.timekeeping.getPendingWorkedShiftCorrection(
      reviewerContext,
      { correctionRequestId: request.value.id },
    );
    assert.deepEqual(noLongerPending, { ok: false, error: { code: 'not_found' } });

    const original = await withOrganization(app, { organizationId }, async (_transaction, client) =>
      client.query<{
        started_at: string;
        ended_at: string;
        unpaid_break_minutes: number;
        status: string;
      }>(
        'SELECT started_at, ended_at, unpaid_break_minutes, status FROM timekeeping.worked_shifts WHERE organization_id=$1 AND id=$2',
        [organizationId, submitted.value.id],
      ),
    );
    assert.deepEqual(original.rows, [{
      started_at: '2026-01-14T09:00:00.000Z',
      ended_at: '2026-01-14T17:30:00.000Z',
      unpaid_break_minutes: 30,
      status: 'submitted',
    }]);
  } finally {
    await owner.pool.query('DELETE FROM organization.workspaces WHERE organization_id=$1', [organizationId]);
    await Promise.all([owner.close(), app.close()]);
  }
});
