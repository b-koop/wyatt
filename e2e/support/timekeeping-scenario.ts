import { randomUUID } from 'node:crypto';
import { createDatabase, type Database } from '@wyatt/db';
import { migrateModule } from '@wyatt/db/migrate';
import type { ExecutionContext, Result } from '@wyatt/kernel';
import { withOrganization } from '@wyatt/db';
import type { PublishScheduleInput } from '@wyatt/timekeeping';
import { organizationMigrations } from '@wyatt/organization/migrations';
import { createWyattApplication, type WyattApplication } from '@wyatt/service';
import { timekeepingMigrations } from '@wyatt/timekeeping/migrations';

export class TimekeepingScenario {
  private ownerDatabase?: Database;
  private database?: Database;
  private wyatt?: WyattApplication;
  private context?: ExecutionContext;
  private created = false;
  private recorded?: Result<unknown>;
  private reviewed?: Result<unknown>;
  private publication?: Result<unknown>;
  private affectedEmployeePrincipalId?: ExecutionContext['principal']['id'];
  private scheduleInput?: PublishScheduleInput;
  readonly shift = {
    startedAt: '2026-01-14T09:00:00.000Z',
    endedAt: '2026-01-14T17:30:00.000Z',
    unpaidBreakMinutes: 30,
  };
  readonly scheduleRange = { startDate: '2026-01-14', endDate: '2026-01-15' };
  readonly assignedShift = {
    label: 'Opening shift',
    startsAtLocalTime: '09:00',
    endsAtLocalTime: '17:00',
    effectiveFrom: '2026-01-12',
    effectiveThrough: '2026-01-16',
  };

  async setUpEmployee(permissions: readonly string[] = ['timekeeping.shift.record']): Promise<void> {
    const ownerUrl = process.env.DATABASE_OWNER_URL;
    const appUrl = process.env.DATABASE_APP_URL;
    if (!ownerUrl || !appUrl) throw new Error('DATABASE_OWNER_URL and DATABASE_APP_URL are required for timekeeping scenarios');
    await migrateModule(ownerUrl, 'organization', organizationMigrations);
    await migrateModule(ownerUrl, 'timekeeping', timekeepingMigrations);
    this.ownerDatabase = createDatabase(ownerUrl);
    this.database = createDatabase(appUrl);
    this.wyatt = createWyattApplication({ database: this.database, organizationBaseDomain: 'example.test' });
    const creator = {
      id: randomUUID() as ExecutionContext['principal']['id'],
      kind: 'user' as const,
      permissions: ['organization.create'],
    };
    const workspace = await this.wyatt.bootstrap.organization.createWorkspace(creator, {
      name: 'Timekeeping Workspace',
      primaryOperatingJurisdiction: 'United States',
    });
    if (!workspace.ok) throw new Error('Given step must create the timekeeping organization');
    this.created = true;
    this.context = {
      organizationId: workspace.value.id,
      principal: {
        id: randomUUID() as ExecutionContext['principal']['id'],
        kind: 'user',
        permissions,
      },
      now: new Date('2026-01-15T00:00:00.000Z'),
    };
  }

  async setUpEmployeeWithAssignedSchedule(): Promise<void> {
    await this.setUpEmployee(['timekeeping.schedule.read.own']);
    const ownerDatabase = this.ownerDatabase;
    const context = this.context;
    if (!ownerDatabase || !context) throw new Error('Given steps must establish an employee schedule context first');
    await withOrganization(ownerDatabase, { organizationId: context.organizationId }, async (_transaction, client) => {
      await client.query(
        `INSERT INTO timekeeping.published_shifts (
          organization_id, id, employee_principal_id, label, starts_at_local_time,
          ends_at_local_time, effective_from, effective_through, status
        ) VALUES ($1::uuid, $2::uuid, $3, $4, $5, $6, $7::date, $8::date, 'published')`,
        [
          context.organizationId,
          randomUUID(),
          context.principal.id,
          this.assignedShift.label,
          this.assignedShift.startsAtLocalTime,
          this.assignedShift.endsAtLocalTime,
          this.assignedShift.effectiveFrom,
          this.assignedShift.effectiveThrough,
        ],
      );
    });
  }

  async setUpAdministratorWithReviewedSchedule(): Promise<void> {
    await this.setUpEmployee(['timekeeping.schedule.publish']);
    this.affectedEmployeePrincipalId = randomUUID() as ExecutionContext['principal']['id'];
    this.scheduleInput = {
      shifts: [{
        employeePrincipalId: this.affectedEmployeePrincipalId,
        ...this.assignedShift,
      }],
    };
  }

  async publishReviewedSchedule(): Promise<void> {
    if (!this.wyatt || !this.context || !this.scheduleInput) {
      throw new Error('Given steps must establish a reviewed schedule and publishing administrator first');
    }
    this.publication = await this.wyatt.modules.timekeeping.publishSchedule(this.context, this.scheduleInput);
  }

  async reviewPublishedScheduleAsAffectedEmployee(): Promise<void> {
    if (!this.wyatt || !this.context || !this.affectedEmployeePrincipalId) {
      throw new Error('Given steps must establish a published schedule and affected employee first');
    }
    this.reviewed = await this.wyatt.modules.timekeeping.getOwnSchedule({
      ...this.context,
      principal: {
        id: this.affectedEmployeePrincipalId,
        kind: 'user',
        permissions: ['timekeeping.schedule.read.own'],
      },
    }, this.scheduleRange);
  }

  async recordWorkedShift(): Promise<void> {
    if (!this.wyatt || !this.context) throw new Error('Given steps must establish an employee timekeeping context first');
    this.recorded = await this.wyatt.modules.timekeeping.recordWorkedShift(this.context, this.shift);
  }

  async reviewSchedule(): Promise<void> {
    if (!this.wyatt || !this.context) throw new Error('Given steps must establish an employee schedule context first');
    this.reviewed = await this.wyatt.modules.timekeeping.getOwnSchedule(this.context, this.scheduleRange);
  }

  get recordedShift(): Result<unknown> | undefined {
    return this.recorded;
  }

  get reviewedSchedule(): Result<unknown> | undefined {
    return this.reviewed;
  }


  get publicationResult(): Result<unknown> | undefined {
    return this.publication;
  }
  async close(): Promise<void> {
    const ownerDatabase = this.ownerDatabase;
    const database = this.database;
    try {
      if (ownerDatabase && this.context && this.created) {
        await ownerDatabase.pool.query('DELETE FROM organization.workspaces WHERE organization_id=$1', [this.context.organizationId]);
      }
    } finally {
      await Promise.all([ownerDatabase?.close(), database?.close()]);
    }
  }
}
