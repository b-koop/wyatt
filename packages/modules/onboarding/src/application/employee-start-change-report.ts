import { err, ok, type ExecutionContext } from '@wyatt/kernel';
import { isCalendarDate } from './start-contractor-onboarding.ts';

export type ReportEmployeeStartChangeInput = { reportId: string; previousStart: string; reportedStart: string };
export type EmployeeStartChangeReport = ReportEmployeeStartChangeInput & {
  status: 'received';
  receivedAt: Date;
  responsiblePrincipalId: string;
};
export type AssignedEmployeeStartChangeReport = EmployeeStartChangeReport & { employeePrincipalId: string };

export interface EmployeeStartChangeReportRepository {
  submit(context: ExecutionContext, input: ReportEmployeeStartChangeInput): Promise<void>;
  readOwn(context: ExecutionContext, reportId: string): Promise<EmployeeStartChangeReport | undefined>;
  listAssigned(context: ExecutionContext): Promise<readonly AssignedEmployeeStartChangeReport[]>;
}

function readReportId(input: unknown) {
  const id = input && typeof input === 'object' && 'reportId' in input ? input.reportId : undefined;
  return typeof id === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id) ? id : undefined;
}

export async function reportOwnEmployeeStartChange(
  context: ExecutionContext, input: unknown, repository: EmployeeStartChangeReportRepository,
) {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const reportId = readReportId(input);
  const { previousStart, reportedStart } = (input ?? {}) as Record<string, unknown>;
  if (!reportId || typeof previousStart !== 'string' || !isCalendarDate(previousStart)
    || typeof reportedStart !== 'string' || !isCalendarDate(reportedStart) || previousStart === reportedStart) {
    return err({ code: 'invalid_input' });
  }
  await repository.submit(context, { reportId, previousStart, reportedStart });
  const report = await repository.readOwn(context, reportId);
  return report?.previousStart === previousStart && report.reportedStart === reportedStart ? ok(report) : err({ code: 'conflict' });
}

export async function getOwnEmployeeStartChangeReport(
  context: ExecutionContext, input: unknown, repository: EmployeeStartChangeReportRepository,
) {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const reportId = readReportId(input);
  if (!reportId) return err({ code: 'invalid_input' });
  const report = await repository.readOwn(context, reportId);
  return report ? ok(report) : err({ code: 'not_found' });
}

export async function listAssignedEmployeeStartChangeReports(
  context: ExecutionContext, repository: EmployeeStartChangeReportRepository,
) {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('onboarding.employee.prepare')) {
    return err({ code: 'forbidden' });
  }
  return ok(await repository.listAssigned(context));
}
