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
