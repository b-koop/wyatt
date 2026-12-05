import { err, ok, type ExecutionContext } from '@wyatt/kernel';
import type { PerformanceHandoff, RecordPerformanceFeedbackInput } from '../contracts.ts';
import { isCalendarDate, isNonEmptySafeText } from './validation.ts';

export type ReportingManagerReader = (
  context: ExecutionContext, workerPrincipalId: string, transaction: unknown,
) => Promise<boolean>;

export interface PerformanceHandoffRepository {
  recordFeedback(context: ExecutionContext, input: RecordPerformanceFeedbackInput): Promise<boolean>;
  read(context: ExecutionContext, workerPrincipalId: string): Promise<PerformanceHandoff>;
}

function can(context: ExecutionContext, permission: string) {
  return context.principal.kind === 'user' && context.principal.permissions.includes(permission);
}

function fields(input: unknown): Record<string, unknown> {
  return input && typeof input === 'object' && !Array.isArray(input) ? input as Record<string, unknown> : {};
}

export async function recordPerformanceFeedback(
  context: ExecutionContext, input: unknown, repository: PerformanceHandoffRepository,
  isReportingManager: (id: string) => Promise<boolean>,
) {
  if (!can(context, 'talent.performance.feedback.record')) return err({ code: 'forbidden' });
  const { workerPrincipalId, objectiveId, feedback, feedbackDate } = fields(input);
  if (!isNonEmptySafeText(workerPrincipalId) || workerPrincipalId.length > 200
    || typeof objectiveId !== 'string' || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(objectiveId)
    || !isNonEmptySafeText(feedback) || feedback.length > 2000 || !isCalendarDate(feedbackDate)
    || feedbackDate > context.now.toISOString().slice(0, 10)) return err({ code: 'invalid_input' });
  if (!await isReportingManager(workerPrincipalId)) return err({ code: 'forbidden' });
  return await repository.recordFeedback(context, { workerPrincipalId, objectiveId, feedback: feedback.trim(), feedbackDate })
    ? ok(true as const) : err({ code: 'not_found' });
}

export async function reviewPerformanceHandoff(
  context: ExecutionContext, input: unknown, repository: PerformanceHandoffRepository,
  isReportingManager: (id: string) => Promise<boolean>,
) {
  if (!can(context, 'talent.performance.handoff.read')) return err({ code: 'forbidden' });
  const { workerPrincipalId } = fields(input);
  if (!isNonEmptySafeText(workerPrincipalId) || workerPrincipalId.length > 200) return err({ code: 'invalid_input' });
  if (!await isReportingManager(workerPrincipalId)) return err({ code: 'forbidden' });
  return ok(await repository.read(context, workerPrincipalId));
}
