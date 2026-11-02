import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { AssessmentDecision, AssessmentDecisionInput, AssessmentRepository } from './assessment-ports.js';

export async function recordAssessmentOutcome(
  context: ExecutionContext,
  input: unknown,
  repository: AssessmentRepository,
): Promise<Result<AssessmentDecision>> {
  if (!context.principal.permissions.includes('recruiting.assessment.record')) return err({ code: 'forbidden' });
  if (!isAssessmentDecisionInput(input)) return err({ code: 'invalid_input' });
  const vacancy = await repository.getPublishedVacancy(context.organizationId, input.vacancyId);
  if (!vacancy) return err({ code: 'not_found' });
  if (!matchesPublishedCriteria(input.evidence, vacancy.essentialCriteria)) return err({ code: 'invalid_input' });
  return ok(await repository.recordOutcome(context.organizationId, input, vacancy.essentialCriteria, context.now));
}

function isAssessmentDecisionInput(value: unknown): value is AssessmentDecisionInput {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  const requiredKeys = ['vacancyId', 'applicationId', 'outcome', 'evidence'];
  const allowedKeys = [...requiredKeys, 'requiredReviewerId'];
  if (Object.keys(record).length < requiredKeys.length
    || Object.keys(record).length > allowedKeys.length
    || !requiredKeys.every((key) => key in record)
    || !Object.keys(record).every((key) => allowedKeys.includes(key))) return false;
  return isUuid(record.vacancyId)
    && isUuid(record.applicationId)
    && isText(record.outcome)
    && Array.isArray(record.evidence)
    && record.evidence.length > 0
    && record.evidence.every(isAssessmentEvidence)
    && (!('requiredReviewerId' in record) || isText(record.requiredReviewerId));
}

function isAssessmentEvidence(value: unknown): value is AssessmentDecisionInput['evidence'][number] {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return Object.keys(record).length === 2 && isText(record.criterion) && isText(record.evidence);
}

function matchesPublishedCriteria(
  evidence: AssessmentDecisionInput['evidence'],
  criteria: readonly string[],
): boolean {
  return evidence.length === criteria.length
    && new Set(evidence.map(({ criterion }) => criterion)).size === criteria.length
    && evidence.every(({ criterion }) => criteria.includes(criterion));
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0 && !value.includes('\u0000');
}

function isUuid(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}
