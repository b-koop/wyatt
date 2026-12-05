import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import { isDateOnly } from '../domain/employee-profile-status.ts';

export interface EnrollmentOption {
  readonly code: string;
  readonly label: string;
  readonly coverageDescription: string;
}

export interface ElectionTerms {
  readonly effectiveOn: string;
  readonly confirmationRequired: boolean;
  readonly lateElectionPolicy?: 'closed' | 'exception_review';
}

export interface EnrollmentPlanTerms {
  readonly planName: string;
  readonly planDocumentReference: string;
  readonly eligibilityTerms: string;
  readonly options: readonly EnrollmentOption[];
  readonly opensOn: string;
  readonly electionDeadline: string;
  readonly electionTerms?: ElectionTerms;
}

export interface PublishEmployeeEnrollmentInput extends EnrollmentPlanTerms {
  readonly employeeProfileId: string;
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

export interface EmployeeEnrollmentRepository {
  publish(context: ExecutionContext, input: PublishEmployeeEnrollmentInput): Promise<string | undefined>;
  elect(context: ExecutionContext, input: SubmitEmployeeEnrollmentElectionInput): Promise<EmployeeEnrollmentElection | undefined>;
  findOwnElection(context: ExecutionContext, electionId: string): Promise<EmployeeEnrollmentElection | undefined>;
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
    if (!code || !label || !coverageDescription || options.has(code)) return undefined;
    options.set(code, { code, label, coverageDescription });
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
  const { employeeProfileId, opensOn, electionDeadline } = values;
  const planName = readText(values.planName);
  const planDocumentReference = readText(values.planDocumentReference);
  const eligibilityTerms = readText(values.eligibilityTerms);
  const options = readOptions(values.options);
  const electionTerms = readElectionTerms(values.electionTerms);

  if (typeof employeeProfileId !== 'string' || !UUID.test(employeeProfileId)
    || typeof opensOn !== 'string' || !isDateOnly(opensOn) || opensOn.startsWith('0000')
    || typeof electionDeadline !== 'string' || !isDateOnly(electionDeadline) || electionDeadline < opensOn
    || (values.electionTerms !== undefined && !electionTerms)
    || !planName || !planDocumentReference || !eligibilityTerms || !options) return err({ code: 'invalid_input' });

  const enrollmentId = await repository.publish(context, {
    employeeProfileId, opensOn, electionDeadline, planName, planDocumentReference, eligibilityTerms, options, electionTerms,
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
