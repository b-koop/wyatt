import type { OrganizationId, PrincipalId } from '@wyatt/kernel';
import type { ExpenseClaim, OwnExpenseClaimDetails, SubmitExpenseClaimInput } from '../contracts.js';

export interface ExpenseClaimRepository {
  hasExactMatchingClaim(
    organizationId: OrganizationId,
    employeePrincipalId: PrincipalId,
    input: SubmitExpenseClaimInput,
  ): Promise<boolean>;
  create(
    organizationId: OrganizationId,
    employeePrincipalId: PrincipalId,
    input: SubmitExpenseClaimInput,
    submittedAt: Date,
    possibleDuplicate: boolean,
  ): Promise<ExpenseClaim>;
}

export interface ExpenseClaimReturner {
  returnClaim(
    organizationId: OrganizationId,
    reviewerPrincipalId: PrincipalId,
    claimId: string,
    reason: string,
    returnedAt: Date,
  ): Promise<ExpenseClaim | undefined>;
}

export interface ExpenseClaimReader {
  findOwnClaim(
    organizationId: OrganizationId,
    employeePrincipalId: PrincipalId,
    claimId: string,
  ): Promise<OwnExpenseClaimDetails | undefined>;
}
