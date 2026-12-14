import { randomUUID } from 'node:crypto';
import { createDatabase, withOrganization, type Database } from '@wyatt/db';
import { migrateModule } from '@wyatt/db/migrate';
import type { ExecutionContext, Result } from '@wyatt/kernel';
import type { AccommodationAssignmentInput, AccommodationRequest, AccommodationRequestInput, AccommodationResponse, AssessmentDecision, AssessmentDecisionInput, CandidateApplication, CandidateApplicationWithdrawal, CandidateOffer, OfferResponseStatus, OfferTerms, PublicationInput, PublishedVacancy, Requisition, RequisitionRequest, SelectionDecision, ShortlistDecision, ShortlistDecisionInput } from '@wyatt/recruiting';
import { recruitingMigrations } from '@wyatt/recruiting/migrations';
import { organizationMigrations } from '@wyatt/organization/migrations';
import { createWyattApplication, RECRUITING_RETENTION_PURGE_JOB_NAME, type WyattApplication } from '@wyatt/service';
import { workflowMigrations } from '@wyatt/workflow/migrations';
import { handlers } from '../../apps/worker/src/handlers.js';
import { runWorker } from '../../apps/worker/src/main.js';
export class RecruitingScenario {
  private ownerDatabase?: Database;
  private database?: Database;
  private wyatt?: WyattApplication;
  private recruiterContext?: ExecutionContext;
  private hiringManagerContext?: ExecutionContext;
  private organizationAdministratorContext?: ExecutionContext;
  private hiringManagerApprovalGroupId?: string;
  private created = false;
  private publishedResult?: Result<PublishedVacancy>;
  private openedResult?: Result<Requisition>;
  private decisionResult?: Result<ShortlistDecision>;
  private assessmentResult?: Result<AssessmentDecision>;
  private requisitionRequestResult?: Result<RequisitionRequest>;
  private coordinatorContext?: ExecutionContext;
  private accommodationResult?: Result<AccommodationRequest>;
  private accommodationResponseResult?: Result<AccommodationResponse>;
  private candidateContext?: ExecutionContext;
  private candidateApplicationResult?: Result<CandidateApplication>;
  private selectionDecisionResult?: Result<SelectionDecision>;
  private offerTermsResult?: Result<OfferTerms>;
  private offerResponseStatusResult?: Result<OfferResponseStatus>;
  private candidateOfferReviewResult?: Result<CandidateOffer>;
  private offerRespondToken?: string;
  private offerRespondId?: string;
  private offerLinkURL?: string;
  private heldRequisitionId?: string;
  private retentionPurgeJobId?: string;
  private withdrawalResult?: Result<CandidateApplicationWithdrawal>;
  private withdrawalError?: unknown;
  private readonly applicationId = randomUUID();
  readonly approvedNeed = {
    roleTitle: 'People Operations Manager',
    approvedBudgetReference: 'budget-approval-2026-17',
    location: 'Denver, Colorado',
    hiringManagerId: randomUUID(),
  };
  readonly requisitionRequestNeed = {
    roleTitle: 'Workforce Capacity Analyst',
    businessNeed: 'The team has a documented capacity gap in workforce planning.',
    duties: 'Analyze staffing needs and prepare workforce plans.',
    location: 'Denver, Colorado',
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
  async prepareRequisitionRequest(): Promise<void> {
    await this.setUpApprovedNeed();
    if (!this.hiringManagerContext) throw new Error('Given steps must create a hiring manager');
    this.hiringManagerContext = {
      ...this.hiringManagerContext,
      principal: {
        ...this.hiringManagerContext.principal,
        permissions: ['recruiting.requisition.request.own'],
      },
    };
  }

  async requestRequisition(): Promise<void> {
    if (!this.wyatt || !this.hiringManagerContext) throw new Error('Given steps must establish a hiring manager');
    this.requisitionRequestResult = await this.wyatt.modules.recruiting.requestRequisition(
      this.hiringManagerContext,
      this.requisitionRequestNeed,
    );
  }

  async getRequisitionRequestAsHiringManager(): Promise<Result<RequisitionRequest> | undefined> {
    if (!this.wyatt || !this.hiringManagerContext || !this.requisitionRequestResult?.ok) return undefined;
    return this.wyatt.modules.recruiting.getRequisitionRequest(this.hiringManagerContext, {
      requestId: this.requisitionRequestResult.value.id,
    });
  }

  async requireApprovalBeforePublication(): Promise<void> {
    await this.prepareVacancyPublication();
    if (!this.wyatt || !this.organizationAdministratorContext) throw new Error('Given steps must create an organization policy administrator');
    const groupId = await this.configureHiringManagerGroup();
    const policy = await this.wyatt.modules.workflow.configureApprovalPolicy(this.organizationAdministratorContext, {
      action: 'recruiting.vacancy.publish',
      expression: { allOf: [{ groupId, mode: 'oneOf' }] },
    });
    if (!policy.ok) throw new Error(`Given step must configure the required approval policy: ${policy.error.code}`);
  }

  private async configureHiringManagerGroup(): Promise<string> {
    if (this.hiringManagerApprovalGroupId) return this.hiringManagerApprovalGroupId;
    if (!this.wyatt || !this.organizationAdministratorContext) throw new Error('Given steps must create an organization policy administrator');
    const group = await this.wyatt.modules.workflow.configureApprovalGroup(this.organizationAdministratorContext, {
      name: 'Hiring manager',
      approverPrincipalIds: [this.approvedNeed.hiringManagerId],
    });
    if (!group.ok || typeof group.value !== 'object' || group.value === null || !('id' in group.value) || typeof group.value.id !== 'string') {
      throw new Error('Given step must configure the hiring manager approval group');
    }
    this.hiringManagerApprovalGroupId = group.value.id;
    return group.value.id;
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

  async publishVacancy(closesAt?: Date): Promise<void> {
    if (!this.wyatt || !this.recruiterContext || !this.openedResult?.ok) throw new Error('Given steps must establish an open requisition first');
    const input: PublicationInput = {
      requisitionId: this.openedResult.value.id,
      essentialCriteria: ['Employee relations experience', 'HR operations leadership'],
      applicationSteps: ['Submit a resume', 'Complete the online application'],
      applicationRoute: 'https://jobs.example.test/apply/people-operations-manager',
      accessNeedsContact: 'https://jobs.example.test/accessibility',
    };
    const publicationInput: PublicationInput = closesAt ? { ...input, closesAt } : input;
    this.publishedResult = await this.wyatt.modules.recruiting.publishVacancy(this.recruiterContext, publicationInput);
  }
  async prepareClosedVacancyApplication(): Promise<void> {
    await this.prepareApprovedVacancyPublication();
    const closesAt = new Date('2026-01-02T00:00:00.000Z');
    await this.publishVacancy(closesAt);
    if (!this.recruiterContext) throw new Error('Given steps must establish a candidate context');
    this.candidateContext = {
      ...this.recruiterContext,
      now: new Date('2026-01-02T00:00:01.000Z'),
      principal: {
        id: randomUUID() as ExecutionContext['principal']['id'],
        kind: 'user',
        permissions: ['recruiting.application.submit.own'],
        verifiedContactEmail: 'candidate@example.test',
      },
    };
  }
  async submitClosedVacancyApplication(): Promise<void> {
    if (!this.wyatt || !this.candidateContext || !this.publishedResult?.ok) {
      throw new Error('When step must establish a published vacancy and candidate after its closing time');
    }
    this.candidateApplicationResult = await this.wyatt.modules.recruiting.submitCandidateApplication(
      this.candidateContext,
      { vacancyId: this.publishedResult.value.id },
    );
  }
  get candidateApplication(): Result<CandidateApplication> | undefined {
    return this.candidateApplicationResult;
  }
  async prepareCandidateWithdrawal(): Promise<void> {
    await this.prepareApprovedVacancyPublication();
    await this.publishVacancy();
    if (!this.wyatt || !this.recruiterContext || !this.publishedResult?.ok) {
      throw new Error('Given step must establish a published vacancy');
    }
    const candidateId = randomUUID() as ExecutionContext['principal']['id'];
    this.candidateContext = {
      ...this.recruiterContext,
      principal: {
        id: candidateId,
        kind: 'user',
        permissions: ['recruiting.application.submit.own', 'recruiting.application.withdraw.own'],
        verifiedContactEmail: 'candidate@example.test',
      },
    };
    this.candidateApplicationResult = await this.wyatt.modules.recruiting.submitCandidateApplication(
      this.candidateContext,
      { vacancyId: this.publishedResult.value.id },
    );
    if (!this.candidateApplicationResult.ok) {
      throw new Error(`Given step must create a candidate-owned application: ${this.candidateApplicationResult.error.code}`);
    }
  }

  async withdrawCandidateApplication(): Promise<void> {
    if (!this.wyatt || !this.candidateContext || !this.candidateApplicationResult?.ok) {
      throw new Error('When step must establish a candidate-owned application');
    }
    const result = await this.wyatt.modules.recruiting.withdrawCandidateApplication(this.candidateContext, {
      applicationId: this.candidateApplicationResult.value.id,
    });
    if (result.ok) this.withdrawalResult = result;
    else this.withdrawalError = result.error;
  }

  get candidateWithdrawal(): Result<CandidateApplicationWithdrawal> | undefined {
    return this.withdrawalResult;
  }

  get candidateWithdrawalError(): unknown {
    return this.withdrawalError;
  }

  async hasRetainedWithdrawnApplication(): Promise<boolean> {
    if (!this.ownerDatabase || !this.recruiterContext || !this.candidateApplicationResult?.ok) {
      throw new Error('Then step must establish a candidate-owned application');
    }
    const result = await withOrganization(this.ownerDatabase, this.recruiterContext, async (_transaction, client) =>
      client.query<{ retained: boolean; withdrawalRecorded: boolean }>(
        `SELECT EXISTS (SELECT 1 FROM recruiting.candidate_applications
          WHERE organization_id=$1 AND id=$2) AS retained,
          EXISTS (SELECT 1 FROM recruiting.candidate_application_withdrawals
          WHERE organization_id=$1 AND application_id=$2) AS "withdrawalRecorded"`,
        [this.recruiterContext!.organizationId, this.candidateApplicationResult!.ok ? this.candidateApplicationResult.value.id : ''],
      ),
    );
    return result.rows[0]?.retained === true && result.rows[0]?.withdrawalRecorded === true;
  }
  async hasCandidateApplicationRecord(): Promise<boolean> {
    const ownerDatabase = this.ownerDatabase;
    const organizationId = this.recruiterContext?.organizationId;
    const vacancyId = this.publishedResult?.ok ? this.publishedResult.value.id : undefined;
    if (!ownerDatabase || !organizationId || !vacancyId) {
      throw new Error('Given step must establish a published vacancy first');
    }
    const result = await withOrganization(ownerDatabase, { organizationId }, async (_transaction, client) =>
      client.query<{ exists: boolean }>(
        'SELECT EXISTS (SELECT 1 FROM recruiting.candidate_applications WHERE organization_id=$1 AND vacancy_id=$2) AS exists',
        [organizationId, vacancyId],
      ),
    );
    return result.rows[0]?.exists === true;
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
    if (!this.wyatt || !this.publishedResult?.ok) return undefined;
    const requestContext = this.candidateContext ?? this.recruiterContext;
    if (!requestContext) return undefined;
    return this.wyatt.modules.recruiting.getPublishedVacancy({
      ...requestContext,
      principal: { id: randomUUID() as ExecutionContext['principal']['id'], kind: 'user', permissions: [] },
    }, { vacancyId: this.publishedResult.value.id });
  }

  get published(): Result<PublishedVacancy> | undefined {
    return this.publishedResult;
  }

  async prepareShortlistAssessment(): Promise<void> {
    await this.prepareApprovedVacancyPublication();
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
  async recordManagerShortlistRecommendation(): Promise<void> {
    if (!this.wyatt || !this.hiringManagerContext || !this.publishedResult?.ok || !this.candidateApplicationResult?.ok) {
      throw new Error('When step must establish a manager and candidate application');
    }
    const managerContext: ExecutionContext = {
      ...this.hiringManagerContext,
      principal: { ...this.hiringManagerContext.principal, permissions: ['recruiting.shortlist.record'] },
    };
    const input: ShortlistDecisionInput = {
      vacancyId: this.publishedResult.value.id,
      applicationId: this.candidateApplicationResult.value.id,
      decision: 'shortlisted',
      reason: 'The recorded evidence supports the job-related criteria.',
      evidence: [
        { criterion: 'Employee relations experience', evidence: 'Led employee relations case reviews.' },
        { criterion: 'HR operations leadership', evidence: 'Managed HR operations service delivery.' },
      ],
    };
    this.decisionResult = await this.wyatt.modules.recruiting.recordShortlistDecision(managerContext, input);
  }

  async getManagerShortlistRecommendationAsRecruiter(): Promise<Result<ShortlistDecision> | undefined> {
    if (!this.wyatt || !this.recruiterContext || !this.decisionResult?.ok) return undefined;
    const recruiterContext: ExecutionContext = {
      ...this.recruiterContext,
      principal: {
        ...this.recruiterContext.principal,
        permissions: [...this.recruiterContext.principal.permissions, 'recruiting.shortlist.read'],
      },
    };
    return this.wyatt.modules.recruiting.getShortlistDecision(recruiterContext, {
      decisionId: this.decisionResult.value.id,
    });
  }
  async prepareAccommodationInvitation(): Promise<void> {
    await this.prepareShortlistAssessment();
    if (!this.wyatt || !this.recruiterContext || !this.publishedResult?.ok) {
      throw new Error('Given step must establish an interview or assessment invitation');
    }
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
  }

  async prepareAccommodationRequest(): Promise<void> {
    await this.prepareAccommodationInvitation();
    await this.submitAccommodationRequest();
  }

  async submitAccommodationRequest(): Promise<void> {
    if (!this.wyatt || !this.candidateContext || !this.publishedResult?.ok) {
      throw new Error('When step must establish an invited candidate');
    }
    const input: AccommodationRequestInput = {
      vacancyId: this.publishedResult.value.id,
      applicationId: this.applicationId,
      requestedAdjustment: 'Use a screen-reader-compatible assessment format',
      selectionLogistics: 'Provide the accessible format before the assessment',
    };
    this.accommodationResult = await this.wyatt.modules.recruiting.submitAccommodationRequest(this.candidateContext, input);
  }
  async respondToAccommodationRequest(): Promise<void> {
    if (!this.wyatt || !this.coordinatorContext || !this.accommodationResult?.ok) {
      throw new Error('When step must establish an assigned coordinator and submitted request');
    }
    this.accommodationResponseResult = await this.wyatt.modules.recruiting.respondToAccommodationRequest(this.coordinatorContext, {
      requestId: this.accommodationResult.value.id,
      message: 'Please arrive 15 minutes early; an accessible format will be ready.',
    });
  }

  async getAccommodationResponseAsCandidate() {
    if (!this.wyatt || !this.candidateContext || !this.accommodationResult?.ok) return undefined;
    return this.wyatt.modules.recruiting.getAccommodationResponseForCandidate(this.candidateContext, { requestId: this.accommodationResult.value.id });
  }

  async getAccommodationResponseAsAnotherCandidate() {
    if (!this.wyatt || !this.candidateContext || !this.accommodationResult?.ok) return undefined;
    const otherCandidateContext: ExecutionContext = {
      ...this.candidateContext,
      principal: { ...this.candidateContext.principal, id: randomUUID() as ExecutionContext['principal']['id'] },
    };
    return this.wyatt.modules.recruiting.getAccommodationResponseForCandidate(otherCandidateContext, { requestId: this.accommodationResult.value.id });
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

  async recordAssessmentOutcome(applicationId: string = this.applicationId): Promise<void> {
    if (!this.wyatt || !this.recruiterContext || !this.publishedResult?.ok) throw new Error('Given steps must establish a published vacancy first');
    const input: AssessmentDecisionInput = {
      vacancyId: this.publishedResult.value.id,
      applicationId,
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
  async prepareHiringManagerRecommendation(): Promise<void> {
    await this.prepareAssessmentOutcome();
    if (!this.wyatt || !this.recruiterContext || !this.publishedResult?.ok) {
      throw new Error('Given step must establish an assessed candidate and published vacancy');
    }

    const candidateId = randomUUID() as ExecutionContext['principal']['id'];
    this.candidateContext = {
      organizationId: this.recruiterContext.organizationId,
      principal: {
        id: candidateId,
        kind: 'user',
        permissions: ['recruiting.application.submit.own'],
        verifiedContactEmail: 'jordan.lee@example.test',
      },
      now: this.recruiterContext.now,
    };
    this.candidateApplicationResult = await this.wyatt.modules.recruiting.submitCandidateApplication(
      this.candidateContext,
      { vacancyId: this.publishedResult.value.id },
    );
    if (!this.candidateApplicationResult.ok) {
      throw new Error(`Given step must establish a candidate application: ${this.candidateApplicationResult.error.code}`);
    }

    await this.recordAssessmentOutcome(this.candidateApplicationResult.value.id);
    if (!this.assessmentResult?.ok) {
      throw new Error(`Given step must record the interview assessment: ${this.assessmentResult?.error.code ?? 'missing assessment'}`);
    }
  }

  async recommendCandidate(): Promise<void> {
    if (!this.wyatt || !this.hiringManagerContext || !this.organizationAdministratorContext || !this.recruiterContext
      || !this.candidateApplicationResult?.ok) {
      throw new Error('When step must establish a candidate and hiring manager');
    }

    const action = 'recruiting.selection.approve';
    const selectionContext: ExecutionContext = {
      ...this.hiringManagerContext,
      principal: {
        ...this.hiringManagerContext.principal,
        permissions: ['recruiting.selection.decision.record', 'workflow.approval.request'],
      },
    };
    this.selectionDecisionResult = await this.wyatt.modules.recruiting.recordSelectionDecision(
      selectionContext,
      { applicationId: this.candidateApplicationResult.value.id, decision: 'selected' },
    );
    if (!this.selectionDecisionResult.ok) {
      throw new Error(`When step must record the hiring manager's recommendation: ${this.selectionDecisionResult.error.code}`);
    }

    const group = await this.wyatt.modules.workflow.configureApprovalGroup(this.organizationAdministratorContext, {
      name: 'Recruiting recommendation reviewers',
      approverPrincipalIds: [this.recruiterContext.principal.id],
    });
    if (!group.ok) throw new Error('When step must configure a recommendation reviewer');
    const policy = await this.wyatt.modules.workflow.configureApprovalPolicy(this.organizationAdministratorContext, {
      action,
      expression: { allOf: [{ groupId: group.value.id, mode: 'oneOf' }] },
    });
    if (!policy.ok) throw new Error('When step must require approval for the recommendation');

    const request = await this.wyatt.modules.workflow.requestApproval(selectionContext, {
      action, subjectId: this.selectionDecisionResult.value.id,
    });
    if (!request.ok || request.value.length !== 1) {
      throw new Error('When step must leave one recommendation approval outstanding');
    }
  }

  get managerRecommendation(): Result<SelectionDecision> | undefined {
    return this.selectionDecisionResult;
  }

  async hasPendingManagerRecommendationApproval(): Promise<boolean> {
    if (!this.wyatt || !this.hiringManagerContext || !this.selectionDecisionResult?.ok) {
      throw new Error('Then step must establish a manager recommendation');
    }
    const result = await this.wyatt.modules.workflow.listApprovalRequestsForSubject(this.hiringManagerContext, {
      action: 'recruiting.selection.approve',
      subjectId: this.selectionDecisionResult.value.id,
    });
    return result.ok && result.value.length === 1
      && result.value[0]?.decision === null && result.value[0]?.requestDecision === null;
  }
  async prepareApprovedVacancyPublication(): Promise<void> {
    await this.prepareVacancyPublication();
    if (!this.wyatt || !this.organizationAdministratorContext || !this.recruiterContext || !this.openedResult?.ok || !this.hiringManagerContext) {
      throw new Error('Given steps must establish a requisition and policy administrator');
    }
    const publicationGroupId = await this.configureHiringManagerGroup();
    const policy = await this.wyatt.modules.workflow.configureApprovalPolicy(this.organizationAdministratorContext, {
      action: 'recruiting.vacancy.publish',
      expression: { allOf: [{ groupId: publicationGroupId, mode: 'oneOf' }] },
    });
    if (!policy.ok) throw new Error(`Given step must configure vacancy approval policy: ${policy.error.code}`);
    const requestContext: ExecutionContext = {
      ...this.recruiterContext,
      principal: { ...this.recruiterContext.principal, permissions: [...this.recruiterContext.principal.permissions, 'workflow.approval.request'] },
    };
    const requests = await this.wyatt.modules.workflow.requestApproval(requestContext, {
      action: 'recruiting.vacancy.publish',
      subjectId: this.openedResult.value.id,
    });
    if (!requests.ok || requests.value.length !== 1) throw new Error('Given step must request vacancy approval');
    const decision = await this.wyatt.modules.workflow.decideApprovalRequest({
      ...this.hiringManagerContext,
      principal: { ...this.hiringManagerContext.principal, permissions: ['workflow.approval.decide'] },
    }, { requestId: requests.value[0]!.requestId, decision: 'approved', reason: 'Hiring manager approved the vacancy for publication' });
    if (!decision.ok) throw new Error('Given step must approve vacancy publication');
  }

  async prepareApprovedOffer(): Promise<void> {
    await this.prepareApprovedVacancyPublication();
    await this.publishVacancy();
    if (!this.wyatt || !this.recruiterContext || !this.publishedResult?.ok || !this.organizationAdministratorContext || !this.hiringManagerContext) {
      throw new Error('Given steps must establish a published vacancy before preparing an approved offer');
    }
    await this.removeOfferMessages();
    const candidateId = randomUUID() as ExecutionContext['principal']['id'];
    this.candidateContext = {
      organizationId: this.recruiterContext.organizationId,
      principal: {
        id: candidateId,
        kind: 'user',
        permissions: ['recruiting.application.submit.own'],
        verifiedContactEmail: 'jordan.lee@example.test',
      },
      now: this.recruiterContext.now,
    };
    this.candidateApplicationResult = await this.wyatt.modules.recruiting.submitCandidateApplication(
      this.candidateContext,
      { vacancyId: this.publishedResult.value.id },
    );
    if (!this.candidateApplicationResult.ok) {
      throw new Error(`Given step must create a candidate-owned application: ${this.candidateApplicationResult.error.code}`);
    }
    this.recruiterContext = {
      ...this.recruiterContext,
      principal: {
        ...this.recruiterContext.principal,
        permissions: [
          ...this.recruiterContext.principal.permissions,
          'recruiting.selection.decision.record',
          'recruiting.offer.terms.create',
          'recruiting.offer.send',
          'recruiting.offer.response.read',
          'workflow.approval.request',
        ],
      },
    };
    this.selectionDecisionResult = await this.wyatt.modules.recruiting.recordSelectionDecision(
      this.recruiterContext,
      { applicationId: this.candidateApplicationResult.value.id, decision: 'selected' },
    );
    if (!this.selectionDecisionResult.ok) {
      throw new Error(`Given step must record the final selection decision: ${this.selectionDecisionResult.error.code}`);
    }
    const groupId = await this.configureHiringManagerGroup();
    const policies = await Promise.all([
      this.wyatt.modules.workflow.configureApprovalPolicy(this.organizationAdministratorContext, {
        action: 'recruiting.selection.approve',
        expression: { allOf: [{ groupId, mode: 'oneOf' }] },
      }),
      this.wyatt.modules.workflow.configureApprovalPolicy(this.organizationAdministratorContext, {
        action: 'recruiting.offer.terms.approve',
        expression: { allOf: [{ groupId, mode: 'oneOf' }] },
      }),
    ]);
    if (policies.some((result) => !result.ok)) {
      throw new Error('Given step must configure nested selection and offer-term approval policies');
    }
    this.offerTermsResult = await this.wyatt.modules.recruiting.createOfferTerms(this.recruiterContext, {
      selectionDecisionId: this.selectionDecisionResult.value.id,
      title: 'Employment offer: People Operations Manager',
      document: 'Role: People Operations Manager\nLocation: Denver, Colorado\nAnnual salary: USD 128,000\nStart date: 2026-02-02\nEmployment type: Full-time',
      respondBy: new Date('2030-01-08T00:00:00.000Z'),
    });
    if (!this.offerTermsResult.ok) {
      throw new Error(`Given step must create immutable offer terms: ${this.offerTermsResult.error.code}`);
    }
    const [selectionRequests, termsRequests] = await Promise.all([
      this.wyatt.modules.workflow.requestApproval(this.recruiterContext, {
        action: 'recruiting.selection.approve',
        subjectId: this.selectionDecisionResult.value.id,
      }),
      this.wyatt.modules.workflow.requestApproval(this.recruiterContext, {
        action: 'recruiting.offer.terms.approve',
        subjectId: this.offerTermsResult.value.id,
      }),
    ]);
    if (!selectionRequests.ok || !termsRequests.ok
      || selectionRequests.value.length !== 1 || termsRequests.value.length !== 1) {
      throw new Error('Given step must create one approval request for each configured approval requirement');
    }
    const approverContext: ExecutionContext = {
      ...this.hiringManagerContext,
      principal: {
        ...this.hiringManagerContext.principal,
        permissions: ['workflow.approval.decide'],
      },
    };
    const decisions = await Promise.all([
      this.wyatt.modules.workflow.decideApprovalRequest(approverContext, {
        requestId: selectionRequests.value[0]!.requestId,
        decision: 'approved',
        reason: 'Hiring manager approved the final selection',
      }),
      this.wyatt.modules.workflow.decideApprovalRequest(approverContext, {
        requestId: termsRequests.value[0]!.requestId,
        decision: 'approved',
        reason: 'Hiring manager approved the offer terms',
      }),
    ]);
    if (decisions.some((result) => !result.ok)) {
      throw new Error(`Given step must record the assigned approver decision for both requests: ${decisions.map((result) => result.ok ? 'approved' : result.error.code).join(', ')}`);
    }
  }

  async sendApprovedOffer(): Promise<void> {
    if (!this.wyatt || !this.recruiterContext || !this.offerTermsResult?.ok) {
      throw new Error('Given step must establish approved offer terms before sending');
    }
    this.offerResponseStatusResult = await this.wyatt.modules.recruiting.sendOffer(
      this.recruiterContext,
      { offerTermsId: this.offerTermsResult.value.id },
    );
    if (!this.offerResponseStatusResult.ok) return;
    const delivered = await this.runOfferEmailWorker();
    if (!delivered) throw new Error('When step must deliver the offer link through the configured email provider');
    this.offerRespondId = delivered.offerId;
    this.offerRespondToken = delivered.token;
  }

  async candidateReviewsAndResponds(): Promise<void> {
    if (!this.wyatt || !this.recruiterContext || !this.offerRespondId || !this.offerRespondToken) {
      throw new Error('Then step must receive the candidate offer link from delivered email');
    }
    const candidateLinkContext: ExecutionContext = {
      organizationId: this.recruiterContext.organizationId,
      principal: { id: randomUUID() as ExecutionContext['principal']['id'], kind: 'client', permissions: [] },
      now: this.recruiterContext.now,
    };
    this.candidateOfferReviewResult = await this.wyatt.modules.recruiting.reviewCandidateOffer(candidateLinkContext, {
      offerId: this.offerRespondId,
      token: this.offerRespondToken,
    });
    if (!this.candidateOfferReviewResult.ok) return;
    await this.wyatt.modules.recruiting.respondToOffer(candidateLinkContext, {
      offerId: this.offerRespondId,
      token: this.offerRespondToken,
      response: 'accepted',
    });
    this.offerResponseStatusResult = await this.wyatt.modules.recruiting.getOfferResponseStatus(this.recruiterContext, {
      offerId: this.offerRespondId,
    });
  }

  get offerResponseStatus(): Result<OfferResponseStatus> | undefined {
    return this.offerResponseStatusResult;
  }
  get candidateOfferReview(): Result<CandidateOffer> | undefined {
    return this.candidateOfferReviewResult;
  }

  get candidateOfferLink(): string | undefined {
    return this.offerLinkURL;
  }

  async preparePendingClaimHold(): Promise<void> {
    await this.setUpApprovedNeed();
    await this.openRequisition();
    if (!this.wyatt || !this.organizationAdministratorContext || !this.openedResult?.ok) {
      throw new Error('Given step must establish a hiring record and legal-hold authority');
    }
    const legalHoldContext: ExecutionContext = {
      ...this.organizationAdministratorContext,
      principal: {
        ...this.organizationAdministratorContext.principal,
        permissions: [...this.organizationAdministratorContext.principal.permissions, 'recruiting.legal-hold.manage'],
      },
    };
    const hold = await this.wyatt.modules.recruiting.createLegalHold(legalHoldContext, {
      claimId: randomUUID(),
      recordType: 'requisition',
      recordId: this.openedResult.value.id,
    });
    if (!hold.ok) throw new Error(`Given step must place the requisition under a claim hold: ${hold.error.code}`);
    this.heldRequisitionId = this.openedResult.value.id;
  }

  async ordinaryDeletionDateArrives(): Promise<void> {
    const workerUrl = process.env.WORKER_DATABASE_URL;
    const appUrl = process.env.DATABASE_APP_URL;
    if (!this.database || !this.recruiterContext || !this.heldRequisitionId || !workerUrl || !appUrl) {
      throw new Error('When step requires an organization, held record, and worker database');
    }
    const jobId = randomUUID();
    await withOrganization(this.database, this.recruiterContext, async (_transaction, client) => {
      await client.query(
        `INSERT INTO platform.jobs (organization_id,id,name,payload,available_at)
         VALUES ($1,$2,$3,$4::jsonb,now())`,
        [this.recruiterContext!.organizationId, jobId, RECRUITING_RETENTION_PURGE_JOB_NAME, JSON.stringify({ recordType: 'requisition', recordId: this.heldRequisitionId })],
      );
    });
    this.retentionPurgeJobId = jobId;
    const controller = new AbortController();
    const worker = runWorker(workerUrl, appUrl, handlers, controller.signal);
    try {
      const deadline = Date.now() + 5_000;
      while (Date.now() < deadline) {
        const status = await withOrganization(this.database, this.recruiterContext, async (_transaction, client) =>
          client.query<{ completed: boolean; deadLettered: boolean; attempts: number }>(
            `SELECT completed_at IS NOT NULL AS completed,
              dead_lettered_at IS NOT NULL AS "deadLettered", attempts
             FROM platform.jobs WHERE organization_id=$1 AND id=$2`,
            [this.recruiterContext!.organizationId, jobId],
          ),
        );
        const job = status.rows[0];
        if (job?.completed) return;
        if (job?.deadLettered || (job && job.attempts > 0)) {
          throw new Error('When step must process the due recruiting retention job successfully');
        }
        await new Promise<void>((resolve) => setTimeout(resolve, 50));
      }
      throw new Error('When step must complete the due recruiting retention job');
    } finally {
      controller.abort();
      await worker;
    }
  }

  async isHeldRequisitionPreserved(): Promise<boolean> {
    if (!this.database || !this.recruiterContext || !this.heldRequisitionId || !this.retentionPurgeJobId) return false;
    const result = await withOrganization(this.database, this.recruiterContext, async (_transaction, client) =>
      client.query('SELECT 1 FROM recruiting.requisitions WHERE organization_id=$1 AND id=$2', [
        this.recruiterContext!.organizationId,
        this.heldRequisitionId,
      ]),
    );
    return result.rowCount === 1;
  }

  private async runOfferEmailWorker(): Promise<{ readonly offerId: string; readonly token: string } | undefined> {
    const workerUrl = process.env.WORKER_DATABASE_URL;
    const appUrl = process.env.DATABASE_APP_URL;
    const mailboxURL = process.env.MAILPIT_API_URL;
    if (!workerUrl || !appUrl || !mailboxURL) {
      throw new Error('WORKER_DATABASE_URL, DATABASE_APP_URL, and MAILPIT_API_URL are required for offer delivery');
    }
    const controller = new AbortController();
    const worker = runWorker(workerUrl, appUrl, handlers, controller.signal);
    try {
      const searchURL = new URL('/api/v1/search', mailboxURL);
      searchURL.searchParams.set('query', 'to:jordan.lee@example.test');
      const deadline = Date.now() + 8_000;
      while (Date.now() < deadline) {
        const response = await fetch(searchURL);
        if (!response.ok) throw new Error(`Mailpit could not search for offer email (${response.status})`);
        const search = await response.json() as { messages?: readonly { ID?: string }[] };
        const messageId = search.messages?.[0]?.ID;
        if (messageId) {
          const messageResponse = await fetch(new URL(`/api/v1/message/${encodeURIComponent(messageId)}`, mailboxURL));
          if (!messageResponse.ok) throw new Error(`Mailpit could not read offer email (${messageResponse.status})`);
          const message = await messageResponse.json() as { HTML?: string; Text?: string };
          const link = `${message.Text ?? ''}\n${message.HTML ?? ''}`.match(/https?:\/\/[^\s"'<>]+/)?.[0];
          if (!link) throw new Error('Delivered offer email must contain the secure candidate link');
          const url = new URL(link.replace(/&amp;/g, '&'));
          const offerId = url.searchParams.get('offer');
          const token = url.searchParams.get('token');
          if (!offerId || !token) throw new Error('Delivered offer link must contain offer and response token');
          this.offerLinkURL = url.toString();
          controller.abort();
          await worker;
          await this.assertOfferOutboxSecretWasScrubbed(offerId);
          return { offerId, token };
        }
        await new Promise<void>((resolve) => setTimeout(resolve, 100));
      }
      return undefined;
    } finally {
      controller.abort();
      await worker;
    }
  }

  private async assertOfferOutboxSecretWasScrubbed(offerId: string): Promise<void> {
    if (!this.database || !this.recruiterContext) throw new Error('Offer delivery must have an organization database');
    const payloadStatus = await withOrganization(this.database, this.recruiterContext, async (_transaction, client) => {
      const result = await client.query<{ tokenPresent: boolean; destinationEmailPresent: boolean }>(
        `SELECT payload ? 'token' AS "tokenPresent",
          payload ? 'destinationEmail' AS "destinationEmailPresent"
         FROM platform.outbox WHERE organization_id=$1 AND aggregate_id=$2 AND event_type=$3`,
        [this.recruiterContext!.organizationId, offerId, 'recruiting.offer-sent.v1'],
      );
      return result.rows[0];
    });
    if (!payloadStatus) throw new Error('Delivered offer event must remain in the outbox after delivery');
    if (payloadStatus.tokenPresent || payloadStatus.destinationEmailPresent) {
      throw new Error('Delivered offer email token and destination must be scrubbed from the outbox payload');
    }
  }

  private async removeOfferMessages(): Promise<void> {
    const mailboxURL = process.env.MAILPIT_API_URL;
    if (!mailboxURL) throw new Error('MAILPIT_API_URL is required for offer delivery');
    const searchURL = new URL('/api/v1/search', mailboxURL);
    searchURL.searchParams.set('query', 'to:jordan.lee@example.test');
    const response = await fetch(searchURL, { method: 'DELETE' });
    if (!response.ok) throw new Error(`Mailpit could not clean up offer messages (${response.status})`);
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
      if (process.env.MAILPIT_API_URL) await this.removeOfferMessages();
    }
  }
}
