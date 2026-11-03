import type { DatabaseTransaction } from '@wyatt/db';
import { recordOwnLearningCompletion } from './application/record-own-learning-completion.ts';
import { PostgresLearningCompletionRepository } from './infrastructure/postgres-learning-completion-repository.ts';

export type { LearningCompletion, RecordOwnLearningCompletionInput } from './contracts.js';

export function createTalentModule() {
  return {
    operations: {
      recordOwnLearningCompletion: async (
        context: Parameters<typeof recordOwnLearningCompletion>[0],
        input: unknown,
        uow: { readonly transaction: unknown },
      ) => recordOwnLearningCompletion(
        context,
        input,
        new PostgresLearningCompletionRepository(uow.transaction as DatabaseTransaction),
      ),
    },
  } as const;
}
