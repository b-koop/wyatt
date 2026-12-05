import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';

export type OccupationStaffingReport = {
  period: { kind: 'snapshot'; asOf: Date };
  source: 'employee_profiles';
  measures: readonly { occupation: string; employeeProfileCount: number }[];
};

export interface OccupationStaffingReportReader {
  countByOccupation(context: ExecutionContext): Promise<OccupationStaffingReport['measures']>;
}

export async function prepareOccupationStaffingReport(
  context: ExecutionContext, reader: OccupationStaffingReportReader,
): Promise<Result<OccupationStaffingReport>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.staffing_report.prepare')) {
    return err({ code: 'forbidden' });
  }
  return ok({
    period: { kind: 'snapshot', asOf: context.now },
    source: 'employee_profiles',
    measures: await reader.countByOccupation(context),
  });
}
