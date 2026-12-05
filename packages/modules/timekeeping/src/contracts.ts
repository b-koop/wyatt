import type { OrganizationId, PrincipalId } from '@wyatt/kernel';

export interface RecordWorkedShiftInput {
  readonly startedAt: string;
  readonly endedAt: string;
  readonly unpaidBreakMinutes?: number;
}

export interface WorkedShift extends RecordWorkedShiftInput {
  readonly id: string;
  readonly organizationId: OrganizationId;
  readonly employeePrincipalId: PrincipalId;
  readonly unpaidBreakMinutes: number;
  readonly status: 'submitted';
  readonly recordedAt: Date;
}

export interface ReviewOwnScheduleInput {
  readonly startDate: string;
  readonly endDate: string;
}

export interface AssignedShift {
  readonly id: string;
  readonly label: string;
  readonly startsAtLocalTime: string;
  readonly endsAtLocalTime: string;
  readonly effectiveFrom: string;
  readonly effectiveThrough: string;
}

export interface OwnSchedule {
  readonly shifts: readonly AssignedShift[];
}

export interface PublishShiftInput {
  readonly employeePrincipalId: PrincipalId;
  readonly label: string;
  readonly startsAtLocalTime: string;
  readonly endsAtLocalTime: string;
  readonly effectiveFrom: string;
  readonly effectiveThrough: string;
}

export interface PublishScheduleInput {
  readonly shifts: readonly PublishShiftInput[];
}

export interface PublishedSchedule {
  readonly publicationId: string;
  readonly publishedShiftCount: number;
  readonly publishedByPrincipalId: PrincipalId;
  readonly publishedAt: Date;
}
export interface RequestWorkedShiftCorrectionInput {
  readonly workedShiftId: string;
  readonly startedAt: string;
  readonly endedAt: string;
  readonly unpaidBreakMinutes: number;
  readonly reason: string;
}

export interface GetOwnWorkedShiftCorrectionInput {
  readonly correctionRequestId: string;
}

export interface GetPendingWorkedShiftCorrectionInput {
  readonly correctionRequestId: string;
}

export interface ApproveWorkedShiftCorrectionInput {
  readonly correctionRequestId: string;
}

export interface DeclineWorkedShiftCorrectionInput {
  readonly correctionRequestId: string;
  readonly reason: string;
}

export type WorkedShiftCorrectionStatus = 'pending' | 'approved' | 'declined';

export type WorkedShiftCorrectionEventType = 'requested' | 'approved' | 'declined';

export interface WorkedShiftSnapshot {
  readonly startedAt: string;
  readonly endedAt: string;
  readonly unpaidBreakMinutes: number;
  readonly status: 'submitted';
  readonly recordedAt: Date;
}

export interface ProposedWorkedShift {
  readonly startedAt: string;
  readonly endedAt: string;
  readonly unpaidBreakMinutes: number;
}

export interface WorkedShiftCorrectionHistoryEntry {
  readonly eventId: string;
  readonly eventType: WorkedShiftCorrectionEventType;
  readonly status: WorkedShiftCorrectionStatus;
  readonly proposedShift: ProposedWorkedShift;
  readonly reason?: string;
  readonly recordedAt: Date;
}

export interface OwnWorkedShiftCorrection {
  readonly id: string;
  readonly workedShiftId: string;
  readonly submittedShift: WorkedShiftSnapshot;
  readonly proposedShift: ProposedWorkedShift;
  readonly status: WorkedShiftCorrectionStatus;
  readonly reason: string;
  readonly requestedAt: Date;
  readonly decisionHistory: readonly WorkedShiftCorrectionHistoryEntry[];
}

export type TimeRecordExceptionIssue =
  | 'missing_clock_out'
  | 'duplicate_punch'
  | 'late_submitted_hours'
  | 'shift_differs_from_schedule'
  | 'missing_time_record';
export type TimeRecordExceptionNextAction = 'correction' | 'review';

interface TimeRecordExceptionInputBase {
  readonly description: string;
  readonly nextAction: TimeRecordExceptionNextAction;
}

export type DocumentTimeRecordExceptionInput = TimeRecordExceptionInputBase & (
  | {
      readonly issue: 'missing_clock_out';
      readonly scheduleShiftId: string;
    }
  | {
      readonly issue: 'duplicate_punch';
      readonly workedShiftIds: readonly [string, string];
    }
  | {
      readonly issue: 'late_submitted_hours';
      readonly workedShiftId: string;
    }
  | {
      readonly issue: 'shift_differs_from_schedule';
      readonly workedShiftId: string;
      readonly scheduleShiftId: string;
    }
  | {
      readonly issue: 'missing_time_record';
      readonly scheduleShiftId: string;
    }
);

