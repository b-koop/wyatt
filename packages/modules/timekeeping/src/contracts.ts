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
