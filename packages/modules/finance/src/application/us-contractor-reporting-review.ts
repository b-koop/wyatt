import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';

type RelationshipReview = {
  determination: 'employee' | 'independent_contractor';
  behavioralControlReference: string;
  financialControlReference: string;
  relationshipReference: string;
};

export type ReviewUsContractorReportingInput = {
  taxYear: number;
  paidAmountMinor: number;
  backupWithholdingMinor: number;
  paymentScope: 'direct_us_individual_business_services' | 'other_or_unknown';
  relationshipReview: RelationshipReview | null;
};

export type UsContractorReportingReview = {
  taxYear: 2025;
  instructionsUrl: string;
  classificationGuidanceUrl: string;
  outcome: 'relationship_review_required' | 'payment_review_required' | 'wage_reporting_review'
    | 'form_1099_nec' | 'below_1099_nec_threshold';
};

function validReference(value: unknown) {
  return typeof value === 'string' && value.length <= 200 && value.trim() !== '' && !value.includes('\0');
}

function isReviewedRelationship(value: unknown): value is RelationshipReview {
  if (!value || typeof value !== 'object') return false;
  const review = value as Record<string, unknown>;
  return (review.determination === 'employee' || review.determination === 'independent_contractor')
    && validReference(review.behavioralControlReference) && validReference(review.financialControlReference)
    && validReference(review.relationshipReference);
}

function isAmount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

export async function reviewUsContractorReporting(context: ExecutionContext, input: unknown): Promise<Result<UsContractorReportingReview>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('finance.payroll.us_contractor_reporting.review')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { taxYear, paidAmountMinor, backupWithholdingMinor, paymentScope, relationshipReview } = input as Record<string, unknown>;
  if (taxYear !== 2025 || !isAmount(paidAmountMinor) || !isAmount(backupWithholdingMinor) || backupWithholdingMinor > paidAmountMinor
    || (paymentScope !== 'direct_us_individual_business_services' && paymentScope !== 'other_or_unknown')
    || (relationshipReview !== null && !isReviewedRelationship(relationshipReview))) return err({ code: 'invalid_input' });

  const guidance = {
    taxYear,
    instructionsUrl: 'https://www.irs.gov/pub/irs-prior/i1099mec--2025.pdf',
    classificationGuidanceUrl: 'https://www.irs.gov/businesses/small-businesses-self-employed/independent-contractor-self-employed-or-employee',
  } as const;
  if (relationshipReview === null) return ok({ ...guidance, outcome: 'relationship_review_required' });
  if (relationshipReview.determination === 'employee') return ok({ ...guidance, outcome: 'wage_reporting_review' });
  if (paymentScope === 'other_or_unknown') return ok({ ...guidance, outcome: 'payment_review_required' });
  const reportable = paidAmountMinor >= 60_000 || backupWithholdingMinor > 0;
  return ok({ ...guidance, outcome: reportable ? 'form_1099_nec' : 'below_1099_nec_threshold' });
}
