import type { OrganizationId, PrincipalId } from '@wyatt/kernel';
import type { RecordWorkedShiftInput, WorkedShift } from '../contracts.js';

export interface WorkedShiftRepository {
  create(
    organizationId: OrganizationId,
    employeePrincipalId: PrincipalId,
    input: RecordWorkedShiftInput,
    recordedAt: Date,
  ): Promise<WorkedShift>;
}
