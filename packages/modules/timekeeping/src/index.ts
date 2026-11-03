import type { DatabaseTransaction } from '@wyatt/db';
import { getOwnSchedule } from './application/get-own-schedule.ts';
import { recordWorkedShift } from './application/record-worked-shift.ts';
import { PostgresWorkedShiftRepository } from './infrastructure/postgres-worked-shift-repository.ts';
import { PostgresPublishedScheduleRepository } from './infrastructure/postgres-published-schedule-repository.ts';

export type { AssignedShift, OwnSchedule, RecordWorkedShiftInput, ReviewOwnScheduleInput, WorkedShift } from './contracts.js';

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
      getOwnSchedule: async (
        context: Parameters<typeof getOwnSchedule>[0],
        input: unknown,
        uow: { readonly transaction: unknown },
      ) => getOwnSchedule(
        context,
        input,
        new PostgresPublishedScheduleRepository(uow.transaction as DatabaseTransaction),
      ),
    },
  } as const;
}
