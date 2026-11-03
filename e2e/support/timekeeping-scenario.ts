import { randomUUID } from 'node:crypto';
import { createDatabase, type Database } from '@wyatt/db';
import { migrateModule } from '@wyatt/db/migrate';
import type { ExecutionContext, Result } from '@wyatt/kernel';
import { organizationMigrations } from '@wyatt/organization/migrations';
import { createWyattApplication, type WyattApplication } from '@wyatt/service';

export class TimekeepingScenario {
  private ownerDatabase?: Database;
  private database?: Database;
  private wyatt?: WyattApplication;
  private context?: ExecutionContext;
  private created = false;
  private result?: Result<unknown>;
  readonly shift = {
    startedAt: '2026-01-14T09:00:00.000Z',
    endedAt: '2026-01-14T17:30:00.000Z',
    unpaidBreakMinutes: 30,
  };

  async setUpEmployee(): Promise<void> {
    const ownerUrl = process.env.DATABASE_OWNER_URL;
    const appUrl = process.env.DATABASE_APP_URL;
    if (!ownerUrl || !appUrl) throw new Error('DATABASE_OWNER_URL and DATABASE_APP_URL are required for timekeeping scenarios');
    await migrateModule(ownerUrl, 'organization', organizationMigrations);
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
        permissions: ['timekeeping.shift.record'],
      },
      now: new Date('2026-01-15T00:00:00.000Z'),
    };
  }

  async recordWorkedShift(): Promise<void> {
    if (!this.wyatt || !this.context) throw new Error('Given steps must establish an employee timekeeping context first');
    this.result = await this.wyatt.modules.timekeeping.recordWorkedShift(this.context, this.shift);
  }

  get recordedShift(): Result<unknown> | undefined {
    return this.result;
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
