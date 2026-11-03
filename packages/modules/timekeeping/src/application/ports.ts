import type { OrganizationId, PrincipalId } from '@wyatt/kernel';
import type { AssignedShift, PublishScheduleInput, PublishedSchedule, RecordWorkedShiftInput, WorkedShift } from '../contracts.js';

export interface WorkedShiftRepository {
  create(
    organizationId: OrganizationId,
    employeePrincipalId: PrincipalId,
    input: RecordWorkedShiftInput,
    recordedAt: Date,
  ): Promise<WorkedShift>;
}

export interface PublishedScheduleReader {
  findAssignedShifts(
    organizationId: OrganizationId,
    employeePrincipalId: PrincipalId,
    startDate: string,
    endDate: string,
  ): Promise<readonly AssignedShift[]>;
}

export interface SchedulePublisher {
  publish(
    organizationId: OrganizationId,
    publishedByPrincipalId: PrincipalId,
    input: PublishScheduleInput,
    publishedAt: Date,
  ): Promise<PublishedSchedule>;
}
