import { approveContractorEngagementScope, requestContractorEngagementAccess, submitContractorEngagementAccessReview } from './application/contractor-engagement-access.ts';
import { PostgresContractorEngagementAccessRepository } from './infrastructure/postgres-contractor-engagement-access-repository.ts';
export type { ApproveContractorEngagementScopeInput, ContractorEngagementAccessRequest, RequestContractorEngagementAccessInput, ContractorEngagementAccessReview, SubmitContractorEngagementAccessReviewInput } from './application/contractor-engagement-access.ts';
import { getOwnWorkplaceDeviceReturnStatus, recordOwnWorkplaceDeviceReturnHandoff, confirmOwnWorkplaceDeviceReceipt, receiveWorkplaceDeviceReturn, getWorkplaceDeviceInventory, getOwnWorkplaceDeviceInventory, registerWorkplaceDevice, reportWorkplaceDeviceHandoff, acknowledgeOwnWorkplaceDeviceHandoff, reportOwnWorkplaceDeviceHandoffDiscrepancy, reportLostWorkplaceDevice, assessWorkplaceDeviceIncident, getWorkplaceDeviceIncident, getOwnWorkplaceDeviceIncidentStatus } from './application/workplace-device-incident.ts';
import { PostgresWorkplaceDeviceIncidentRepository } from './infrastructure/postgres-workplace-device-incident-repository.ts';
export type { WorkplaceDeviceReturnStatus, WorkplaceDeviceHandoff, ReportWorkplaceDeviceHandoffInput, AcknowledgeOwnWorkplaceDeviceHandoffInput, ReportOwnWorkplaceDeviceHandoffDiscrepancyInput, ReceiveWorkplaceDeviceInput, WorkplaceDeviceInventory, RegisterWorkplaceDeviceInput, AssessWorkplaceDeviceIncidentInput, WorkplaceDeviceIncident, WorkplaceDeviceIncidentStatus } from './application/workplace-device-incident.ts';
import { createSharedAccountGroup, removeSharedAccountGroupMember, verifyOwnSharedAccountAuthenticator } from './application/shared-account-group.ts';
import { PostgresSharedAccountGroupRepository } from './infrastructure/postgres-shared-account-group-repository.ts';
export type { CreateSharedAccountGroupInput, RemoveSharedAccountGroupMemberInput, SharedAccountGroupCreated, SharedAccountGroupDeparture } from './application/shared-account-group.ts';
import { reviewSoftwareAccessAtSeparation, getSoftwareAccessSeparationReview, recordWorkerAccessSeparation, processWorkerAccessSeparation, getWorkerAccessRemoval, getWorkerAccessRemovalInventory } from './application/worker-access-separation.ts';
import { PostgresWorkerAccessSeparationRepository } from './infrastructure/postgres-worker-access-separation-repository.ts';
export type { SoftwareAccessSeparationReview, RecordWorkerAccessSeparationInput, ProcessWorkerAccessSeparationInput, WorkerAccessRemoval, WorkerAccessRemovalInventory } from './application/worker-access-separation.ts';
import { recordCurrentRoleAccessDecision, recordApprovedMoverAccessChange, requestOwnMoverAccess, reconcileMoverAccess } from './application/mover-access.ts';
export type { CurrentRoleAccessDecision, RecordApprovedMoverAccessChangeInput, MoverAccessReconciliation, RequestOwnMoverAccessInput } from './application/mover-access.ts';
import { reviewJoinerProvisioningFailure, authorizeJoinerStart, requestOwnAssignedRoleAccess, requestJoinerAccess, approveJoinerAccess, provisionJoinerAccess, getOwnJoinerAccessRequest, listOwnJoinerEntitlements } from './application/joiner-access.ts';
import { PostgresJoinerAccessRepository } from './infrastructure/postgres-joiner-access-repository.ts';
export type { ReviewJoinerProvisioningFailureInput, AuthorizeJoinerStartInput, RequestJoinerAccessInput, JoinerAccessRequest } from './application/joiner-access.ts';
import { createWorkspaceRoleOperations, type WorkspaceRoleAuthority } from './application/workspace-roles.ts';
import { PostgresWorkspaceRoleRepository } from './infrastructure/postgres-workspace-role-repository.ts';
export type { WorkspaceRoleAuthority };
export type { ChangeWorkspaceRoleInput, WorkspaceRoleAssignment, WorkspaceRoleId } from './contracts.ts';
import type { ExecutionContext } from '@wyatt/kernel';
import type { DatabaseTransaction } from '@wyatt/db';
import { getContractorMembership } from './application/get-contractor-membership.ts';
import { CONTRACTOR_MEMBERSHIP_GRANT_PERMISSION, recordContractorMembershipFromInvitation } from './application/record-contractor-membership-from-invitation.ts';
import { PostgresContractorMembershipRepository } from './infrastructure/postgres-contractor-membership-repository.ts';

