import type { OrganizationId, PrincipalId } from '@wyatt/kernel';
import type { AssignedShift, RecordWorkedShiftInput, WorkedShift } from '../contracts.js';

export interface WorkedShiftRepository {
  create(
    organizationId: OrganizationId,
    employeePrincipalId: PrincipalId,
    input: RecordWorkedShiftInput,
    recordedAt: Date,
  ): Promise<WorkedShift>;
}

export interface PublishedScheduleRepository {
  findAssignedShifts(
    organizationId: OrganizationId,
    employeePrincipalId: PrincipalId,
    startDate: string,
    endDate: string,
  ): Promise<readonly AssignedShift[]>;
}
