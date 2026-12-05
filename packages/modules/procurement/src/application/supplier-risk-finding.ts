import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { EscalateSupplierRiskFindingInput, SupplierRiskFinding } from '../contracts.js';

export interface SupplierRiskFindingRepository {
  record(context: ExecutionContext, input: EscalateSupplierRiskFindingInput): Promise<boolean>;
  findAssigned(context: ExecutionContext, reference: string): Promise<SupplierRiskFinding | undefined>;
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0 && !/[\u0000-\u001f\u007f]/.test(value);
}

export async function escalateSupplierRiskFinding(
  context: ExecutionContext,
  input: unknown,
  repository: SupplierRiskFindingRepository,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('procurement.supplier_risk.escalate')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { findingReference, supplierId, reviewerPrincipalId, allegation, evidenceReferences, plannedAssessment } =
    input as Record<string, unknown>;
  if (!isText(findingReference) || typeof supplierId !== 'string' ||
      !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(supplierId) ||
      !isText(reviewerPrincipalId) || !isText(allegation) || !isText(plannedAssessment) ||
      !Array.isArray(evidenceReferences) || !evidenceReferences.length || !evidenceReferences.every(isText)) {
    return err({ code: 'invalid_input' });
  }
  const recorded = await repository.record(context, {
    findingReference: findingReference.trim(),
    supplierId,
    reviewerPrincipalId: reviewerPrincipalId.trim(),
    allegation: allegation.trim(),
    evidenceReferences: [...new Set(evidenceReferences.map(reference => reference.trim()))],
    plannedAssessment: plannedAssessment.trim(),
  });
  return recorded ? ok(true) : err({ code: 'conflict' });
}

export async function getAssignedSupplierRiskFinding(
  context: ExecutionContext,
  input: unknown,
  repository: SupplierRiskFindingRepository,
): Promise<Result<SupplierRiskFinding>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('procurement.supplier_risk.review')) {
    return err({ code: 'forbidden' });
  }
  const reference = input && typeof input === 'object' && 'findingReference' in input ? input.findingReference : undefined;
  if (!isText(reference)) return err({ code: 'invalid_input' });
  const finding = await repository.findAssigned(context, reference.trim());
  return finding ? ok(finding) : err({ code: 'not_found' });
}
