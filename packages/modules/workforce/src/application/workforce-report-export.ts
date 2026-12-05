import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import { buildWorkforceSharingDraft } from './workforce-table-sharing.ts';

type WorkforceExportRow = { department: string; group: string; employeeCount: number };
export type PrepareWorkforceReportExportInput =
  | { audience: 'workforce_planning'; detail?: 'aggregate'; groups: readonly WorkforceExportRow[] }
  | { audience: 'workforce_planning'; detail: 'identifiable'; reportId: string };
type DisclosureControl = 'department_level_only' | 'small_departments_suppressed' | 'total_withheld';

export type WorkforceReportExport = {
  audience: 'workforce_planning';
  status: 'requires_disclosure_review';
  rows: readonly { department: string; employeeCount: number }[];
  total: number | null;
  minimumGroupSize: number;
  controls: readonly DisclosureControl[];
};

function label(value: unknown) {
  return typeof value === 'string' && value.length <= 200 && !value.includes('\0') ? value.trim() || undefined : undefined;
}

function aggregateDepartments(input: unknown) {
  if (!Array.isArray(input) || input.length < 1 || input.length > 1000) return undefined;
  const groups = new Set<string>();
  const departments = new Map<string, number>();
  for (const item of input) {
    if (!item || typeof item !== 'object') return undefined;
    const { department: rawDepartment, group: rawGroup, employeeCount } = item as Record<string, unknown>;
    const department = label(rawDepartment);
    const group = label(rawGroup);
    if (!department || !group || typeof employeeCount !== 'number' || !Number.isSafeInteger(employeeCount) || employeeCount < 0) {
      return undefined;
    }
    const groupKey = JSON.stringify([department, group]);
    if (groups.has(groupKey)) return undefined;
    groups.add(groupKey);
    const count = (departments.get(department) ?? 0) + employeeCount;
    if (!Number.isSafeInteger(count)) return undefined;
    departments.set(department, count);
  }
  return departments;
}

export async function prepareWorkforceReportExport(
  context: ExecutionContext, input: unknown,
): Promise<Result<WorkforceReportExport>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.report.export.planning')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const request = input as Record<string, unknown>;
  if (request.detail === 'identifiable') return err({ code: 'forbidden' });
  const { audience, detail, groups } = request;
  if ((detail !== undefined && detail !== 'aggregate') || audience !== 'workforce_planning') return err({ code: 'invalid_input' });
  const departments = aggregateDepartments(groups);
  if (!departments) return err({ code: 'invalid_input' });

  const screened = buildWorkforceSharingDraft(departments);
  if (!screened.ok) return screened;
  const draft = screened.value;
  const controls: DisclosureControl[] = ['department_level_only'];
  if (draft.smallGroupsSuppressed) controls.push('small_departments_suppressed', 'total_withheld');
  return ok({
    audience, status: draft.status, total: draft.total, minimumGroupSize: draft.minimumGroupSize, controls,
    rows: draft.groups.map(({ group, count }) => ({ department: group, employeeCount: count })),
  });
}
