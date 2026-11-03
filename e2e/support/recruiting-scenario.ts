import { randomUUID } from 'node:crypto';
import { createDatabase, withOrganization, type Database } from '@wyatt/db';
import { migrateModule } from '@wyatt/db/migrate';
import type { ExecutionContext, Result } from '@wyatt/kernel';
import type { AccommodationAssignmentInput, AccommodationRequest, AccommodationRequestInput, AssessmentDecision, AssessmentDecisionInput, PublicationInput, PublishedVacancy, Requisition, ShortlistDecision, ShortlistDecisionInput } from '@wyatt/recruiting';
import { recruitingMigrations } from '@wyatt/recruiting/migrations';
import { organizationMigrations } from '@wyatt/organization/migrations';
import { createWyattApplication, type WyattApplication } from '@wyatt/service';
import { workflowMigrations } from '@wyatt/workflow/migrations';

export class RecruitingScenario {
  private ownerDatabase?: Database;
  private database?: Database;
  private wyatt?: WyattApplication;
  private recruiterContext?: ExecutionContext;
  private hiringManagerContext?: ExecutionContext;
  private organizationAdministratorContext?: ExecutionContext;
  private created = false;
  private publishedResult?: Result<PublishedVacancy>;
  private openedResult?: Result<Requisition>;
  private decisionResult?: Result<ShortlistDecision>;
  private assessmentResult?: Result<AssessmentDecision>;
  private coordinatorContext?: ExecutionContext;
  private accommodationResult?: Result<AccommodationRequest>;
  private candidateContext?: ExecutionContext;
  private readonly applicationId = randomUUID();
  readonly approvedNeed = {
    roleTitle: 'People Operations Manager',
    approvedBudgetReference: 'budget-approval-2026-17',
    location: 'Denver, Colorado',
    hiringManagerId: randomUUID(),
  };

  async setUpApprovedNeed(): Promise<void> {
    const ownerUrl = process.env.DATABASE_OWNER_URL;
    const appUrl = process.env.DATABASE_APP_URL;
    if (!ownerUrl || !appUrl) throw new Error('DATABASE_OWNER_URL and DATABASE_APP_URL are required for recruiting scenarios');
    await migrateModule(ownerUrl, 'organization', organizationMigrations);
    await migrateModule(ownerUrl, 'recruiting', recruitingMigrations);
    await migrateModule(ownerUrl, 'workflow', workflowMigrations);
    this.ownerDatabase = createDatabase(ownerUrl);
    this.database = createDatabase(appUrl);
    this.wyatt = createWyattApplication({ database: this.database, organizationBaseDomain: 'example.test' });
    const creator = {
      id: randomUUID() as ExecutionContext['principal']['id'],
      kind: 'user' as const,
      permissions: ['organization.create'],
    };
    const workspace = await this.wyatt.bootstrap.organization.createWorkspace(creator, {
      name: 'Recruiting Workspace',
      primaryOperatingJurisdiction: 'United States',
    });
    if (!workspace.ok) throw new Error('Given step must create the recruiting organization');
    this.created = true;
    const now = new Date('2026-01-01T00:00:00.000Z');
    this.organizationAdministratorContext = {
      organizationId: workspace.value.id,
      principal: {
        id: creator.id as ExecutionContext['principal']['id'],
        kind: 'user',
        permissions: ['organization.approval-policy.manage'],
      },
      now,
    };
    this.recruiterContext = {
      organizationId: workspace.value.id,
      principal: {
        id: randomUUID() as ExecutionContext['principal']['id'],
        kind: 'user',
        permissions: ['recruiting.requisition.open'],
      },
      now,
    };
    this.hiringManagerContext = {
      ...this.recruiterContext,
      principal: { id: this.approvedNeed.hiringManagerId as ExecutionContext['principal']['id'], kind: 'user', permissions: [] },
    };
  }
  async requireApprovalBeforePublication(): Promise<void> {
    await this.prepareVacancyPublication();
    if (!this.wyatt || !this.organizationAdministratorContext) throw new Error('Given steps must create an organization policy administrator');
    const requirement = await this.wyatt.modules.workflow.configureApprovalRequirement(this.organizationAdministratorContext, {
      action: 'recruiting.vacancy.publish',
      name: 'Hiring manager approval',
      approverPrincipalId: this.approvedNeed.hiringManagerId,
    });
    if (!requirement.ok) throw new Error(`Given step must configure the required approval: ${requirement.error.code}`);
  }

  async prepareVacancyPublication(): Promise<void> {
    await this.setUpApprovedNeed();
    await this.openRequisition();
    if (!this.openedResult?.ok || !this.recruiterContext) return;
    this.recruiterContext = {
      ...this.recruiterContext,
      principal: { ...this.recruiterContext.principal, permissions: [...this.recruiterContext.principal.permissions, 'recruiting.vacancy.publish'] },
    };
  }

