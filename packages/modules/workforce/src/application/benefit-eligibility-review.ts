import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import { isDateOnly } from '../domain/employee-profile-status.ts';

export interface BenefitEligibilityReviewTarget {
  readonly enrollmentId: string;
  readonly statusChangeId: string;
}

export interface RecordBenefitEligibilityReviewInput extends BenefitEligibilityReviewTarget {
  readonly outcome: 'eligible' | 'ineligible';
  readonly effectiveOn: string;
  readonly rationale: string;
}

export interface BenefitEligibilityReview extends RecordBenefitEligibilityReviewInput {
  readonly planDocumentReference: string;
  readonly reviewedAt: Date;
  readonly coverageStatus: 'unconfirmed';
}

export interface BenefitEligibilityReviewRepository {
  record(context: ExecutionContext, input: RecordBenefitEligibilityReviewInput): Promise<boolean>;
  find(context: ExecutionContext, input: BenefitEligibilityReviewTarget): Promise<BenefitEligibilityReview | undefined>;
}

const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const REVIEW_PERMISSION = 'workforce.benefit_eligibility.review';

function readTarget(input: unknown): BenefitEligibilityReviewTarget | undefined {
  if (!input || typeof input !== 'object') return undefined;
  const { enrollmentId, statusChangeId } = input as Record<string, unknown>;
  if (typeof enrollmentId !== 'string' || !UUID.test(enrollmentId)
    || typeof statusChangeId !== 'string' || !UUID.test(statusChangeId)) return undefined;
  return { enrollmentId, statusChangeId };
}

export async function recordBenefitEligibilityReview(
  context: ExecutionContext,
  input: unknown,
  repository: BenefitEligibilityReviewRepository,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes(REVIEW_PERMISSION)) {
    return err({ code: 'forbidden' });
  }
  const target = readTarget(input);
  if (!target) return err({ code: 'invalid_input' });
  const { outcome, effectiveOn, rationale } = input as Record<string, unknown>;
  if ((outcome !== 'eligible' && outcome !== 'ineligible') || typeof effectiveOn !== 'string'
    || !isDateOnly(effectiveOn) || effectiveOn.startsWith('0000') || typeof rationale !== 'string'
    || !rationale.trim() || rationale.length > 2000 || rationale.includes('\0')) return err({ code: 'invalid_input' });

  const recorded = await repository.record(context, { ...target, outcome, effectiveOn, rationale: rationale.trim() });
  return recorded ? ok(true) : err({ code: 'conflict' });
}

export async function getBenefitEligibilityReview(
  context: ExecutionContext,
  input: unknown,
  repository: BenefitEligibilityReviewRepository,
): Promise<Result<BenefitEligibilityReview>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.benefit_eligibility.read')) {
    return err({ code: 'forbidden' });
  }
  const target = readTarget(input);
  if (!target) return err({ code: 'invalid_input' });
  const review = await repository.find(context, target);
  return review ? ok(review) : err({ code: 'not_found' });
}
