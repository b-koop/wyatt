import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import { isDateOnly } from '../domain/employee-profile-status.ts';

export interface EnrollmentOption {
  readonly code: string;
  readonly label: string;
  readonly coverageDescription: string;
  readonly dependentEvidenceRequirement?: string;
}

export interface ElectionTerms {
  readonly effectiveOn: string;
  readonly confirmationRequired: boolean;
  readonly lateElectionPolicy?: 'closed' | 'exception_review';
}

export interface LifeEventRule {
  readonly eventCode: string;
  readonly reportingWindowDays: number;
  readonly evidenceRequirements: readonly string[];
}

export interface EnrollmentPlanTerms {
  readonly planName: string;
  readonly planDocumentReference: string;
  readonly eligibilityTerms: string;
  readonly options: readonly EnrollmentOption[];
  readonly opensOn: string;
  readonly electionDeadline: string;
  readonly electionTerms?: ElectionTerms;
  readonly lifeEventRules?: readonly LifeEventRule[];
}

export interface PublishEmployeeEnrollmentInput extends EnrollmentPlanTerms {
  readonly employeeProfileId: string;
  readonly amendsEnrollmentId?: string;
}

export interface EmployeeEnrollment extends EnrollmentPlanTerms {
  readonly enrollmentId: string;
}

export interface SubmitEmployeeEnrollmentElectionInput {
  readonly enrollmentId: string;
  readonly optionCode: string;
}

export interface EmployeeEnrollmentElection extends SubmitEmployeeEnrollmentElectionInput {
  readonly electionId: string;
  readonly effectiveOn: string;
  readonly submittedAt: Date;
  readonly status: 'recorded' | 'pending_confirmation';
}

export interface ReportEmployeeEnrollmentLifeEventInput {
  readonly enrollmentId: string;
  readonly eventCode: string;
  readonly occurredOn: string;
}

export interface EmployeeEnrollmentLifeEventReport extends ReportEmployeeEnrollmentLifeEventInput {
  readonly reportId: string;
  readonly reportingDeadline: string;
  readonly evidenceRequirements: readonly string[];
  readonly status: 'pending_eligibility_review';
  readonly reviewBasis: 'plan_and_applicable_law';
}

export interface RequestEmployeeEnrollmentElectionCorrectionInput {
  readonly electionId: string;
  readonly requiredInformation: string;
  readonly responseDeadline?: string;
}

export interface EmployeeEnrollmentElectionCorrectionView {
  readonly originalElection: EmployeeEnrollmentElection;
  readonly correction?: {
    readonly status: 'correction_requested';
    readonly requiredInformation: string;
    readonly responseDeadline?: string;
  };
}

export interface IssueEmployeeEnrollmentDeadlineNoticeInput {
  readonly enrollmentId: string;
  readonly contactPath: string;
  readonly employerInstructions: string;
}

export interface EmployeeEnrollmentDeadlineNotice {
  readonly enrollmentId: string;
  readonly planRules: EnrollmentPlanTerms;
  readonly employerWorkflow: {
    readonly contactPath: string;
    readonly instructions: string;
  };
  readonly issuedAt: Date;
}

export interface EmployeeEnrollmentRepository {
  publish(context: ExecutionContext, input: PublishEmployeeEnrollmentInput): Promise<string | undefined>;
  elect(context: ExecutionContext, input: SubmitEmployeeEnrollmentElectionInput): Promise<EmployeeEnrollmentElection | undefined>;
  requestElectionCorrection(context: ExecutionContext, input: RequestEmployeeEnrollmentElectionCorrectionInput): Promise<boolean>;
  findOwnElectionCorrection(context: ExecutionContext, electionId: string): Promise<EmployeeEnrollmentElectionCorrectionView | undefined>;
  findOwnElection(context: ExecutionContext, electionId: string): Promise<EmployeeEnrollmentElection | undefined>;
  reportLifeEvent(context: ExecutionContext, input: ReportEmployeeEnrollmentLifeEventInput): Promise<EmployeeEnrollmentLifeEventReport | undefined>;
  findOwnLifeEvent(context: ExecutionContext, reportId: string): Promise<EmployeeEnrollmentLifeEventReport | undefined>;
  issueDeadlineNotice(context: ExecutionContext, input: IssueEmployeeEnrollmentDeadlineNoticeInput): Promise<boolean>;
  findOwnDeadlineNotice(context: ExecutionContext, enrollmentId: string): Promise<{
    contactPath: string; instructions: string; issuedAt: Date;
  } | undefined>;
  findOwn(context: ExecutionContext, enrollmentId: string): Promise<EmployeeEnrollment | undefined>;
}