  async publishVacancy(): Promise<void> {
    if (!this.wyatt || !this.recruiterContext || !this.openedResult?.ok) throw new Error('Given steps must establish an open requisition first');
    const input: PublicationInput = {
      requisitionId: this.openedResult.value.id,
      essentialCriteria: ['Employee relations experience', 'HR operations leadership'],
      applicationSteps: ['Submit a resume', 'Complete the online application'],
      applicationRoute: 'https://jobs.example.test/apply/people-operations-manager',
      accessNeedsContact: 'https://jobs.example.test/accessibility',
    };
    this.publishedResult = await this.wyatt.modules.recruiting.publishVacancy(this.recruiterContext, input);
  }

  async hasPublishedVacancyForRequisition(): Promise<boolean> {
    const ownerDatabase = this.ownerDatabase;
    const organizationId = this.recruiterContext?.organizationId;
    const requisitionId = this.openedResult?.ok ? this.openedResult.value.id : undefined;
    if (!ownerDatabase || !organizationId || !requisitionId) throw new Error('Given steps must establish a requisition first');
    const result = await withOrganization(ownerDatabase, { organizationId }, async (_transaction, client) =>
      client.query<{ exists: boolean }>(
        'SELECT EXISTS (SELECT 1 FROM recruiting.vacancies WHERE organization_id=$1 AND requisition_id=$2) AS exists',
        [organizationId, requisitionId],
      ),
    );
    return result.rows[0]?.exists === true;
  }

  async getCandidateView(): Promise<Result<PublishedVacancy> | undefined> {
    if (!this.wyatt || !this.recruiterContext || !this.publishedResult?.ok) return undefined;
    return this.wyatt.modules.recruiting.getPublishedVacancy({
      ...this.recruiterContext,
      principal: { id: randomUUID() as ExecutionContext['principal']['id'], kind: 'user', permissions: [] },
    }, { vacancyId: this.publishedResult.value.id });
  }

  get published(): Result<PublishedVacancy> | undefined {
    return this.publishedResult;
  }

  async prepareShortlistAssessment(): Promise<void> {
    await this.prepareVacancyPublication();
    await this.publishVacancy();
    if (!this.publishedResult?.ok || !this.recruiterContext) return;
    this.recruiterContext = {
      ...this.recruiterContext,
      principal: { ...this.recruiterContext.principal, permissions: [...this.recruiterContext.principal.permissions, 'recruiting.shortlist.record'] },
    };
  }

  async recordShortlistDecision(): Promise<void> {
    if (!this.wyatt || !this.recruiterContext || !this.publishedResult?.ok) throw new Error('Given steps must establish a published vacancy first');
    const input: ShortlistDecisionInput = {
      vacancyId: this.publishedResult.value.id,
      applicationId: this.applicationId,
      decision: 'shortlisted',
      reason: 'The recorded evidence supports the job-related criteria.',
      evidence: [
        { criterion: 'Employee relations experience', evidence: 'Led employee relations case reviews.' },
        { criterion: 'HR operations leadership', evidence: 'Managed HR operations service delivery.' },
      ],
    };
    this.decisionResult = await this.wyatt.modules.recruiting.recordShortlistDecision(this.recruiterContext, input);
  }

  get shortlistDecision(): Result<ShortlistDecision> | undefined {
    return this.decisionResult;
  }
  async prepareAccommodationRequest(): Promise<void> {
    await this.prepareShortlistAssessment();
    if (!this.wyatt || !this.recruiterContext || !this.publishedResult?.ok) return;
    const candidatePrincipalId = randomUUID() as ExecutionContext['principal']['id'];
    const coordinatorPrincipalId = randomUUID() as ExecutionContext['principal']['id'];
    this.coordinatorContext = {
      ...this.recruiterContext,
      principal: { id: coordinatorPrincipalId, kind: 'user', permissions: ['recruiting.accommodation.coordinate'] },
    };
    this.candidateContext = {
      ...this.recruiterContext,
      principal: { id: candidatePrincipalId, kind: 'user', permissions: ['recruiting.accommodation.request'] },
    };
    const assignment: AccommodationAssignmentInput = {
      vacancyId: this.publishedResult.value.id,
      applicationId: this.applicationId,
      candidatePrincipalId,
      coordinatorPrincipalId,
    };
    const assignmentContext: ExecutionContext = {
      ...this.recruiterContext,
      principal: {
        ...this.recruiterContext.principal,
        permissions: [...this.recruiterContext.principal.permissions, 'recruiting.accommodation.assign'],
      },
    };
    const assigned = await this.wyatt.modules.recruiting.assignAccommodationCoordinator(assignmentContext, assignment);
    if (!assigned.ok) throw new Error(`Given step must assign the accommodation coordinator: ${assigned.error.code}`);
    const input: AccommodationRequestInput = {
      vacancyId: this.publishedResult.value.id,
      applicationId: this.applicationId,
      requestedAdjustment: 'Use a screen-reader-compatible assessment format',
      selectionLogistics: 'Provide the accessible format before the assessment',
    };
    this.accommodationResult = await this.wyatt.modules.recruiting.submitAccommodationRequest(this.candidateContext, input);
  }

