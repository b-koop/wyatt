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
