import { randomUUID } from 'node:crypto';
import { createDatabase, type Database } from '@wyatt/db';
import { migrateModule } from '@wyatt/db/migrate';
import type { ExecutionContext, Result } from '@wyatt/kernel';
import { organizationMigrations } from '@wyatt/organization/migrations';
import { talentMigrations } from '@wyatt/talent/migrations';
import type { LearningAssignmentStatus, LearningCompletion, PerformanceObjective } from '@wyatt/talent';
import { createWyattApplication, type WyattApplication } from '@wyatt/service';

export class TalentScenario {
  private ownerDatabase?: Database;
  private database?: Database;
  private wyatt?: WyattApplication;
  private context?: ExecutionContext;
  private created = false;
  private result?: Result<LearningCompletion>;
  private objectiveResult?: Result<PerformanceObjective>;
  private performanceReviewResult?: Result<unknown>;
  private performanceReviewWorkerPrincipalId?: ExecutionContext['principal']['id'];
  private performanceReviewObjectiveId?: string;
  private performanceRecordCorrectionResult?: Result<unknown>;
  private ownDevelopmentLearningAssignmentsResult?: Result<unknown>;
  private learningAssignmentWorkerPrincipalId?: ExecutionContext['principal']['id'];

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
  readonly performanceReview = {
    reviewReference: 'review-2026-annual-1',
    feedbackDate: '2026-02-06',
    evidence: 'Ten complete handoffs are recorded before the review date.',
    outcome: 'The agreed handoff-quality objective was met.',
    agreedNextSteps: 'Continue the handoff practice and review progress next quarter.',
  };
  readonly developmentLearningAssignment = {
    learningReference: 'constructive-feedback-guidance',
    purpose: 'Practice clear, constructive feedback for regular team discussions.',
    dueDate: '2026-03-15',
  };

  private readonly requiredLearningReference = 'required-safety-orientation';
  expectedLearningStatuses: readonly LearningAssignmentStatus[] = [];
  reviewedLearningStatuses?: Result<readonly LearningAssignmentStatus[]>;
  unauthorizedLearningReview?: Result<readonly LearningAssignmentStatus[]>;

  async setUpRequiredLearningGroup(): Promise<void> {
    await this.setUpPrincipal(['talent.learning.assignment.create', 'talent.learning.assignment.review']);
    const { wyatt, context } = this;
    if (!wyatt || !context) throw new Error('Given steps must establish the learning administrator');

    const assignments = [];
    for (const status of ['completed', 'pending', 'blocked'] as const) {
      const workerPrincipalId = randomUUID() as ExecutionContext['principal']['id'];
      const assignment = await wyatt.modules.talent.assignDevelopmentLearning(context, {
        ...this.developmentLearningAssignment,
        learningReference: this.requiredLearningReference,
        workerPrincipalId,
      });
      if (!assignment.ok) throw new Error('Given steps must assign the required learning to each worker');
      const worker = {
        ...context,
        principal: {
          id: workerPrincipalId,
          kind: 'user' as const,
          permissions: ['talent.learning.completion.record.own', 'talent.learning.access_barrier.report.own'],
        },
        now: new Date('2026-02-07T00:00:00.000Z'),
      };
      if (status === 'blocked' || status === 'completed') {
        const barrier = await wyatt.modules.talent.reportOwnLearningAccessBarrier(worker, {
          ...this.learningAccessBarrier,
          assignmentReference: assignment.value.id,
        });
        if (!barrier.ok) throw new Error('Given steps must record the access barrier');
      }
      if (status === 'completed' || status === 'pending') {
        const completion = await wyatt.modules.talent.recordOwnLearningCompletion(worker, {
          learningReference: this.requiredLearningReference,
          completionDate: status === 'completed' ? '2026-02-07' : '2026-02-05',
        });
        if (!completion.ok) throw new Error('Given steps must record the learning completion');
      }
      assignments.push({ assignmentId: assignment.value.id, workerPrincipalId, status });
    }
    this.expectedLearningStatuses = assignments;
  }

  async reviewRequiredLearningGroup(): Promise<void> {
    const { wyatt, context } = this;
    if (!wyatt || !context) throw new Error('Given steps must establish the learning administrator');
    const input = { learningReference: this.requiredLearningReference };
    this.reviewedLearningStatuses = await wyatt.modules.talent.reviewLearningAssignmentStatus(context, input);
    this.unauthorizedLearningReview = await wyatt.modules.talent.reviewLearningAssignmentStatus({
      ...context,
      principal: { ...context.principal, permissions: ['talent.learning.assignment.read.own'] },
    }, input);
  }

  private qualificationEvidenceId?: string;
  readonly qualificationEvidence = {
    workerPrincipalId: randomUUID() as ExecutionContext['principal']['id'],
    qualification: 'Equipment inspection training',
    sourceReference: 'training-provider:certificate-42',
    validFrom: '2026-02-06',
    validUntil: '2026-03-06',
  };

  async setUpQualificationAdministrator(): Promise<void> {
    await this.setUpPrincipal(['talent.qualification.evidence.record', 'talent.qualification.evidence.read']);
  }