export { CONTRACTOR_MEMBERSHIP_GRANT_PERMISSION };
export type { ContractorMembership, RecordContractorMembershipFromInvitationInput } from './contracts.ts';

export function createAccessModule({ workspaceRoles }: { readonly workspaceRoles?: WorkspaceRoleAuthority } = {}) {
  const roles = createWorkspaceRoleOperations(workspaceRoles);
  return {
    operations: {
      grantWorkspaceRole: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        roles.change(context, input, 'grant', new PostgresWorkspaceRoleRepository(uow.transaction as DatabaseTransaction), uow.transaction),
      revokeWorkspaceRole: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        roles.change(context, input, 'revoke', new PostgresWorkspaceRoleRepository(uow.transaction as DatabaseTransaction), uow.transaction),
      listWorkspaceRoleAssignments: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        roles.list(context, input, new PostgresWorkspaceRoleRepository(uow.transaction as DatabaseTransaction), uow.transaction),
      getOwnWorkspacePermissions: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        roles.resolveOwn(context, input, new PostgresWorkspaceRoleRepository(uow.transaction as DatabaseTransaction), uow.transaction),
      submitContractorEngagementAccessReview: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        submitContractorEngagementAccessReview(context, input, new PostgresContractorEngagementAccessRepository(uow.transaction as DatabaseTransaction)),
      approveContractorEngagementScope: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        approveContractorEngagementScope(context, input, new PostgresContractorEngagementAccessRepository(uow.transaction as DatabaseTransaction)),
      requestContractorEngagementAccess: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        requestContractorEngagementAccess(context, input, new PostgresContractorEngagementAccessRepository(uow.transaction as DatabaseTransaction)),
      confirmOwnWorkplaceDeviceReceipt: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        confirmOwnWorkplaceDeviceReceipt(context, input, new PostgresWorkplaceDeviceIncidentRepository(uow.transaction as DatabaseTransaction)),
      reportWorkplaceDeviceHandoff: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        reportWorkplaceDeviceHandoff(context, input, new PostgresWorkplaceDeviceIncidentRepository(uow.transaction as DatabaseTransaction)),
      acknowledgeOwnWorkplaceDeviceHandoff: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        acknowledgeOwnWorkplaceDeviceHandoff(context, input, new PostgresWorkplaceDeviceIncidentRepository(uow.transaction as DatabaseTransaction)),
      reportOwnWorkplaceDeviceHandoffDiscrepancy: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        reportOwnWorkplaceDeviceHandoffDiscrepancy(context, input, new PostgresWorkplaceDeviceIncidentRepository(uow.transaction as DatabaseTransaction)),
      recordOwnWorkplaceDeviceReturnHandoff: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        recordOwnWorkplaceDeviceReturnHandoff(context, input, new PostgresWorkplaceDeviceIncidentRepository(uow.transaction as DatabaseTransaction)),
      getOwnWorkplaceDeviceReturnStatus: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        getOwnWorkplaceDeviceReturnStatus(context, input, new PostgresWorkplaceDeviceIncidentRepository(uow.transaction as DatabaseTransaction)),
      receiveWorkplaceDeviceReturn: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        receiveWorkplaceDeviceReturn(context, input, new PostgresWorkplaceDeviceIncidentRepository(uow.transaction as DatabaseTransaction)),
      getWorkplaceDeviceInventory: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        getWorkplaceDeviceInventory(context, input, new PostgresWorkplaceDeviceIncidentRepository(uow.transaction as DatabaseTransaction)),
      getOwnWorkplaceDeviceInventory: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        getOwnWorkplaceDeviceInventory(context, input, new PostgresWorkplaceDeviceIncidentRepository(uow.transaction as DatabaseTransaction)),
      registerWorkplaceDevice: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        registerWorkplaceDevice(context, input, new PostgresWorkplaceDeviceIncidentRepository(uow.transaction as DatabaseTransaction)),
      reportLostWorkplaceDevice: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        reportLostWorkplaceDevice(context, input, new PostgresWorkplaceDeviceIncidentRepository(uow.transaction as DatabaseTransaction)),
      assessWorkplaceDeviceIncident: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        assessWorkplaceDeviceIncident(context, input, new PostgresWorkplaceDeviceIncidentRepository(uow.transaction as DatabaseTransaction)),
      getWorkplaceDeviceIncident: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        getWorkplaceDeviceIncident(context, input, new PostgresWorkplaceDeviceIncidentRepository(uow.transaction as DatabaseTransaction)),
      getOwnWorkplaceDeviceIncidentStatus: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        getOwnWorkplaceDeviceIncidentStatus(context, input, new PostgresWorkplaceDeviceIncidentRepository(uow.transaction as DatabaseTransaction)),
      createSharedAccountGroup: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        createSharedAccountGroup(context, input, new PostgresSharedAccountGroupRepository(uow.transaction as DatabaseTransaction)),
      removeSharedAccountGroupMember: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        removeSharedAccountGroupMember(context, input, new PostgresSharedAccountGroupRepository(uow.transaction as DatabaseTransaction)),
      verifyOwnSharedAccountAuthenticator: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        verifyOwnSharedAccountAuthenticator(context, input, new PostgresSharedAccountGroupRepository(uow.transaction as DatabaseTransaction)),
      reviewSoftwareAccessAtSeparation: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        reviewSoftwareAccessAtSeparation(context, input, new PostgresWorkerAccessSeparationRepository(uow.transaction as DatabaseTransaction)),
      getSoftwareAccessSeparationReview: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        getSoftwareAccessSeparationReview(context, input, new PostgresWorkerAccessSeparationRepository(uow.transaction as DatabaseTransaction)),
      recordWorkerAccessSeparation: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        recordWorkerAccessSeparation(context, input, new PostgresWorkerAccessSeparationRepository(uow.transaction as DatabaseTransaction)),
      processWorkerAccessSeparation: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        processWorkerAccessSeparation(context, input, new PostgresWorkerAccessSeparationRepository(uow.transaction as DatabaseTransaction)),
      getWorkerAccessRemovalInventory: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        getWorkerAccessRemovalInventory(context, input, new PostgresWorkerAccessSeparationRepository(uow.transaction as DatabaseTransaction)),
      getWorkerAccessRemoval: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        getWorkerAccessRemoval(context, input, new PostgresWorkerAccessSeparationRepository(uow.transaction as DatabaseTransaction)),
      recordApprovedMoverAccessChange: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        recordApprovedMoverAccessChange(context, input, new PostgresJoinerAccessRepository(uow.transaction as DatabaseTransaction)),
      recordCurrentRoleAccessDecision: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        recordCurrentRoleAccessDecision(context, input, new PostgresJoinerAccessRepository(uow.transaction as DatabaseTransaction)),
      requestOwnMoverAccess: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        requestOwnMoverAccess(context, input, new PostgresJoinerAccessRepository(uow.transaction as DatabaseTransaction)),
      reconcileMoverAccess: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        reconcileMoverAccess(context, input, new PostgresJoinerAccessRepository(uow.transaction as DatabaseTransaction)),
      authorizeJoinerStart: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        authorizeJoinerStart(context, input, new PostgresJoinerAccessRepository(uow.transaction as DatabaseTransaction)),
      requestOwnAssignedRoleAccess: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        requestOwnAssignedRoleAccess(context, input, new PostgresJoinerAccessRepository(uow.transaction as DatabaseTransaction)),
      requestJoinerAccess: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        requestJoinerAccess(context, input, new PostgresJoinerAccessRepository(uow.transaction as DatabaseTransaction)),
      approveJoinerAccess: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        approveJoinerAccess(context, input, new PostgresJoinerAccessRepository(uow.transaction as DatabaseTransaction)),
      provisionJoinerAccess: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        provisionJoinerAccess(context, input, new PostgresJoinerAccessRepository(uow.transaction as DatabaseTransaction)),
      reviewJoinerProvisioningFailure: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        reviewJoinerProvisioningFailure(context, input, new PostgresJoinerAccessRepository(uow.transaction as DatabaseTransaction)),
      getOwnJoinerAccessRequest: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        getOwnJoinerAccessRequest(context, input, new PostgresJoinerAccessRepository(uow.transaction as DatabaseTransaction)),
      listOwnJoinerEntitlements: async (context: ExecutionContext, _input: unknown, uow: { readonly transaction: unknown }) =>
        listOwnJoinerEntitlements(context, new PostgresJoinerAccessRepository(uow.transaction as DatabaseTransaction)),
      getContractorMembership: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        getContractorMembership(
          context,
          input,
          new PostgresContractorMembershipRepository(uow.transaction as DatabaseTransaction),
        ),
      recordContractorMembershipFromInvitation: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        recordContractorMembershipFromInvitation(
          context,
          input,
          new PostgresContractorMembershipRepository(uow.transaction as DatabaseTransaction),
        ),
    },
  };
}
