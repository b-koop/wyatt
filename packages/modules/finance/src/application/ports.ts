import type { OrganizationId, PrincipalId } from '@wyatt/kernel';
import type { ExpenseClaim, OwnExpenseClaimDetails, SubmitExpenseClaimInput } from '../contracts.js';

export interface ExpenseClaimRepository {
  create(
    organizationId: OrganizationId,
    employeePrincipalId: PrincipalId,
    input: SubmitExpenseClaimInput,
    submittedAt: Date,
  ): Promise<ExpenseClaim>;
}

export interface ExpenseClaimReader {
  findOwnClaim(
    organizationId: OrganizationId,
    employeePrincipalId: PrincipalId,
    claimId: string,
  ): Promise<OwnExpenseClaimDetails | undefined>;
}