  async recordQualificationEvidence(): Promise<void> {
    const { wyatt, context } = this;
    if (!wyatt || !context) throw new Error('Given steps must establish the qualification administrator');
    const result = await wyatt.modules.talent.recordQualificationEvidence(context, this.qualificationEvidence);
    if (!result.ok) throw new Error(`Qualification evidence was not recorded: ${result.error.code}`);
    this.qualificationEvidenceId = result.value.id;
  }

  async readQualificationEvidence(onDate: string, authorized = true) {
    const { wyatt, context, qualificationEvidenceId } = this;
    if (!wyatt || !context || !qualificationEvidenceId) throw new Error('When step must record qualification evidence');
    return wyatt.modules.talent.getQualificationEvidence({
      ...context,
      now: new Date(`${onDate}T00:00:00.000Z`),
      principal: authorized ? context.principal : { ...context.principal, permissions: [] },
    }, { id: qualificationEvidenceId });
  }

  readonly successionRoles = {
    assessed: { roleId: randomUUID(), title: 'Field operations lead' },
    appointed: { roleId: randomUUID(), title: 'Workforce services manager' },
    vacant: { roleId: randomUUID(), title: 'Business continuity coordinator' },
  };
  readonly readinessReference = 'assessment:continuity-plan-32';
  readonly appointmentReference = 'appointment:approved-record-18';

  async setUpSuccessionCoverage() {
    await this.setUpPrincipal(['talent.succession.coverage.record']);
    const { wyatt, context } = this;
    if (!wyatt || !context) throw new Error('Expected a succession planning account');
    return { talent: wyatt.modules.talent, planner: context };
  }

  async setUpWorker(permission = 'talent.learning.completion.record.own'): Promise<void> {
    await this.setUpPrincipal(permission);
  }

  async setUpAdministrator(permission = 'talent.performance.record.correct'): Promise<void> {
    await this.setUpPrincipal(permission);
  }

  private async setUpPrincipal(permission: string | readonly string[]): Promise<void> {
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
        permissions: typeof permission === 'string' ? [permission] : [...permission],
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

  async setUpManagerPerformanceReview(): Promise<void> {
    await this.setUpPrincipal([
      'talent.objective.record.own',
      'talent.review.response.record.own',
    ]);
    if (!this.wyatt || !this.context) throw new Error('Given steps must establish a worker context first');
    this.performanceReviewWorkerPrincipalId = this.context.principal.id;
    this.objectiveResult = await this.wyatt.modules.talent.recordOwnPerformanceObjective(
      this.context,
      this.performanceObjective,
    );
    if (!this.objectiveResult.ok) throw new Error('Given step must record the worker objective');
    this.performanceReviewObjectiveId = this.objectiveResult.value.id;
    this.reviewResponseResult = await this.wyatt.modules.talent.recordOwnPerformanceReviewResponse(
      this.context,
      this.performanceReviewResponse,
    );
    if (!this.reviewResponseResult.ok) throw new Error('Given step must record the worker response');
    this.context = {
      ...this.context,
      principal: {
        id: randomUUID() as ExecutionContext['principal']['id'],
        kind: 'user',
        permissions: ['talent.performance.review.complete'],
      },
    };
  }

  async completePerformanceReview(): Promise<void> {
    if (!this.wyatt || !this.context || !this.performanceReviewWorkerPrincipalId || !this.performanceReviewObjectiveId) {
      throw new Error('Given steps must establish a review scenario first');
    }
    this.performanceReviewResult = await this.wyatt.modules.talent.completePerformanceReview(this.context, {
      ...this.performanceReview,
      workerPrincipalId: this.performanceReviewWorkerPrincipalId,
      objectiveReference: this.performanceReviewObjectiveId,
    });
  }

  get recordedPerformanceReview(): Result<unknown> | undefined {
    return this.performanceReviewResult;
  }
  async setUpManagerLearningAssignment(): Promise<void> {
    await this.setUpPrincipal('talent.learning.assignment.create');
    if (!this.context) throw new Error('Given step must establish a manager context first');
    this.learningAssignmentWorkerPrincipalId = randomUUID() as ExecutionContext['principal']['id'];
  }

  async assignDevelopmentLearning(): Promise<void> {
    if (!this.wyatt || !this.context || !this.learningAssignmentWorkerPrincipalId) {
      throw new Error('Given steps must establish a manager and worker first');
    }
    const result = await this.wyatt.modules.talent.assignDevelopmentLearning(this.context, {
      ...this.developmentLearningAssignment,
      workerPrincipalId: this.learningAssignmentWorkerPrincipalId,
    });
    if (!result.ok) throw new Error('The manager must be able to assign the selected learning');
    this.context = {
      ...this.context,
      principal: {
        id: this.learningAssignmentWorkerPrincipalId,
        kind: 'user',
        permissions: ['talent.learning.assignment.read.own'],
      },
    };
  }

  async readOwnDevelopmentLearningAssignments(): Promise<void> {
    if (!this.wyatt || !this.context) throw new Error('Given steps must establish a worker context first');
    this.ownDevelopmentLearningAssignmentsResult = await this.wyatt.modules.talent.getOwnDevelopmentLearningAssignments(
      this.context,
    );
  }

  get recordedOwnDevelopmentLearningAssignments(): Result<unknown> | undefined {
    return this.ownDevelopmentLearningAssignmentsResult;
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