export type TimeRecordExceptionNote = DocumentTimeRecordExceptionInput & {
  readonly id: string;
  readonly employeePrincipalId: PrincipalId;
  readonly recordedByPrincipalId: PrincipalId;
  readonly recordedAt: Date;
};

export type ReviewWorkedShiftInput = { readonly workedShiftId: string } & (
  | { readonly decision: 'approved' }
  | { readonly decision: 'returned'; readonly reason: string }
);

export type WorkedShiftReview = { readonly workedShiftId: string; readonly reviewedAt: Date } & (
  | { readonly decision: 'approved' }
  | { readonly decision: 'returned'; readonly reason: string; readonly nextAction: 'request_correction' }
);

export interface ApprovedScheduleTimeAway {
  readonly reference: string;
  readonly employeePrincipalId: PrincipalId;
  readonly startDate: string;
  readonly endDate: string;
}

export interface ReviewScheduleConflictsInput extends PublishScheduleInput {
  readonly approvedTimeAway?: readonly ApprovedScheduleTimeAway[];
}

export type ScheduleConflict =
  | { readonly kind: 'overlapping_shifts'; readonly firstShiftIndex: number; readonly secondShiftIndex: number }
  | { readonly kind: 'approved_time_away'; readonly shiftIndex: number; readonly timeAwayReference: string };

export interface ScheduleConflictReview {
  readonly conflicts: readonly ScheduleConflict[];
}

export interface ConfigureWorkedShiftApprovalRouteInput {
  readonly workedShiftId: string;
  readonly assignedApproverPrincipalId: string;
  readonly route: {
    readonly kind: 'reassignment' | 'escalation';
    readonly targetPrincipalId: string;
  };
}

export interface WorkedShiftApprovalRoute extends ConfigureWorkedShiftApprovalRouteInput {
  readonly status: 'pending';
  readonly assignedApproverAvailability: 'unavailable';
  readonly configuredAt: Date;
}

export interface SubmitTimeAwayRequestInput {
  readonly requestReference: string;
  readonly policyReference: string;
  readonly startDate: string;
  readonly endDate: string;
}

export interface DecideTimeAwayRequestInput {
  readonly requestId: string;
  readonly decision: 'approved' | 'declined';
  readonly reason?: string;
}

export interface TimeAwayRequest extends SubmitTimeAwayRequestInput {
  readonly id: string;
  readonly status: 'pending' | 'approved' | 'declined';
  readonly submittedAt: Date;
  readonly decidedAt?: Date;
  readonly decisionReason?: string;
}

export interface RecordPublicHolidayInput {
  readonly date: string;
  readonly label: string;
  readonly affectsScheduledWork: boolean;
}

export interface OwnHolidayCalendar extends ReviewOwnScheduleInput {
  readonly holidays: readonly {
    readonly date: string;
    readonly label: string;
    readonly affectsSchedule: boolean;
  }[];
}

export interface WorkedShiftTimeReview {
  readonly workedShiftId: string;
  readonly timeZone: string;
  readonly start: { readonly localDateTime: string; readonly utcOffset: string };
  readonly end: { readonly localDateTime: string; readonly utcOffset: string };
  readonly elapsedMinutes: number;
  readonly unpaidBreakMinutes: number;
}

export interface PreparedPayrollTime {
  readonly workedShiftId: string;
  readonly workedMilliseconds: number;
}

export interface ReconcilePayrollTimeInput {
  readonly reconciliationReference: string;
  readonly periodStart: string;
  readonly periodEnd: string;
  readonly prepared: readonly PreparedPayrollTime[];
  readonly notes: readonly { readonly workedShiftId: string; readonly note: string }[];
}

export interface PayrollTimeDifference {
  readonly workedShiftId: string;
  readonly approvedMilliseconds: number | null;
  readonly preparedMilliseconds: number | null;
  readonly note?: string;
}

export interface PayrollTimeReconciliation extends ReconcilePayrollTimeInput {
  readonly approved: readonly PreparedPayrollTime[];
  readonly differences: readonly PayrollTimeDifference[];
  readonly status: 'needs_documentation' | 'documented';
}
