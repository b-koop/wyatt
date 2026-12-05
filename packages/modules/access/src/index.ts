import { reviewJoinerProvisioningFailure, authorizeJoinerStart, requestJoinerAccess, approveJoinerAccess, provisionJoinerAccess, getOwnJoinerAccessRequest, listOwnJoinerEntitlements } from './application/joiner-access.ts';
import { PostgresJoinerAccessRepository } from './infrastructure/postgres-joiner-access-repository.ts';
export type { ReviewJoinerProvisioningFailureInput, AuthorizeJoinerStartInput, RequestJoinerAccessInput, JoinerAccessRequest } from './application/joiner-access.ts';
import type { ExecutionContext } from '@wyatt/kernel';
import type { DatabaseTransaction } from '@wyatt/db';
import { getContractorMembership } from './application/get-contractor-membership.ts';
import { CONTRACTOR_MEMBERSHIP_GRANT_PERMISSION, recordContractorMembershipFromInvitation } from './application/record-contractor-membership-from-invitation.ts';
import { PostgresContractorMembershipRepository } from './infrastructure/postgres-contractor-membership-repository.ts';

export { CONTRACTOR_MEMBERSHIP_GRANT_PERMISSION };
export type { ContractorMembership, RecordContractorMembershipFromInvitationInput } from './contracts.ts';

export function createAccessModule() {
  return {
    operations: {
      authorizeJoinerStart: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        authorizeJoinerStart(context, input, new PostgresJoinerAccessRepository(uow.transaction as DatabaseTransaction)),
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