  async getAccommodationRequestAsCoordinator(): Promise<Result<AccommodationRequest> | undefined> {
    if (!this.wyatt || !this.coordinatorContext || !this.accommodationResult?.ok) return undefined;
    return this.wyatt.modules.recruiting.getAccommodationRequest(this.coordinatorContext, { requestId: this.accommodationResult.value.id });
  }

  async getAccommodationRequestAsRecruiter(): Promise<Result<AccommodationRequest> | undefined> {
    if (!this.wyatt || !this.recruiterContext || !this.accommodationResult?.ok) return undefined;
    return this.wyatt.modules.recruiting.getAccommodationRequest(this.recruiterContext, { requestId: this.accommodationResult.value.id });
  }
  async submitAccommodationRequestAsAnotherCandidate(): Promise<Result<AccommodationRequest> | undefined> {
    if (!this.wyatt || !this.candidateContext || !this.publishedResult?.ok) return undefined;
    const otherCandidateContext: ExecutionContext = {
      ...this.candidateContext,
      principal: {
        id: randomUUID() as ExecutionContext['principal']['id'],
        kind: 'user',
        permissions: ['recruiting.accommodation.request'],
      },
    };
    const input: AccommodationRequestInput = {
      vacancyId: this.publishedResult.value.id,
      applicationId: this.applicationId,
      requestedAdjustment: 'Use a screen-reader-compatible assessment format',
      selectionLogistics: 'Provide the accessible format before the assessment',
    };
    return this.wyatt.modules.recruiting.submitAccommodationRequest(otherCandidateContext, input);
  }

  get accommodationRequest(): Result<AccommodationRequest> | undefined {
    return this.accommodationResult;
  }

  async prepareAssessmentOutcome(): Promise<void> {
    await this.prepareShortlistAssessment();
    if (!this.publishedResult?.ok || !this.recruiterContext) return;
    this.recruiterContext = {
      ...this.recruiterContext,
      principal: { ...this.recruiterContext.principal, permissions: [...this.recruiterContext.principal.permissions, 'recruiting.assessment.record'] },
    };
  }

  async recordAssessmentOutcome(): Promise<void> {
    if (!this.wyatt || !this.recruiterContext || !this.publishedResult?.ok) throw new Error('Given steps must establish a published vacancy first');
    const input: AssessmentDecisionInput = {
      vacancyId: this.publishedResult.value.id,
      applicationId: this.applicationId,
      outcome: 'Advance to final interview',
      evidence: [
        { criterion: 'Employee relations experience', evidence: 'Led employee relations case reviews.' },
        { criterion: 'HR operations leadership', evidence: 'Managed HR operations service delivery.' },
      ],
      requiredReviewerId: this.approvedNeed.hiringManagerId,
    };
    this.assessmentResult = await this.wyatt.modules.recruiting.recordAssessmentOutcome(this.recruiterContext, input);
  }

  get assessmentDecision(): Result<AssessmentDecision> | undefined {
    return this.assessmentResult;
  }

  async openRequisition(): Promise<void> {
    if (!this.wyatt || !this.recruiterContext) throw new Error('Given steps must establish an approved hiring need first');
    this.openedResult = await this.wyatt.modules.recruiting.openApprovedRequisition(this.recruiterContext, this.approvedNeed);
  }

  async getHiringManagerView(): Promise<Result<Requisition> | undefined> {
    if (!this.wyatt || !this.hiringManagerContext || !this.openedResult?.ok) return undefined;
    return this.wyatt.modules.recruiting.getRequisition(this.hiringManagerContext, { requisitionId: this.openedResult.value.id });
  }

  get result(): Result<Requisition> | undefined {
    return this.openedResult;
  }

  async close(): Promise<void> {
    const ownerDatabase = this.ownerDatabase;
    const database = this.database;
    try {
      if (ownerDatabase && this.recruiterContext && this.created) {
        await ownerDatabase.pool.query('DELETE FROM organization.workspaces WHERE organization_id=$1', [this.recruiterContext.organizationId]);
      }
    } finally {
      await Promise.all([ownerDatabase?.close(), database?.close()]);
    }
  }
}
