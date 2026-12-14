import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type {
  RecordSupplierEvaluationInput,
  SupplierEvaluation,
  SupplierEvaluationCriterion,
  SupplierEvaluationResponse,
} from '../contracts.js';

export interface SupplierEvaluationRepository {
  record(context: ExecutionContext, input: RecordSupplierEvaluationInput): Promise<boolean>;
  find(context: ExecutionContext, reference: string): Promise<SupplierEvaluation | undefined>;
}

function readText(value: unknown): string | undefined {
  if (typeof value !== 'string' || /[\u0000-\u001f\u007f]/.test(value)) return undefined;
  return value.trim() || undefined;
}

function readCriteria(value: unknown): SupplierEvaluationCriterion[] | undefined {
  if (!Array.isArray(value) || !value.length) return undefined;
  const criteria: SupplierEvaluationCriterion[] = [];
  const references = new Set<string>();
  for (const item of value) {
    const reference = readText(item?.reference);
    const description = readText(item?.description);
    if (!reference || !description || references.has(reference)) return undefined;
    references.add(reference);
    criteria.push({ reference, description });
  }
  return criteria;
}

function readAssessments(value: unknown, criteria: readonly SupplierEvaluationCriterion[]): SupplierEvaluationResponse['assessments'] | undefined {
  if (!Array.isArray(value) || value.length !== criteria.length) return undefined;
  const remaining = new Set(criteria.map(criterion => criterion.reference));
  const assessments: SupplierEvaluationResponse['assessments'][number][] = [];
  for (const item of value) {
    const criterionReference = readText(item?.criterionReference);
    const evidenceReference = readText(item?.evidenceReference);
    const finding = readText(item?.finding);
    if (!criterionReference || !evidenceReference || !finding || !remaining.delete(criterionReference)) return undefined;
    assessments.push({ criterionReference, evidenceReference, finding });
  }
  return assessments;
}

function readResponses(value: unknown, criteria: readonly SupplierEvaluationCriterion[]): SupplierEvaluationResponse[] | undefined {
  if (!Array.isArray(value) || value.length < 2) return undefined;
  const responses: SupplierEvaluationResponse[] = [];
  const supplierReferences = new Set<string>();
  const responseReferences = new Set<string>();
  for (const item of value) {
    const supplierReference = readText(item?.supplierReference);
    const responseReference = readText(item?.responseReference);
    const assessments = readAssessments(item?.assessments, criteria);
    if (!supplierReference || !responseReference || !assessments ||
        supplierReferences.has(supplierReference) || responseReferences.has(responseReference)) return undefined;
    supplierReferences.add(supplierReference);
    responseReferences.add(responseReference);
    responses.push({ supplierReference, responseReference, assessments });
  }
  return responses;
}

export async function recordSupplierEvaluation(
  context: ExecutionContext,
  input: unknown,
  repository: SupplierEvaluationRepository,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('procurement.supplier_evaluation.record')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const data = input as Record<string, unknown>;
  const evaluationReference = readText(data.evaluationReference);
  const quotationRequestReference = readText(data.quotationRequestReference);
  const requirement = readText(data.requirement);
  const criteria = readCriteria(data.criteria);
  if (!evaluationReference || !quotationRequestReference || !requirement || !criteria) return err({ code: 'invalid_input' });
  const responses = readResponses(data.responses, criteria);
  const recommendation = data.recommendation as { supplierReference?: unknown; reason?: unknown } | undefined;
  const supplierReference = readText(recommendation?.supplierReference);
  const reason = readText(recommendation?.reason);
  if (!supplierReference || !reason || !responses?.some(response => response.supplierReference === supplierReference)) {
    return err({ code: 'invalid_input' });
  }
  const recorded = await repository.record(context, {
    evaluationReference, quotationRequestReference, requirement, criteria, responses, recommendation: { supplierReference, reason },
  });
  return recorded ? ok(true) : err({ code: 'conflict' });
}

export async function getSupplierEvaluation(
  context: ExecutionContext,
  input: unknown,
  repository: SupplierEvaluationRepository,
): Promise<Result<SupplierEvaluation>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('procurement.supplier_evaluation.read')) {
    return err({ code: 'forbidden' });
  }
  const reference = input && typeof input === 'object' && 'evaluationReference' in input
    ? readText(input.evaluationReference) : undefined;
  if (!reference) return err({ code: 'invalid_input' });
  const evaluation = await repository.find(context, reference);
  return evaluation ? ok(evaluation) : err({ code: 'not_found' });
}
