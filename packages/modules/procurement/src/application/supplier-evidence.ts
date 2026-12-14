import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { RecordSupplierEvidenceInput, SupplierEvidenceReview } from '../contracts.js';
import { isIsoCalendarDate } from './calendar-date.ts';

export interface SupplierEvidenceRepository {
  record(context: ExecutionContext, input: RecordSupplierEvidenceInput): Promise<boolean>;
  list(context: ExecutionContext, supplierId: string): Promise<Omit<RecordSupplierEvidenceInput, 'supplierId'>[] | undefined>;
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0 && !/[\u0000-\u001f\u007f]/.test(value);
}

function isSupplierId(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);
}

export async function recordSupplierEvidence(
  context: ExecutionContext,
  input: unknown,
  repository: SupplierEvidenceRepository,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('procurement.supplier_evidence.record')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { supplierId, evidenceReference, evidenceType, required, validThrough } = input as Record<string, unknown>;
  if (!isSupplierId(supplierId) || !isText(evidenceReference) || !isText(evidenceType) || typeof required !== 'boolean' ||
      typeof validThrough !== 'string' || !isIsoCalendarDate(validThrough)) return err({ code: 'invalid_input' });

  const recorded = await repository.record(context, {
    supplierId, evidenceReference: evidenceReference.trim(), evidenceType: evidenceType.trim(), required, validThrough,
  });
  return recorded ? ok(true) : err({ code: 'conflict' });
}

export async function reviewSupplierEvidence(
  context: ExecutionContext,
  input: unknown,
  repository: SupplierEvidenceRepository,
): Promise<Result<SupplierEvidenceReview>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('procurement.supplier_evidence.review')) {
    return err({ code: 'forbidden' });
  }
  const supplierId = input && typeof input === 'object' && 'supplierId' in input ? input.supplierId : undefined;
  if (!isSupplierId(supplierId)) return err({ code: 'invalid_input' });
  const records = await repository.list(context, supplierId);
  if (!records) return err({ code: 'not_found' });
  const reviewedOn = context.now.toISOString().slice(0, 10);
  return ok({
    supplierId,
    reviewedOn,
    evidence: records.map(record => ({ ...record, status: record.validThrough < reviewedOn ? 'expired' : 'current' })),
    purchasingRestrictionDecision: 'unresolved',
  });
}
