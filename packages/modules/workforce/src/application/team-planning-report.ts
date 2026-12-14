import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import { buildWorkforceSharingDraft } from './workforce-table-sharing.ts';

export type TeamPlanningReport = {
  purpose: 'team_staffing_planning';
  period: { kind: 'snapshot'; asOf: Date };
  metricDefinition: string;
  limitations: readonly string[];
  employeeProfileCount: number | null;
  disclosure: 'available' | 'suppressed_small_team';
};

export interface TeamPlanningReportReader {
  countManagedProfiles(context: ExecutionContext): Promise<number>;
}

export async function getOwnTeamPlanningReport(
  context: ExecutionContext, reader: TeamPlanningReportReader,
): Promise<Result<TeamPlanningReport>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.team_planning_report.read')) {
    return err({ code: 'forbidden' });
  }
  const count = await reader.countManagedProfiles(context);
  const screened = buildWorkforceSharingDraft(new Map([['team', count]]));
  if (!screened.ok) return screened;
  const suppressed = screened.value.smallGroupsSuppressed;
  return ok({
    purpose: 'team_staffing_planning',
    period: { kind: 'snapshot', asOf: context.now },
    metricDefinition: 'Number of employee profiles assigned directly to the signed-in manager on the snapshot date.',
    limitations: [
      'Counts use recorded profile assignments.',
      'An employee profile count does not measure vacancies, availability, or full-time equivalents.',
    ],
    employeeProfileCount: screened.value.total,
    disclosure: suppressed ? 'suppressed_small_team' : 'available',
  });
}
