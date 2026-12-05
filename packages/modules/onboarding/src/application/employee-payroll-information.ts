import { err, ok, type ExecutionContext } from '@wyatt/kernel';

export type RequestEmployeePayrollInformationInput = { employeePrincipalId: string };
export type SubmitEmployeePayrollInformationInput = { submissionReference: string };
export type EmployeePayrollInformationStatus =
  | { status: 'requested' }
  | { status: 'received'; receivedAt: Date };

export interface EmployeePayrollInformationRepository {
  request(context: ExecutionContext, employeePrincipalId: string): Promise<boolean>;
  submit(context: ExecutionContext, reference: string): Promise<Date | undefined>;
  read(context: ExecutionContext): Promise<{ receivedAt: Date | null } | undefined>;
}

export async function requestEmployeePayrollInformation(
  context: ExecutionContext, input: unknown, repository: EmployeePayrollInformationRepository,
) {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('onboarding.employee.payroll.request')) {
    return err({ code: 'forbidden' });
  }
  const id = input && typeof input === 'object' && 'employeePrincipalId' in input ? input.employeePrincipalId : undefined;
  if (typeof id !== 'string' || !id.trim() || id.length > 200 || id.includes('\0')) return err({ code: 'invalid_input' });
  return await repository.request(context, id) ? ok(true as const) : err({ code: 'not_found' });
}

export async function submitOwnEmployeePayrollInformation(
  context: ExecutionContext, input: unknown, repository: EmployeePayrollInformationRepository,
) {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const reference = input && typeof input === 'object' && 'submissionReference' in input ? input.submissionReference : undefined;
  if (typeof reference !== 'string' || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(reference)) {
    return err({ code: 'invalid_input' });
  }
  const receivedAt = await repository.submit(context, reference);
  return receivedAt ? ok({ status: 'received' as const, receivedAt }) : err({ code: 'not_found' });
}

export async function getOwnEmployeePayrollInformationStatus(
  context: ExecutionContext, repository: EmployeePayrollInformationRepository,
) {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const record = await repository.read(context);
  if (!record) return err({ code: 'not_found' });
  return ok<EmployeePayrollInformationStatus>(record.receivedAt
    ? { status: 'received', receivedAt: record.receivedAt }
    : { status: 'requested' });
}
