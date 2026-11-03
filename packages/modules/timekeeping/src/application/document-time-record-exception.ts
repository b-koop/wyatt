import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { DocumentTimeRecordExceptionInput, TimeRecordExceptionNote } from '../contracts.js';
import type { TimeRecordExceptionDocumenter } from './ports.js';

export async function documentTimeRecordException(
  context: ExecutionContext,
  value: unknown,
  documenter: TimeRecordExceptionDocumenter,
): Promise<Result<TimeRecordExceptionNote>> {
  if (!isInput(value)) return err({ code: 'invalid_input' });
  if (
    context.principal.kind !== 'user'
    || !context.principal.permissions.includes('timekeeping.exception.document')
  ) {
    return err({ code: 'forbidden' });
  }

  const outcome = await documenter.create(
    context.organizationId,
    context.principal.id,
    value,
    new Date(context.now),
  );
  if (outcome.kind === 'not_found') return err({ code: 'not_found' });
  return ok(outcome.note);
}

function isInput(value: unknown): value is DocumentTimeRecordExceptionInput {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const input = value as Record<string, unknown>;
  return typeof input.scheduleShiftId === 'string'
    && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(input.scheduleShiftId)
    && input.issue === 'missing_clock_out'
    && typeof input.description === 'string'
    && input.description.trim().length > 0
    && !/[\u0000-\u001f\u007f]/.test(input.description)
    && (input.nextAction === 'correction' || input.nextAction === 'review');
}
