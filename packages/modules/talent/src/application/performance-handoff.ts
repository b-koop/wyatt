import { err, ok, type ExecutionContext } from '@wyatt/kernel';
import type { MissedObjectiveInput, MissedObjectiveOutcome, PerformanceHandoff, RecordMissedObjectiveInput, RecordPerformanceFeedbackInput } from '../contracts.ts';
import { isCalendarDate, isNonEmptySafeText } from './validation.ts';

export type ReportingManagerReader = (
  context: ExecutionContext, workerPrincipalId: string, transaction: unknown,
) => Promise<boolean>;

export interface PerformanceHandoffRepository {
  recordFeedback(context: ExecutionContext, input: RecordPerformanceFeedbackInput): Promise<boolean>;
  recordMissedObjective(context: ExecutionContext, input: RecordMissedObjectiveInput): Promise<void>;
  findMissedObjective(context: ExecutionContext, input: MissedObjectiveInput): Promise<MissedObjectiveOutcome | undefined>;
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
  const data = fields(input);
  const objective = objectiveInput(data);
  const { feedback, feedbackDate } = data;
  if (!objective || !isNonEmptySafeText(feedback) || feedback.length > 2000 || !isCalendarDate(feedbackDate)
    || feedbackDate > context.now.toISOString().slice(0, 10)) return err({ code: 'invalid_input' });
  if (!await isReportingManager(objective.workerPrincipalId)) return err({ code: 'forbidden' });
  return await repository.recordFeedback(context, { ...objective, feedback: feedback.trim(), feedbackDate })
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


function objectiveInput(data: Record<string, unknown>): MissedObjectiveInput | undefined {
  const { workerPrincipalId, objectiveId } = data;
  if (!isNonEmptySafeText(workerPrincipalId) || workerPrincipalId.length > 200
    || typeof objectiveId !== 'string' || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(objectiveId)) return;
  return { workerPrincipalId, objectiveId };
}

function optionalNote(value: unknown) {
  return isNonEmptySafeText(value) && value.length <= 2000 ? value.trim() : undefined;
}

export async function recordMissedObjectiveDeadline(
  context: ExecutionContext, input: unknown, repository: PerformanceHandoffRepository,
  isReportingManager: (id: string) => Promise<boolean>,
) {
  if (!can(context, 'talent.performance.feedback.record')) return err({ code: 'forbidden' });
  const data = fields(input);
  const objective = objectiveInput(data);
  const contextNote = optionalNote(data.contextNote);
  const changedPriorities = optionalNote(data.changedPriorities);
  if (!objective || (data.contextNote !== undefined && !contextNote)
    || (data.changedPriorities !== undefined && !changedPriorities)) return err({ code: 'invalid_input' });
  if (!await isReportingManager(objective.workerPrincipalId)) return err({ code: 'forbidden' });

  await repository.recordMissedObjective(context, { ...objective, contextNote, changedPriorities });
  const outcome = await repository.findMissedObjective(context, objective);
  return outcome && outcome.recordedBy === context.principal.id
    && outcome.contextNote === (contextNote ?? null) && outcome.changedPriorities === (changedPriorities ?? null)
    ? ok(outcome) : err({ code: 'conflict' });
}

export async function getMissedObjectiveDeadline(
  context: ExecutionContext, input: unknown, repository: PerformanceHandoffRepository,
  isReportingManager: (id: string) => Promise<boolean>,
) {
  if (!can(context, 'talent.performance.handoff.read')) return err({ code: 'forbidden' });
  const objective = objectiveInput(fields(input));
  if (!objective) return err({ code: 'invalid_input' });
  if (!await isReportingManager(objective.workerPrincipalId)) return err({ code: 'forbidden' });

  const outcome = await repository.findMissedObjective(context, objective);
  return outcome ? ok(outcome) : err({ code: 'not_found' });
}
