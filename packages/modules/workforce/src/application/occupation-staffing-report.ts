import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import { CORRECT_EMPLOYEE_PROFILE_PERMISSION } from './employee-correction.ts';
import {
  listPendingEmployeeProfileCorrectionRequests, type EmployeeProfileCorrectionRequestRepository,
} from './employee-profile-correction-request.ts';

export type OccupationStaffingReport = {
  period: { kind: 'snapshot'; asOf: Date };
  source: 'employee_profiles';
  dataQuality?: 'review_required_source_dispute';
  measures: readonly { occupation: string; employeeProfileCount: number }[];
};

export interface OccupationStaffingReportReader {
  readOccupationSnapshot(context: ExecutionContext): Promise<{
    measures: OccupationStaffingReport['measures'];
    hasOpenDispute: boolean;
  }>;
}

export async function prepareOccupationStaffingReport(
  context: ExecutionContext, reader: OccupationStaffingReportReader,
): Promise<Result<OccupationStaffingReport>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.staffing_report.prepare')) {
    return err({ code: 'forbidden' });
  }
  const { measures, hasOpenDispute } = await reader.readOccupationSnapshot(context);
  return ok({
    period: { kind: 'snapshot', asOf: context.now },
    source: 'employee_profiles',
    measures,
    ...(hasOpenDispute && { dataQuality: 'review_required_source_dispute' as const }),
  });
}


export type OccupationSourceDisputeReview = {
  source: 'employee_profiles';
  sourceRecordOwnerPermission: typeof CORRECT_EMPLOYEE_PROFILE_PERMISSION;
  pendingRequestIds: readonly string[];
};

export async function reviewOccupationSourceDisputes(
  context: ExecutionContext, input: unknown, repository: EmployeeProfileCorrectionRequestRepository,
): Promise<Result<OccupationSourceDisputeReview>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes(CORRECT_EMPLOYEE_PROFILE_PERMISSION)) {
    return err({ code: 'forbidden' });
  }
  const profileId = input && typeof input === 'object' && 'profileId' in input ? input.profileId : undefined;
  if (typeof profileId !== 'string' || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(profileId)) {
    return err({ code: 'invalid_input' });
  }
  const pending = await listPendingEmployeeProfileCorrectionRequests(context, profileId, repository);
  if (!pending.ok) return pending;
  return ok({
    source: 'employee_profiles',
    sourceRecordOwnerPermission: CORRECT_EMPLOYEE_PROFILE_PERMISSION,
    pendingRequestIds: pending.value
      .filter(request => request.field === 'occupation' && request.submittedAt <= context.now)
      .map(request => request.requestId),
  });
}