const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function readText(value: unknown): string | undefined {
  if (typeof value !== 'string' || !value.trim() || value.length > 2000 || value.includes('\0')) return undefined;
  return value.trim();
}

function readOptions(value: unknown): EnrollmentOption[] | undefined {
  if (!Array.isArray(value) || value.length < 1 || value.length > 50) return undefined;
  const options = new Map<string, EnrollmentOption>();
  for (const option of value) {
    if (!option || typeof option !== 'object') return undefined;
    const code = readText(option.code);
    const label = readText(option.label);
    const coverageDescription = readText(option.coverageDescription);
    const dependentEvidenceRequirement = readText(option.dependentEvidenceRequirement);
    if (!code || !label || !coverageDescription || options.has(code)
      || (option.dependentEvidenceRequirement !== undefined && !dependentEvidenceRequirement)) return undefined;
    options.set(code, {
      code, label, coverageDescription, ...(dependentEvidenceRequirement ? { dependentEvidenceRequirement } : {}),
    });
  }
  return [...options.values()];
}

function readElectionTerms(input: unknown): ElectionTerms | undefined {
  if (!input || typeof input !== 'object') return undefined;
  const { effectiveOn, confirmationRequired, lateElectionPolicy } = input as Record<string, unknown>;
  if (typeof effectiveOn !== 'string' || !isDateOnly(effectiveOn) || effectiveOn.startsWith('0000')
    || typeof confirmationRequired !== 'boolean'
    || (lateElectionPolicy !== undefined && lateElectionPolicy !== 'closed' && lateElectionPolicy !== 'exception_review')) return undefined;
  return {
    effectiveOn, confirmationRequired,
    ...(lateElectionPolicy === undefined ? {} : { lateElectionPolicy }),
  };
}

function readLifeEventRules(input: unknown): LifeEventRule[] | undefined {
  if (!Array.isArray(input) || input.length > 50) return undefined;
  const rules = new Map<string, LifeEventRule>();
  for (const rule of input) {
    if (!rule || typeof rule !== 'object') return undefined;
    const eventCode = readText(rule.eventCode);
    const { reportingWindowDays, evidenceRequirements } = rule as Record<string, unknown>;
    if (!eventCode || rules.has(eventCode) || typeof reportingWindowDays !== 'number'
      || !Number.isInteger(reportingWindowDays) || reportingWindowDays < 0 || reportingWindowDays > 3660
      || !Array.isArray(evidenceRequirements) || evidenceRequirements.length > 50) return undefined;
    const evidence = evidenceRequirements.map(readText);
    if (!evidence.every((item): item is string => item !== undefined)) return undefined;
    rules.set(eventCode, { eventCode, reportingWindowDays, evidenceRequirements: evidence });
  }
  return [...rules.values()];
}

