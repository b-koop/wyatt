import type { DatabaseTransaction } from '@wyatt/db';
import { submitExpenseClaim } from './application/submit-expense-claim.ts';
import { returnExpenseClaim } from './application/return-expense-claim.ts';
import { correctReturnedExpenseClaim } from './application/correct-returned-expense-claim.ts';
import { getOwnExpenseClaim } from './application/get-own-expense-claim.ts';
import { PostgresExpenseClaimRepository } from './infrastructure/postgres-expense-claim-repository.ts';

export type {
  CorrectReturnedExpenseClaimInput,
  ExpenseClaim,
  ExpenseClaimHistoryEntry,
  GetOwnExpenseClaimInput,
  OwnExpenseClaimDetails,
  ReturnExpenseClaimInput,
  SubmitExpenseClaimInput,
} from './contracts.js';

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
      getOwnExpenseClaim: async (
        context: Parameters<typeof getOwnExpenseClaim>[0],
        input: unknown,
        uow: { readonly transaction: unknown },
      ) => getOwnExpenseClaim(
        context,
        input,
        new PostgresExpenseClaimRepository(uow.transaction as DatabaseTransaction),
      ),
      returnExpenseClaim: async (
        context: Parameters<typeof returnExpenseClaim>[0],
        input: unknown,
        uow: { readonly transaction: unknown },
      ) => returnExpenseClaim(
        context,
        input,
        new PostgresExpenseClaimRepository(uow.transaction as DatabaseTransaction),
      ),
      correctReturnedExpenseClaim: async (
        context: Parameters<typeof correctReturnedExpenseClaim>[0],
        input: unknown,
        uow: { readonly transaction: unknown },
      ) => correctReturnedExpenseClaim(
        context,
        input,
        new PostgresExpenseClaimRepository(uow.transaction as DatabaseTransaction),
      ),
    },
  } as const;
}
