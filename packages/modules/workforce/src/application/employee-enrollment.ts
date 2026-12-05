import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import { isDateOnly } from '../domain/employee-profile-status.ts';

export interface EnrollmentOption {
  readonly code: string;
  readonly label: string;
  readonly coverageDescription: string;
}

export interface EnrollmentPlanTerms {
  readonly planName: string;
  readonly planDocumentReference: string;
  readonly eligibilityTerms: string;
  readonly options: readonly EnrollmentOption[];
  readonly opensOn: string;
  readonly electionDeadline: string;
}

export interface PublishEmployeeEnrollmentInput extends EnrollmentPlanTerms {
  readonly employeeProfileId: string;
}

export interface EmployeeEnrollment extends EnrollmentPlanTerms {
  readonly enrollmentId: string;
}

export interface EmployeeEnrollmentRepository {
  publish(context: ExecutionContext, input: PublishEmployeeEnrollmentInput): Promise<string | undefined>;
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

  if (typeof employeeProfileId !== 'string' || !UUID.test(employeeProfileId)
    || typeof opensOn !== 'string' || !isDateOnly(opensOn) || opensOn.startsWith('0000')
    || typeof electionDeadline !== 'string' || !isDateOnly(electionDeadline) || electionDeadline < opensOn
    || !planName || !planDocumentReference || !eligibilityTerms || !options) return err({ code: 'invalid_input' });

  const enrollmentId = await repository.publish(context, {
    employeeProfileId, opensOn, electionDeadline, planName, planDocumentReference, eligibilityTerms, options,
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
