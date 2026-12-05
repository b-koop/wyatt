import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { PublishedSchedule } from '../contracts.js';
import type { SchedulePublisher } from './ports.js';
import { isScheduleInput } from './schedule-input.ts';

export async function publishSchedule(
  context: ExecutionContext,
  value: unknown,
  repository: SchedulePublisher,
): Promise<Result<PublishedSchedule>> {
  if (!isScheduleInput(value)) return err({ code: 'invalid_input' });
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('timekeeping.schedule.publish')) {
    return err({ code: 'forbidden' });
  }

  return ok(await repository.publish(
    context.organizationId,
    context.principal.id,
    value,
    new Date(context.now),
  ));
}
