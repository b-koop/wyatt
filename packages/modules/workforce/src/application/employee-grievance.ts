import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';

export type SubmitEmployeeGrievanceInput = {
  readonly contactPrincipalId: string;
  readonly description: string;
  readonly evidence?: string;
};

type GrievanceIntake = { description: string; evidence: string | null };
export type EmployeeGrievanceForAssessment = GrievanceIntake & { readonly status: 'awaiting_assessment' };

export interface EmployeeGrievanceRepository {
  submit(context: ExecutionContext, input: SubmitEmployeeGrievanceInput): Promise<string | undefined>;
  findForAssessment(context: ExecutionContext, id: string): Promise<GrievanceIntake | undefined>;
}

const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function readText(value: unknown): string | undefined {
  if (typeof value !== 'string' || value.length > 4000 || value.includes('\0')) return undefined;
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
  const grievance = await repository.findForAssessment(context, id);
  return grievance ? ok({ ...grievance, status: 'awaiting_assessment' }) : err({ code: 'not_found' });
}
