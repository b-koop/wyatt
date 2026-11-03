import type { OrganizationId, PrincipalId } from '@wyatt/kernel';
import type { ExpenseClaim, SubmitExpenseClaimInput } from '../contracts.js';

export interface ExpenseClaimRepository {
  create(
    organizationId: OrganizationId,
    employeePrincipalId: PrincipalId,
    input: SubmitExpenseClaimInput,
    submittedAt: Date,
  ): Promise<ExpenseClaim>;
}
