import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';

export type SubmitEmployeeGrievanceInput = {
  readonly contactPrincipalId: string;
  readonly description: string;
  readonly evidence?: string;
};

type GrievanceDecision = 'upheld' | 'partially_upheld' | 'not_upheld';

export type RecordEmployeeGrievanceOutcomeInput = {
  readonly grievanceId: string;
  readonly decision: GrievanceDecision;
  readonly appealRoute?: string;
  readonly privateSanction?: string;
};

export type SubmitEmployeeGrievanceAppealInput = {
  readonly grievanceId: string;
  readonly grounds: string;
  readonly newEvidence?: string;
};

export type AssignEmployeeGrievanceAppealInput = { readonly grievanceId: string; readonly reviewerPrincipalId: string };

export type EmployeeGrievanceAppealForReview = {
  readonly grievanceId: string;
  readonly grounds: string;
  readonly newEvidence: string | null;
  readonly originalDecision: GrievanceDecision;
};

export type EmployeeGrievanceOutcome = {
  readonly decision: GrievanceDecision;
  readonly appealRoute: string | null;
  readonly publishedAt: Date;
};

export type EmployeeGrievanceForAssessment = {
  readonly description: string;
  readonly evidence: string | null;
  readonly status: 'awaiting_assessment' | 'outcome_recorded' | 'outcome_published';
  readonly privateSanction?: string;
};

export interface EmployeeGrievanceRepository {
  submit(context: ExecutionContext, input: SubmitEmployeeGrievanceInput): Promise<string | undefined>;
  findForAssessment(context: ExecutionContext, id: string, canReadSanction: boolean): Promise<EmployeeGrievanceForAssessment | undefined>;
  submitAppeal(context: ExecutionContext, input: SubmitEmployeeGrievanceAppealInput): Promise<boolean>;
  assignAppeal(context: ExecutionContext, input: AssignEmployeeGrievanceAppealInput): Promise<boolean>;
  findAppealForReview(context: ExecutionContext, grievanceId: string): Promise<EmployeeGrievanceAppealForReview | undefined>;
  recordOutcome(context: ExecutionContext, input: RecordEmployeeGrievanceOutcomeInput): Promise<boolean>;
  publishOutcome(context: ExecutionContext, id: string): Promise<boolean>;
  findOwnOutcome(context: ExecutionContext, id: string): Promise<EmployeeGrievanceOutcome | undefined>;
}

const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function readText(value: unknown, maxLength = 4000): string | undefined {
  if (typeof value !== 'string' || value.length > maxLength || value.includes('\0')) return undefined;
  return value.trim() || undefined;
}

export async function submitEmployeeGrievance(
  context: ExecutionContext, input: unknown, repository: EmployeeGrievanceRepository,
): Promise<Result<string>> {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { contactPrincipalId, description: rawDescription, evidence: rawEvidence } = input as Record<string, unknown>;
  const description = readText(rawDescription);
  const evidence = readText(rawEvidence);
  if (typeof contactPrincipalId !== 'string' || !UUID.test(contactPrincipalId) || !description ||
    (rawEvidence !== undefined && !evidence)) return err({ code: 'invalid_input' });
  const contact = contactPrincipalId.toLowerCase();
  if (context.principal.id.toLowerCase() === contact) return err({ code: 'conflict' });
  const id = await repository.submit(context, { contactPrincipalId: contact, description, evidence });
  return id ? ok(id) : err({ code: 'not_found' });
}

export async function getEmployeeGrievanceForAssessment(
  context: ExecutionContext, input: unknown, repository: EmployeeGrievanceRepository,
): Promise<Result<EmployeeGrievanceForAssessment>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.employee_grievance.assess')) {
    return err({ code: 'forbidden' });
  }
  const id = input && typeof input === 'object' && 'grievanceId' in input ? input.grievanceId : undefined;
  if (typeof id !== 'string' || !UUID.test(id)) return err({ code: 'invalid_input' });
  const grievance = await repository.findForAssessment(context, id,
    context.principal.permissions.includes('workforce.employee_grievance.outcome.private.read'));
  return grievance ? ok(grievance) : err({ code: 'not_found' });
}

