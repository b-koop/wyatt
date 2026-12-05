import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';

const staffingMeasures = ['employee_profile_count', 'recorded_position_count'] as const;
export type StaffingMeasure = typeof staffingMeasures[number];
export type PrepareStaffingReportInput = { purpose: 'staffing_inventory'; measures: readonly string[] };
export type StaffingReport = {
  purpose: 'staffing_inventory';
  purposeDescription: string;
  measures: readonly { measure: StaffingMeasure; count: number }[];
};

export interface StaffingReportReader {
  count(context: ExecutionContext, measure: StaffingMeasure): Promise<number>;
}

function isStaffingMeasure(value: string): value is StaffingMeasure {
  return staffingMeasures.some(measure => measure === value);
}

export async function prepareStaffingReport(
  context: ExecutionContext, input: unknown, reader: StaffingReportReader,
): Promise<Result<StaffingReport>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.staffing_report.prepare')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { purpose, measures } = input as Record<string, unknown>;
  if (purpose !== 'staffing_inventory' || !Array.isArray(measures) || measures.length === 0 || measures.length > 50
    || Array.from(measures).some(measure => typeof measure !== 'string' || !measure.trim())) return err({ code: 'invalid_input' });
  const selected = [...new Set<string>(measures)].filter(isStaffingMeasure);
  if (selected.length === 0) return err({ code: 'invalid_input' });

  const counts: { measure: StaffingMeasure; count: number }[] = [];
  for (const measure of selected) {
    counts.push({ measure, count: await reader.count(context, measure) });
  }
  return ok({
    purpose,
    purposeDescription: 'Compare the number of employee profiles and recorded positions for staffing planning.',
    measures: counts,
  });
}
