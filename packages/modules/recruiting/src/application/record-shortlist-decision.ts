import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { ShortlistDecision, ShortlistDecisionInput, ShortlistRepository } from './shortlist-ports.js';

export async function recordShortlistDecision(
  context: ExecutionContext,
  input: unknown,
  repository: ShortlistRepository,
): Promise<Result<ShortlistDecision>> {
  if (!context.principal.permissions.includes('recruiting.shortlist.record')) return err({ code: 'forbidden' });
  if (!isShortlistDecisionInput(input)) return err({ code: 'invalid_input' });
  const vacancy = await repository.getPublishedVacancy(context.organizationId, input.vacancyId);
  if (!vacancy) return err({ code: 'not_found' });
  if (!matchesPublishedCriteria(input.evidence, vacancy.essentialCriteria)) return err({ code: 'invalid_input' });
  return ok(await repository.recordDecision(context.organizationId, input, vacancy.essentialCriteria, context.now));
}

function isShortlistDecisionInput(value: unknown): value is ShortlistDecisionInput {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  const keys = ['vacancyId', 'applicationId', 'decision', 'reason', 'evidence'];
  if (Object.keys(record).length !== keys.length || !keys.every((key) => key in record)) return false;
  return isUuid(record.vacancyId)
    && isUuid(record.applicationId)
    && (record.decision === 'shortlisted' || record.decision === 'not_shortlisted')
    && isText(record.reason)
    && Array.isArray(record.evidence)
    && record.evidence.every(isShortlistEvidence);
}

function isShortlistEvidence(value: unknown): value is { readonly criterion: string; readonly evidence: string } {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return Object.keys(record).length === 2
    && isText(record.criterion)
    && isText(record.evidence);
}

function matchesPublishedCriteria(
  evidence: ShortlistDecisionInput['evidence'],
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