export async function recordEmployeeGrievanceOutcome(context: ExecutionContext, input: unknown, repository: EmployeeGrievanceRepository): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.employee_grievance.outcome.manage')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { grievanceId, decision, appealRoute: route, privateSanction: sanction } = input as Record<string, unknown>;
  const appealRoute = readText(route, 2000);
  const privateSanction = readText(sanction);
  if (typeof grievanceId !== 'string' || !UUID.test(grievanceId) ||
    (decision !== 'upheld' && decision !== 'partially_upheld' && decision !== 'not_upheld') ||
    (route !== undefined && !appealRoute) || (sanction !== undefined && !privateSanction)) return err({ code: 'invalid_input' });
  return await repository.recordOutcome(context, { grievanceId, decision, appealRoute, privateSanction }) ? ok(true) : err({ code: 'conflict' });
}

export async function publishEmployeeGrievanceOutcome(context: ExecutionContext, input: unknown, repository: EmployeeGrievanceRepository): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.employee_grievance.outcome.manage')) {
    return err({ code: 'forbidden' });
  }
  const id = input && typeof input === 'object' && 'grievanceId' in input ? input.grievanceId : undefined;
  if (typeof id !== 'string' || !UUID.test(id)) return err({ code: 'invalid_input' });
  return await repository.publishOutcome(context, id) ? ok(true) : err({ code: 'not_found' });
}

export async function getOwnEmployeeGrievanceOutcome(context: ExecutionContext, input: unknown, repository: EmployeeGrievanceRepository): Promise<Result<EmployeeGrievanceOutcome>> {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const id = input && typeof input === 'object' && 'grievanceId' in input ? input.grievanceId : undefined;
  if (typeof id !== 'string' || !UUID.test(id)) return err({ code: 'invalid_input' });
  const outcome = await repository.findOwnOutcome(context, id);
  return outcome ? ok(outcome) : err({ code: 'not_found' });
}

export async function submitEmployeeGrievanceAppeal(context: ExecutionContext, input: unknown, repository: EmployeeGrievanceRepository): Promise<Result<true>> {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { grievanceId, grounds: rawGrounds, newEvidence: rawEvidence } = input as Record<string, unknown>;
  const grounds = readText(rawGrounds);
  const newEvidence = readText(rawEvidence);
  if (typeof grievanceId !== 'string' || !UUID.test(grievanceId) || !grounds || (rawEvidence !== undefined && !newEvidence)) {
    return err({ code: 'invalid_input' });
  }
  return await repository.submitAppeal(context, { grievanceId, grounds, newEvidence }) ? ok(true) : err({ code: 'conflict' });
}

export async function assignEmployeeGrievanceAppeal(context: ExecutionContext, input: unknown, repository: EmployeeGrievanceRepository): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.employee_grievance.appeal.assign')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { grievanceId, reviewerPrincipalId } = input as Record<string, unknown>;
  if (typeof grievanceId !== 'string' || !UUID.test(grievanceId) || typeof reviewerPrincipalId !== 'string' || !UUID.test(reviewerPrincipalId)) {
    return err({ code: 'invalid_input' });
  }
  return await repository.assignAppeal(context, { grievanceId, reviewerPrincipalId: reviewerPrincipalId.toLowerCase() })
    ? ok(true) : err({ code: 'conflict' });
}

export async function getEmployeeGrievanceAppealForReview(context: ExecutionContext, input: unknown, repository: EmployeeGrievanceRepository): Promise<Result<EmployeeGrievanceAppealForReview>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.employee_grievance.appeal.review')) {
    return err({ code: 'forbidden' });
  }
  const id = input && typeof input === 'object' && 'grievanceId' in input ? input.grievanceId : undefined;
  if (typeof id !== 'string' || !UUID.test(id)) return err({ code: 'invalid_input' });
  const appeal = await repository.findAppealForReview(context, id);
  return appeal ? ok(appeal) : err({ code: 'not_found' });
}
