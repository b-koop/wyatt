import type { DatabaseTransaction } from '@wyatt/db';
import { submitExpenseClaim } from './application/submit-expense-claim.ts';
import { PostgresExpenseClaimRepository } from './infrastructure/postgres-expense-claim-repository.ts';

export type { ExpenseClaim, SubmitExpenseClaimInput } from './contracts.js';

export function createFinanceModule() {
  return {
    operations: {
      submitExpenseClaim: async (
        context: Parameters<typeof submitExpenseClaim>[0],
        input: unknown,
        uow: { readonly transaction: unknown },
      ) => submitExpenseClaim(
        context,
        input,
        new PostgresExpenseClaimRepository(uow.transaction as DatabaseTransaction),
      ),
    },
  } as const;
}
