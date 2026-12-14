import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { CommerceScenario } from '../../support/commerce-scenario';
import { Given, When, Then } from '../../support/fixtures';

const reviews = new WeakMap<CommerceScenario, Awaited<ReturnType<CommerceScenario['prepareAccounts']>> & {
  offerId: string;
  reviewReference: string;
  owner: ExecutionContext;
  reviewer: ExecutionContext;
}>();
const customerFeedback = 'Customers requested an easier installation process.';
const decidedAt = new Date('2026-01-21T00:00:00Z');
const deliveryOutcomes = 'Delivery was on time. Two customers needed installation support.';
const accepted = { ok: true, value: true };
const missing = { ok: false, error: { code: 'not_found' } };
const forbidden = { ok: false, error: { code: 'forbidden' } };

function reviewFor(scenario: CommerceScenario) {
  const review = reviews.get(scenario);
  if (!review) throw new Error('Expected a published offering with review evidence');
  return review;
}

Given('the offering owner has collected customer feedback plus delivery outcomes', async ({ commerceScenario }) => {
  const actors = await commerceScenario.prepareAccounts();
  const { commerce, publisher, sales, customer } = actors;
  const offerId = randomUUID();
  const reviewReference = randomUUID();
  const owner = { ...publisher, principal: { ...publisher.principal, permissions: ['commerce.offer.review.record'] } };
  const reviewer = { ...sales, principal: { ...sales.principal, permissions: ['commerce.offer.review.read'] } };
  const nonOwner = { ...owner, principal: { ...owner.principal, id: sales.principal.id } };
  expect(await commerce.publishOrderOffer(publisher, {
    offerId, product: 'Installation kit', availableQuantity: 1, unitPriceMinor: 12_500, currency: 'USD', deliveryDate: '2026-01-27',
  })).toEqual(accepted);

  const evidence = { offerId, reviewReference, customerFeedback, deliveryOutcomes };
  expect(await commerce.collectOfferingReviewEvidence(customer, evidence)).toEqual(forbidden);
  expect(await commerce.collectOfferingReviewEvidence(nonOwner, evidence)).toEqual(missing);
  expect(await commerce.collectOfferingReviewEvidence(owner, evidence)).toEqual(accepted);
  expect(await commerce.collectOfferingReviewEvidence(owner, evidence)).toEqual(accepted);
  expect(await commerce.collectOfferingReviewEvidence(owner, { ...evidence, deliveryOutcomes: 'Replaced evidence' }))
    .toEqual({ ok: false, error: { code: 'conflict' } });
  reviews.set(commerceScenario, { ...actors, offerId, reviewReference, owner, reviewer });
});

When('the owner reviews the offering for continued sale', async ({ commerceScenario }) => {
  const { commerce, offerId, reviewReference, owner } = reviewFor(commerceScenario);
  expect(await commerce.getOfferingReview(owner, { reviewReference })).toEqual({
    ok: true, value: {
      offerId, reviewReference, customerFeedback, deliveryOutcomes, collectedAt: owner.now, decision: null,
    },
  });
});

Then('the owner can record a decision to retain, change, or retire it', async ({ commerceScenario }) => {
  const { commerce, offerId, reviewReference, owner, sales } = reviewFor(commerceScenario);
  const nonOwner = { ...owner, principal: { ...owner.principal, id: sales.principal.id } };
  const decisionOwner = { ...owner, now: decidedAt };
  const decision = { reviewReference, outcome: 'change' as const };
  expect(await commerce.recordOfferingReviewDecision(nonOwner, decision)).toEqual(missing);
  expect(await commerce.recordOfferingReviewDecision({
    ...owner, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, decision)).toEqual(missing);
  expect(await Promise.all([
    commerce.recordOfferingReviewDecision(decisionOwner, decision),
    commerce.recordOfferingReviewDecision(decisionOwner, decision),
  ])).toEqual([accepted, accepted]);
  expect(await commerce.recordOfferingReviewDecision(decisionOwner, { ...decision, outcome: 'retire' }))
    .toEqual({ ok: false, error: { code: 'conflict' } });

  for (const outcome of ['retain', 'retire'] as const) {
    const additionalReview = randomUUID();
    expect(await commerce.collectOfferingReviewEvidence(owner, {
      offerId, reviewReference: additionalReview, customerFeedback, deliveryOutcomes,
    })).toEqual(accepted);
    expect(await commerce.recordOfferingReviewDecision(owner, { reviewReference: additionalReview, outcome })).toEqual(accepted);
    expect(await commerce.getOfferingReview(owner, { reviewReference: additionalReview }))
      .toMatchObject({ ok: true, value: { decision: { outcome } } });
  }
});

Then('the supporting feedback remains available to authorized reviewers', async ({ commerceScenario }) => {
  const { commerce, offerId, reviewReference, owner, reviewer, customer } = reviewFor(commerceScenario);
  expect(await commerce.getOfferingReview(customer, { reviewReference })).toEqual(forbidden);
  expect(await commerce.getOfferingReview({
    ...reviewer, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, { reviewReference })).toEqual(missing);
  expect(await commerce.getOfferingReview(reviewer, { reviewReference }))
    .toMatchObject({ ok: true, value: { decision: null } });
  expect(await commerce.getOfferingReview({ ...reviewer, now: decidedAt }, { reviewReference })).toEqual({
    ok: true, value: {
      offerId, reviewReference, customerFeedback, deliveryOutcomes, collectedAt: owner.now,
      decision: { outcome: 'change', decidedAt },
    },
  });
});
