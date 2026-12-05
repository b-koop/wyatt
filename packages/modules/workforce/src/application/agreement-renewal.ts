import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import { canPublishAgreement, type AgreementPublicationApprovalGate } from './agreement-publication-approval.ts';
import { isDateOnly } from '../domain/employee-profile-status.ts';

export type RecordAgreementTermInput = {
  readonly endsOn: string;
} & (
  | { readonly employeeAgreementId: string; readonly contractorProfileId?: never }
  | { readonly contractorProfileId: string; readonly employeeAgreementId?: never }
);

export interface ReviewAgreementRenewalInput {
  readonly agreementTermId: string;
  readonly proposedEndsOn?: string;
  readonly reminderOn?: string;
}

export type AgreementRenewalReview = {
  readonly reviewId: string;
  readonly agreementTermId: string;
  readonly recordedEndsOn: string;
  readonly proposedEndsOn: string | null;
  readonly reminderOn: string | null;
  readonly renewalStatus: 'not_confirmed';
};

export type OwnContractorRenewalProposal = Omit<AgreementRenewalReview, 'reminderOn' | 'proposedEndsOn'> & {
  readonly proposedEndsOn: string;
};

type RecordedReview = Omit<AgreementRenewalReview, 'renewalStatus'>;

export interface AgreementRenewalRepository {
  recordTerm(context: ExecutionContext, input: RecordAgreementTermInput): Promise<string | undefined>;
  publishContractorRenewal(context: ExecutionContext, reviewId: string): Promise<boolean>;
  findPublishedContractorRenewal(context: ExecutionContext, reviewId: string): Promise<Omit<OwnContractorRenewalProposal, 'renewalStatus'> | undefined>;
  review(context: ExecutionContext, input: ReviewAgreementRenewalInput): Promise<RecordedReview | undefined>;
}

function isId(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);
}

function isDate(value: unknown): value is string {
  return typeof value === 'string' && !value.startsWith('0000') && isDateOnly(value);
}

export async function recordAgreementTerm(
  context: ExecutionContext,
  input: unknown,
  repository: AgreementRenewalRepository,
): Promise<Result<string>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.agreement_term.record')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { employeeAgreementId, contractorProfileId, endsOn } = input as Record<string, unknown>;
  if (!isDate(endsOn)) return err({ code: 'invalid_input' });
  let term: RecordAgreementTermInput;
  if (isId(employeeAgreementId) && contractorProfileId === undefined) {
    term = { employeeAgreementId, endsOn };
  } else if (isId(contractorProfileId) && employeeAgreementId === undefined) {
    term = { contractorProfileId, endsOn };
  } else {
    return err({ code: 'invalid_input' });
  }
  const id = await repository.recordTerm(context, term);
  return id ? ok(id) : err({ code: 'not_found' });
}

export async function reviewAgreementRenewal(
  context: ExecutionContext,
  input: unknown,
  repository: AgreementRenewalRepository,
): Promise<Result<AgreementRenewalReview>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.agreement_renewal.review')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { agreementTermId, proposedEndsOn, reminderOn } = input as Record<string, unknown>;
  if (!isId(agreementTermId) || (proposedEndsOn !== undefined && !isDate(proposedEndsOn))
    || (reminderOn !== undefined && !isDate(reminderOn))) return err({ code: 'invalid_input' });

  const review = await repository.review(context, { agreementTermId, proposedEndsOn, reminderOn });
  return review ? ok({ ...review, renewalStatus: 'not_confirmed' }) : err({ code: 'not_found' });
}

function getReviewId(input: unknown): string | undefined {
  const reviewId = input && typeof input === 'object' && 'reviewId' in input ? input.reviewId : undefined;
  return isId(reviewId) ? reviewId : undefined;
}

export async function publishContractorRenewalProposal(
  context: ExecutionContext,
  input: unknown,
  repository: AgreementRenewalRepository,
  approvalGate?: AgreementPublicationApprovalGate,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workforce.contractor_renewal.publish')) {
    return err({ code: 'forbidden' });
  }
  const reviewId = getReviewId(input);
  if (!reviewId) return err({ code: 'invalid_input' });
  if (!await canPublishAgreement('contracts.contractor_agreement.send', reviewId, approvalGate)) return err({ code: 'conflict' });
  return await repository.publishContractorRenewal(context, reviewId) ? ok(true) : err({ code: 'not_found' });
}

export async function getOwnContractorRenewalProposal(
  context: ExecutionContext,
  input: unknown,
  repository: AgreementRenewalRepository,
): Promise<Result<OwnContractorRenewalProposal>> {
  if (context.principal.kind !== 'user') return err({ code: 'forbidden' });
  const reviewId = getReviewId(input);
  if (!reviewId) return err({ code: 'invalid_input' });
  const proposal = await repository.findPublishedContractorRenewal(context, reviewId);
  return proposal ? ok({ ...proposal, renewalStatus: 'not_confirmed' }) : err({ code: 'not_found' });
}
