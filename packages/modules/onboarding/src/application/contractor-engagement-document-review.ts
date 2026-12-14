import { err, ok, type ExecutionContext, type PrincipalId, type Result } from '@wyatt/kernel';

export const ASSIGN_CONTRACTOR_DOCUMENT_REVIEW_PERMISSION = 'onboarding.contractor.document_review.assign';
export type AssignContractorDocumentReviewInput = {
  readonly onboardingId: string;
  readonly engagementId: string;
  readonly documentIds: readonly string[];
  readonly instructions: string;
};
export type ContractorDocumentReview = AssignContractorDocumentReviewInput & {
  readonly id: string;
  readonly contractorPrincipalId: PrincipalId;
  readonly status: 'outstanding';
};

export interface ContractorDocumentReviewRepository {
  assign(context: ExecutionContext, input: AssignContractorDocumentReviewInput): Promise<ContractorDocumentReview | undefined>;
  listOwn(context: ExecutionContext): Promise<readonly ContractorDocumentReview[]>;
  findOwn(context: ExecutionContext, reviewId: string): Promise<ContractorDocumentReview | undefined>;
}

const UUID = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
function object(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}
function text(value: unknown, max: number) {
  return typeof value === 'string' && value.length <= max && !value.includes('\0') ? value.trim() || undefined : undefined;
}

export async function assignContractorDocumentReview(
  context: ExecutionContext,
  value: unknown,
  repository: ContractorDocumentReviewRepository,
): Promise<Result<ContractorDocumentReview>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes(ASSIGN_CONTRACTOR_DOCUMENT_REVIEW_PERMISSION)) {
    return err({ code: 'forbidden' });
  }
  const input = object(value);
  const onboardingId = input.onboardingId;
  const engagementId = input.engagementId;
  const instructions = text(input.instructions, 2000);
  if (typeof onboardingId !== 'string' || !UUID.test(onboardingId) || typeof engagementId !== 'string' || !UUID.test(engagementId)
    || !instructions || !Array.isArray(input.documentIds) || !input.documentIds.length || input.documentIds.length > 50
    || input.documentIds.some((id) => typeof id !== 'string' || !UUID.test(id))) {
    return err({ code: 'invalid_input' });
  }
  const assigned = await repository.assign(context, { onboardingId, engagementId, documentIds: input.documentIds as string[], instructions });
  return assigned ? ok(assigned) : err({ code: 'not_found' });
}

export async function listOwnContractorDocumentReviews(context: ExecutionContext, repository: ContractorDocumentReviewRepository) {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  return ok(await repository.listOwn(context));
}

export async function getOwnContractorDocumentReview(
  context: ExecutionContext,
  value: unknown,
  repository: ContractorDocumentReviewRepository,
): Promise<Result<ContractorDocumentReview>> {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const reviewId = object(value).reviewId;
  if (typeof reviewId !== 'string' || !UUID.test(reviewId)) return err({ code: 'invalid_input' });
  const review = await repository.findOwn(context, reviewId);
  return review ? ok(review) : err({ code: 'not_found' });
}
