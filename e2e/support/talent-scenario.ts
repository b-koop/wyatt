import { randomUUID } from 'node:crypto';
import { createDatabase, type Database } from '@wyatt/db';
import { migrateModule } from '@wyatt/db/migrate';
import type { ExecutionContext, Result } from '@wyatt/kernel';
import { organizationMigrations } from '@wyatt/organization/migrations';
import { talentMigrations } from '@wyatt/talent/migrations';
import type { LearningCompletion } from '@wyatt/talent';
import { createWyattApplication, type WyattApplication } from '@wyatt/service';

export class TalentScenario {
  private ownerDatabase?: Database;
  private database?: Database;
  private wyatt?: WyattApplication;
  private context?: ExecutionContext;
  private created = false;
  private result?: Result<LearningCompletion>;

  readonly learningCompletion = {
    learningReference: 'safety-orientation',
    completionDate: '2026-02-05',
  };

  async setUpWorker(): Promise<void> {
    const ownerUrl = process.env.DATABASE_OWNER_URL;
    const appUrl = process.env.DATABASE_APP_URL;
    if (!ownerUrl || !appUrl) throw new Error('DATABASE_OWNER_URL and DATABASE_APP_URL are required for talent scenarios');
    await migrateModule(ownerUrl, 'organization', organizationMigrations);
    await migrateModule(ownerUrl, 'talent', talentMigrations);
    this.ownerDatabase = createDatabase(ownerUrl);
    this.database = createDatabase(appUrl);
    this.wyatt = createWyattApplication({ database: this.database, organizationBaseDomain: 'example.test' });
    const creator = {
      id: randomUUID() as ExecutionContext['principal']['id'],
      kind: 'user' as const,
      permissions: ['organization.create'],
    };
    const workspace = await this.wyatt.bootstrap.organization.createWorkspace(creator, {
      name: 'Talent Workspace',
      primaryOperatingJurisdiction: 'United States',
    });
    if (!workspace.ok) throw new Error('Given step must create the talent organization');
    this.created = true;
    this.context = {
      organizationId: workspace.value.id,
      principal: {
        id: randomUUID() as ExecutionContext['principal']['id'],
        kind: 'user',
        permissions: ['talent.learning.completion.record.own'],
      },
      now: new Date('2026-02-06T00:00:00.000Z'),
    };
  }

  async recordLearningCompletion(): Promise<void> {
    if (!this.wyatt || !this.context) throw new Error('Given steps must establish a worker context first');
    this.result = await this.wyatt.modules.talent.recordOwnLearningCompletion(this.context, this.learningCompletion);
  }

  get recordedLearningCompletion(): Result<LearningCompletion> | undefined {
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
