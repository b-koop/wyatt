import { err, ok, type ExecutionContext } from '@wyatt/kernel';
import { fields, permitted, readId, readMessage } from './validation.ts';

export type CollectOfferingReviewEvidenceInput = {
  offerId: string;
  reviewReference: string;
  customerFeedback: string;
  deliveryOutcomes: string;
};

export type RecordOfferingReviewDecisionInput = {
  reviewReference: string;
  outcome: 'retain' | 'change' | 'retire';
};

export type OfferingReview = CollectOfferingReviewEvidenceInput & {
  collectedAt: Date;
  decision: { outcome: RecordOfferingReviewDecisionInput['outcome']; decidedAt: Date } | null;
};

type WriteResult = 'recorded' | 'not_found' | 'conflict';

export interface OfferingReviewsRepository {
  collect(context: ExecutionContext, input: CollectOfferingReviewEvidenceInput): Promise<WriteResult>;
  decide(context: ExecutionContext, input: RecordOfferingReviewDecisionInput): Promise<WriteResult>;
  read(context: ExecutionContext, reviewReference: string, assignedOwnerOnly: boolean): Promise<OfferingReview | undefined>;
}

export async function collectOfferingReviewEvidence(context: ExecutionContext, input: unknown, repository: OfferingReviewsRepository) {
  if (!permitted(context, 'commerce.offer.review.record')) return err({ code: 'forbidden' });
  const data = fields(input);
  const offerId = readId(data.offerId);
  const reviewReference = readId(data.reviewReference);
  const customerFeedback = readMessage(data.customerFeedback, 4000);
  const deliveryOutcomes = readMessage(data.deliveryOutcomes, 4000);
  if (!offerId || !reviewReference || !customerFeedback || !deliveryOutcomes) return err({ code: 'invalid_input' });

  const result = await repository.collect(context, { offerId, reviewReference, customerFeedback, deliveryOutcomes });
  return result === 'recorded' ? ok(true as const) : err({ code: result });
}

export async function recordOfferingReviewDecision(context: ExecutionContext, input: unknown, repository: OfferingReviewsRepository) {
  if (!permitted(context, 'commerce.offer.review.record')) return err({ code: 'forbidden' });
  const data = fields(input);
  const reviewReference = readId(data.reviewReference);
  const { outcome } = data;
  if (!reviewReference || (outcome !== 'retain' && outcome !== 'change' && outcome !== 'retire')) return err({ code: 'invalid_input' });

  const result = await repository.decide(context, { reviewReference, outcome });
  return result === 'recorded' ? ok(true as const) : err({ code: result });
}

export async function getOfferingReview(context: ExecutionContext, input: unknown, repository: OfferingReviewsRepository) {
  const reviewer = permitted(context, 'commerce.offer.review.read');
  if (!reviewer && !permitted(context, 'commerce.offer.review.record')) return err({ code: 'forbidden' });
  const reviewReference = readId(fields(input).reviewReference);
  if (!reviewReference) return err({ code: 'invalid_input' });

  const review = await repository.read(context, reviewReference, !reviewer);
  return review ? ok(review) : err({ code: 'not_found' });
}
