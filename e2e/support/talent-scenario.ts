import { randomUUID } from 'node:crypto';
import { createDatabase, type Database } from '@wyatt/db';
import { migrateModule } from '@wyatt/db/migrate';
import type { ExecutionContext, Result } from '@wyatt/kernel';
import { organizationMigrations } from '@wyatt/organization/migrations';
import { talentMigrations } from '@wyatt/talent/migrations';
import type { LearningCompletion, PerformanceObjective } from '@wyatt/talent';
import { createWyattApplication, type WyattApplication } from '@wyatt/service';

export class TalentScenario {
  private ownerDatabase?: Database;
  private database?: Database;
  private wyatt?: WyattApplication;
  private context?: ExecutionContext;
  private created = false;
  private result?: Result<LearningCompletion>;
  private objectiveResult?: Result<PerformanceObjective>;
  private reviewResponseResult?: Result<unknown>;
  private learningAccessBarrierResult?: Result<unknown>;
  private performanceRecordCorrectionResult?: Result<unknown>;

  readonly learningCompletion = {
    learningReference: 'safety-orientation',
    completionDate: '2026-02-05',
  };
  readonly performanceObjective = {
    objective: 'Improve role-specific handoff quality',
    successMeasure: 'Record 10 complete handoffs by the review date',
    reviewDate: '2026-09-30',
  };
  readonly performanceReviewResponse = {
    reviewReference: 'review-2026-annual-1',
    disputedStatement: 'The project report was submitted after the review date.',
    response: 'The project record shows the report was submitted on the review date.',
  };
  readonly learningAccessBarrier = {
    assignmentReference: 'required-learning-2026-01',
    accessBarrier: 'The required training video has no captions.',
  };
  readonly performanceRecordCorrection = {
    recordReference: 'review-2026-annual-1/project-report-date',
    disputedStatement: 'The project report was submitted after the review date.',
    correctedStatement: 'The project report was submitted on the review date.',
  };

  async setUpWorker(permission = 'talent.learning.completion.record.own'): Promise<void> {
    await this.setUpPrincipal(permission);
  }

  async setUpAdministrator(permission = 'talent.performance.record.correct'): Promise<void> {
    await this.setUpPrincipal(permission);
  }

  private async setUpPrincipal(permission: string): Promise<void> {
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
        permissions: [permission],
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
  async recordOwnPerformanceObjective(): Promise<void> {
    if (!this.wyatt || !this.context) throw new Error('Given steps must establish a worker context first');
    this.objectiveResult = await this.wyatt.modules.talent.recordOwnPerformanceObjective(this.context, this.performanceObjective);
  }

  get recordedOwnPerformanceObjective(): Result<PerformanceObjective> | undefined {
    return this.objectiveResult;
  }

  async recordOwnPerformanceReviewResponse(): Promise<void> {
    if (!this.wyatt || !this.context) throw new Error('Given steps must establish a worker context first');
    this.reviewResponseResult = await this.wyatt.modules.talent.recordOwnPerformanceReviewResponse(
      this.context,
      this.performanceReviewResponse,
    );
  }

  get recordedOwnPerformanceReviewResponse(): Result<unknown> | undefined {
    return this.reviewResponseResult;
  }

  async reportOwnLearningAccessBarrier(): Promise<void> {
    if (!this.wyatt || !this.context) throw new Error('Given steps must establish a worker context first');
    this.learningAccessBarrierResult = await this.wyatt.modules.talent.reportOwnLearningAccessBarrier(
      this.context,
      this.learningAccessBarrier,
    );
  }

  get recordedOwnLearningAccessBarrier(): Result<unknown> | undefined {
    return this.learningAccessBarrierResult;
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

  async recordPerformanceRecordCorrection(): Promise<void> {
    if (!this.wyatt || !this.context) throw new Error('Given steps must establish an administrator context first');
    this.performanceRecordCorrectionResult = await this.wyatt.modules.talent.recordPerformanceRecordCorrection(
      this.context,
      this.performanceRecordCorrection,
    );
  }

  get recordedPerformanceRecordCorrection(): Result<unknown> | undefined {
    return this.performanceRecordCorrectionResult;
  }
}
