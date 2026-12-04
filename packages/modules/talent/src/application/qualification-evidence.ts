import { err, ok, type ExecutionContext, type OrganizationId, type PrincipalId, type Result } from '@wyatt/kernel';
import type { QualificationEvidence, QualificationEvidenceStatus, RecordQualificationEvidenceInput } from '../contracts.js';
import { isCalendarDate, isNonEmptySafeText } from './validation.ts';

export interface QualificationEvidenceRepository {
  record(context: ExecutionContext, input: RecordQualificationEvidenceInput): Promise<QualificationEvidence>;
  find(organizationId: OrganizationId, id: string): Promise<QualificationEvidence | undefined>;
}

export async function recordQualificationEvidence(
  context: ExecutionContext,
  input: unknown,
  repository: QualificationEvidenceRepository,
): Promise<Result<QualificationEvidence>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('talent.qualification.evidence.record')) {
    return err({ code: 'forbidden' });
  }

  if (!input || typeof input !== 'object' || Array.isArray(input)) return err({ code: 'invalid_input' });
  const { workerPrincipalId, qualification, sourceReference, validFrom, validUntil } = input as Record<string, unknown>;
  if (
    !isNonEmptySafeText(workerPrincipalId) || !isNonEmptySafeText(qualification) ||
    !isNonEmptySafeText(sourceReference) || !isCalendarDate(validFrom) ||
    !isCalendarDate(validUntil) || validUntil < validFrom
  ) return err({ code: 'invalid_input' });

  return ok(await repository.record(context, {
    workerPrincipalId: workerPrincipalId as PrincipalId,
    qualification: qualification.trim(),
    sourceReference: sourceReference.trim(),
    validFrom,
    validUntil,
  }));
}

export async function getQualificationEvidence(
  context: ExecutionContext,
  input: unknown,
  repository: QualificationEvidenceRepository,
): Promise<Result<QualificationEvidenceStatus>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('talent.qualification.evidence.read')) {
    return err({ code: 'forbidden' });
  }

  const id = input && typeof input === 'object' && 'id' in input ? input.id : undefined;
  if (typeof id !== 'string' || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) {
    return err({ code: 'invalid_input' });
  }
  const evidence = await repository.find(context.organizationId, id);
  if (!evidence) return err({ code: 'not_found' });

  const today = context.now.toISOString().slice(0, 10);
  const status = today < evidence.validFrom ? 'upcoming' : today > evidence.validUntil ? 'expired' : 'current';
  return ok({ ...evidence, status });
}
