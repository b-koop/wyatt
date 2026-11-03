import type { DatabaseTransaction } from '@wyatt/db';
import { recordOwnLearningCompletion } from './application/record-own-learning-completion.ts';
import { PostgresLearningCompletionRepository } from './infrastructure/postgres-learning-completion-repository.ts';
import { recordOwnPerformanceObjective } from './application/record-own-performance-objective.ts';
import { PostgresPerformanceObjectiveRepository } from './infrastructure/postgres-performance-objective-repository.ts';

export type {
  LearningCompletion,
  PerformanceObjective,
  RecordOwnLearningCompletionInput,
  RecordOwnPerformanceObjectiveInput,
} from './contracts.js';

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
      recordOwnPerformanceObjective: async (
        context: Parameters<typeof recordOwnPerformanceObjective>[0],
        input: unknown,
        uow: { readonly transaction: unknown },
      ) => recordOwnPerformanceObjective(
        context,
        input,
        new PostgresPerformanceObjectiveRepository(uow.transaction as DatabaseTransaction),
      ),
    },
  } as const;
}