export async function publishEmployeeEnrollment(
  context: ExecutionContext,
  input: unknown,
  repository: EmployeeEnrollmentRepository,
): Promise<Result<string>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.employee_enrollment.publish')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const values = input as Record<string, unknown>;
  const { employeeProfileId, opensOn, electionDeadline, amendsEnrollmentId } = values;
  if (amendsEnrollmentId !== undefined) {
    if (!context.principal.permissions.includes('workforce.employee_enrollment.amend_plan_terms')) {
      return err({ code: 'forbidden' });
    }
    if (typeof amendsEnrollmentId !== 'string' || !UUID.test(amendsEnrollmentId)) {
      return err({ code: 'invalid_input' });
    }
  }
  const planName = readText(values.planName);
  const planDocumentReference = readText(values.planDocumentReference);
  const eligibilityTerms = readText(values.eligibilityTerms);
  const options = readOptions(values.options);
  const electionTerms = readElectionTerms(values.electionTerms);
  const lifeEventRules = readLifeEventRules(values.lifeEventRules);

  if (typeof employeeProfileId !== 'string' || !UUID.test(employeeProfileId)
    || typeof opensOn !== 'string' || !isDateOnly(opensOn) || opensOn.startsWith('0000')
    || typeof electionDeadline !== 'string' || !isDateOnly(electionDeadline) || electionDeadline < opensOn
    || (values.electionTerms !== undefined && !electionTerms)
    || (values.lifeEventRules !== undefined && !lifeEventRules)
    || !planName || !planDocumentReference || !eligibilityTerms || !options) return err({ code: 'invalid_input' });

  const enrollmentId = await repository.publish(context, {
    employeeProfileId, opensOn, electionDeadline, planName, planDocumentReference, eligibilityTerms, options, electionTerms, lifeEventRules, amendsEnrollmentId,
  });
  return enrollmentId ? ok(enrollmentId) : err({ code: 'not_found' });
}

export async function getOwnEmployeeEnrollment(
  context: ExecutionContext,
  input: unknown,
  repository: EmployeeEnrollmentRepository,
): Promise<Result<EmployeeEnrollment>> {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const id = input && typeof input === 'object' && 'enrollmentId' in input ? input.enrollmentId : undefined;
  if (typeof id !== 'string' || !UUID.test(id)) return err({ code: 'invalid_input' });
  const enrollment = await repository.findOwn(context, id);
  return enrollment ? ok(enrollment) : err({ code: 'not_found' });
}

export async function submitEmployeeEnrollmentElection(
  context: ExecutionContext,
  input: unknown,
  repository: EmployeeEnrollmentRepository,
): Promise<Result<EmployeeEnrollmentElection>> {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const values = input as Record<string, unknown>;
  const enrollmentId = values.enrollmentId;
  const optionCode = readText(values.optionCode);
  if (typeof enrollmentId !== 'string' || !UUID.test(enrollmentId) || !optionCode) {
    return err({ code: 'invalid_input' });
  }
  const election = await repository.elect(context, { enrollmentId, optionCode });
  if (election) return ok(election);

  const enrollment = await repository.findOwn(context, enrollmentId);
  if (enrollment?.electionTerms && context.now.toISOString().slice(0, 10) > enrollment.electionDeadline) {
    const exceptionReview = enrollment.electionTerms.lateElectionPolicy === 'exception_review';
    return err({
      code: 'conflict',
      details: {
        reason: 'deadline_passed',
        electionDeadline: enrollment.electionDeadline,
        availability: exceptionReview ? 'authorized_exception_review_required' : 'unavailable',
        ...(exceptionReview ? { nextAction: 'contact_plan_administrator' } : {}),
      },
    });
  }
  return err({ code: 'conflict' });
}

export async function getOwnEmployeeEnrollmentElection(
  context: ExecutionContext,
  input: unknown,
  repository: EmployeeEnrollmentRepository,
): Promise<Result<EmployeeEnrollmentElection>> {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const id = input && typeof input === 'object' && 'electionId' in input ? input.electionId : undefined;
  if (typeof id !== 'string' || !UUID.test(id)) return err({ code: 'invalid_input' });
  const election = await repository.findOwnElection(context, id);
  return election ? ok(election) : err({ code: 'not_found' });
}

export async function reportEmployeeEnrollmentLifeEvent(
  context: ExecutionContext,
  input: unknown,
  repository: EmployeeEnrollmentRepository,
): Promise<Result<EmployeeEnrollmentLifeEventReport>> {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { enrollmentId, occurredOn, eventCode: value } = input as Record<string, unknown>;
  const eventCode = readText(value);
  if (typeof enrollmentId !== 'string' || !UUID.test(enrollmentId) || !eventCode
    || typeof occurredOn !== 'string' || !isDateOnly(occurredOn) || occurredOn.startsWith('0000')
    || occurredOn > context.now.toISOString().slice(0, 10)) return err({ code: 'invalid_input' });

  const report = await repository.reportLifeEvent(context, { enrollmentId, occurredOn, eventCode });
  return report ? ok(report) : err({ code: 'conflict' });
}

