import type { OrganizationId, PrincipalId } from '@wyatt/kernel';
import type {
  CorrectReturnedExpenseClaimInput,
  ExpenseClaim,
  ExpenseClaimDetails,
  OwnExpenseClaimDetails,
  SubmitExpenseClaimInput,
} from '../contracts.js';

export interface ExpenseClaimRepository {
  hasExactMatchingClaim(organizationId: OrganizationId, employeePrincipalId: PrincipalId, input: SubmitExpenseClaimInput): Promise<boolean>;
  create(organizationId: OrganizationId, employeePrincipalId: PrincipalId, input: SubmitExpenseClaimInput, submittedAt: Date, possibleDuplicate: boolean): Promise<ExpenseClaim>;
}
export interface ExpenseClaimReturner {
  returnClaim(organizationId: OrganizationId, reviewerPrincipalId: PrincipalId, claimId: string, reason: string, returnedAt: Date): Promise<ExpenseClaim | undefined>;
}
export interface ExpenseClaimCorrector {
  correctReturnedClaim(organizationId: OrganizationId, employeePrincipalId: PrincipalId, claimId: string, correction: Omit<CorrectReturnedExpenseClaimInput, 'claimId'>, correctedAt: Date): Promise<ExpenseClaim | undefined>;
}
export interface ExpenseClaimReader {
  findOwnClaim(organizationId: OrganizationId, employeePrincipalId: PrincipalId, claimId: string): Promise<OwnExpenseClaimDetails | undefined>;
}
export interface ExpenseClaimReviewReader {
  findClaimForReview(organizationId: OrganizationId, claimId: string): Promise<ExpenseClaimDetails | undefined>;
}
export interface ExpenseClaimWorkflowDecider {
  decidePendingClaim(organizationId: OrganizationId, actorId: PrincipalId, claimId: string, outcome: 'approved' | 'rejected', reasons: readonly string[], decidedAt: Date): Promise<ExpenseClaim | undefined>;
}
