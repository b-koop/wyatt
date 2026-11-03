import type { DatabaseTransaction } from '@wyatt/db';
import { recordWorkedShift } from './application/record-worked-shift.ts';
import { PostgresWorkedShiftRepository } from './infrastructure/postgres-worked-shift-repository.ts';

export type { RecordWorkedShiftInput, WorkedShift } from './contracts.js';

export function createTimekeepingModule() {
  return {
    operations: {
      recordWorkedShift: async (
        context: Parameters<typeof recordWorkedShift>[0],
        input: unknown,
        uow: { readonly transaction: unknown },
      ) => recordWorkedShift(
        context,
        input,
        new PostgresWorkedShiftRepository(uow.transaction as DatabaseTransaction),
      ),
    },
  } as const;
}