export async function getOwnEmployeeEnrollmentLifeEvent(
  context: ExecutionContext,
  input: unknown,
  repository: EmployeeEnrollmentRepository,
): Promise<Result<EmployeeEnrollmentLifeEventReport>> {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const id = input && typeof input === 'object' && 'reportId' in input ? input.reportId : undefined;
  if (typeof id !== 'string' || !UUID.test(id)) return err({ code: 'invalid_input' });
  const report = await repository.findOwnLifeEvent(context, id);
  return report ? ok(report) : err({ code: 'not_found' });
}

export async function requestEmployeeEnrollmentElectionCorrection(
  context: ExecutionContext,
  input: unknown,
  repository: EmployeeEnrollmentRepository,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.employee_enrollment.correction.request')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { electionId, requiredInformation: value, responseDeadline } = input as Record<string, unknown>;
  const requiredInformation = readText(value);
  if (typeof electionId !== 'string' || !UUID.test(electionId) || !requiredInformation) return err({ code: 'invalid_input' });
  if (responseDeadline !== undefined && (
    typeof responseDeadline !== 'string' || !isDateOnly(responseDeadline) || responseDeadline < context.now.toISOString().slice(0, 10)
  )) return err({ code: 'invalid_input' });

  const requested = await repository.requestElectionCorrection(context, { electionId, requiredInformation, responseDeadline });
  return requested ? ok(true) : err({ code: 'conflict' });
}

export async function getOwnEmployeeEnrollmentElectionCorrection(
  context: ExecutionContext,
  input: unknown,
  repository: EmployeeEnrollmentRepository,
): Promise<Result<EmployeeEnrollmentElectionCorrectionView>> {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const electionId = input && typeof input === 'object' && 'electionId' in input ? input.electionId : undefined;
  if (typeof electionId !== 'string' || !UUID.test(electionId)) return err({ code: 'invalid_input' });
  const election = await repository.findOwnElectionCorrection(context, electionId);
  return election ? ok(election) : err({ code: 'not_found' });
}

export async function issueEmployeeEnrollmentDeadlineNotice(
  context: ExecutionContext,
  input: unknown,
  repository: EmployeeEnrollmentRepository,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.employee_enrollment.notice.issue')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { enrollmentId, contactPath: contact, employerInstructions: instructions } = input as Record<string, unknown>;
  const contactPath = readText(contact);
  const employerInstructions = readText(instructions);
  if (typeof enrollmentId !== 'string' || !UUID.test(enrollmentId) || !contactPath || !employerInstructions) {
    return err({ code: 'invalid_input' });
  }
  const issued = await repository.issueDeadlineNotice(context, { enrollmentId, contactPath, employerInstructions });
  return issued ? ok(true) : err({ code: 'conflict' });
}

export async function getOwnEmployeeEnrollmentDeadlineNotice(
  context: ExecutionContext,
  input: unknown,
  repository: EmployeeEnrollmentRepository,
): Promise<Result<EmployeeEnrollmentDeadlineNotice>> {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const id = input && typeof input === 'object' && 'enrollmentId' in input ? input.enrollmentId : undefined;
  if (typeof id !== 'string' || !UUID.test(id)) return err({ code: 'invalid_input' });

  const notice = await repository.findOwnDeadlineNotice(context, id);
  if (!notice) return err({ code: 'not_found' });
  const enrollment = await repository.findOwn(context, id);
  if (!enrollment) return err({ code: 'not_found' });
  const { enrollmentId, ...planRules } = enrollment;
  const { issuedAt, ...employerWorkflow } = notice;
  return ok({ enrollmentId, planRules, employerWorkflow, issuedAt });
}
