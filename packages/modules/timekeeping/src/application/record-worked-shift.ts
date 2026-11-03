import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { RecordWorkedShiftInput, WorkedShift } from '../contracts.js';
import type { WorkedShiftRepository } from './ports.js';
import { isValidWorkedShiftValues } from './validate-worked-shift.ts';


export async function recordWorkedShift(
  context: ExecutionContext,
  value: unknown,
  repository: WorkedShiftRepository,
): Promise<Result<WorkedShift>> {
  if (!isInput(value)) return err({ code: 'invalid_input' });
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('timekeeping.shift.record')) {
    return err({ code: 'forbidden' });
  }

  const input: RecordWorkedShiftInput = {
    startedAt: value.startedAt,
    endedAt: value.endedAt,
    unpaidBreakMinutes: value.unpaidBreakMinutes ?? 0,
  };
  return ok(await repository.create(
    context.organizationId,
    context.principal.id,
    input,
    new Date(context.now),
  ));
}

function isInput(value: unknown): value is RecordWorkedShiftInput {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  const unpaidBreakMinutes = record.unpaidBreakMinutes === undefined ? 0 : record.unpaidBreakMinutes;
  return isValidWorkedShiftValues(record.startedAt, record.endedAt, unpaidBreakMinutes);
}
