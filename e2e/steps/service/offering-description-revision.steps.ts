import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';
import type { ExecutionContext } from '@wyatt/kernel';
import type { CommerceScenario } from '../../support/commerce-scenario';
import { Given, When, Then } from '../../support/fixtures';

const revisions = new WeakMap<CommerceScenario, Awaited<ReturnType<CommerceScenario['prepareAccounts']>> & {
  offerId: string;
  revisionReference: string;
  owner: ExecutionContext;
  reader: ExecutionContext;
}>();
const description = 'Installation kit with printed instructions.';
const revised = 'Installation kit with illustrated setup instructions.';
const effectiveDate = '2026-01-23';
const effectiveAt = new Date(`${effectiveDate}T00:00:00Z`);
const publicationTime = new Date('2026-01-22T10:00:00Z');
const accepted = { ok: true, value: true };
const missing = { ok: false, error: { code: 'not_found' } };
const forbidden = { ok: false, error: { code: 'forbidden' } };

function revisionFor(scenario: CommerceScenario) {
  const offering = revisions.get(scenario);
  if (!offering) throw new Error('Expected an offering with an approved description change');
  return offering;
}

Given('an offering has an approved change, plus an effective date', async ({ commerceScenario }) => {
  const actors = await commerceScenario.prepareAccounts();
  const { commerce, publisher, sales, customer } = actors;
  const offerId = randomUUID();
  const revisionReference = randomUUID();
  const owner = { ...publisher, now: publicationTime, principal: { ...publisher.principal, permissions: ['commerce.offer.revision.publish'] } };
  const reviewer = { ...sales, principal: { ...sales.principal, permissions: ['commerce.offer.revision.approve'] } };
  const reader = { ...sales, now: publicationTime, principal: { ...sales.principal, permissions: ['commerce.offer.revision.read'] } };
  expect(await commerce.publishOrderOffer(publisher, {
    offerId, product: 'Installation kit', description, availableQuantity: 1, unitPriceMinor: 12_500,
    currency: 'USD', deliveryDate: '2026-01-27',
  })).toEqual(accepted);
  expect(await commerce.publishApprovedOfferingRevision(owner, { revisionReference })).toEqual(missing);
  const approval = { offerId, revisionReference, description: revised, effectiveDate };
  expect(await commerce.approveOfferingRevision(customer, approval)).toEqual(forbidden);
  expect(await commerce.approveOfferingRevision(reviewer, approval)).toEqual(accepted);
  expect(await commerce.approveOfferingRevision(reviewer, { ...approval, description: 'Different wording' }))
    .toEqual({ ok: false, error: { code: 'conflict' } });
  expect(await commerce.getOfferingDescriptionVersions(reader, { offerId })).toMatchObject({
    ok: true, value: { versions: [{ revisionReference: null, description, status: 'current' }] },
  });
  revisions.set(commerceScenario, { ...actors, offerId, revisionReference, owner, reader });
});

When('the offering owner publishes the revised description', async ({ commerceScenario }) => {
  const { commerce, owner, sales, revisionReference } = revisionFor(commerceScenario);
  const nonOwner = { ...owner, principal: { ...owner.principal, id: sales.principal.id } };
  expect(await commerce.publishApprovedOfferingRevision(nonOwner, { revisionReference })).toEqual(missing);
  expect(await Promise.all([
    commerce.publishApprovedOfferingRevision(owner, { revisionReference }),
    commerce.publishApprovedOfferingRevision(owner, { revisionReference }),
  ])).toEqual([accepted, accepted]);
});

Then('the revised description shows its effective date', async ({ commerceScenario }) => {
  const { commerce, offerId, reader, revisionReference } = revisionFor(commerceScenario);
  expect(await commerce.getOfferingDescriptionVersions(reader, { offerId })).toMatchObject({
    ok: true, value: {
      versions: [
        { revisionReference, description: revised, effectiveDate, status: 'scheduled' },
        { revisionReference: null, description, status: 'current' },
      ],
    },
  });
});

Then('authorized sales users can distinguish it from the prior version', async ({ commerceScenario }) => {
  const { commerce, offerId, reader, customer, revisionReference } = revisionFor(commerceScenario);
  expect(await commerce.getOfferingDescriptionVersions(customer, { offerId })).toEqual(forbidden);
  expect(await commerce.getOfferingDescriptionVersions({
    ...reader, organizationId: randomUUID() as ExecutionContext['organizationId'],
  }, { offerId })).toEqual(missing);
  expect(await commerce.getOfferingDescriptionVersions({ ...reader, now: effectiveAt }, { offerId })).toEqual({
    ok: true, value: {
      offerId, product: 'Installation kit',
      versions: [
        { revisionReference, description: revised, effectiveDate, status: 'current' },
        { revisionReference: null, description, effectiveDate: '2026-01-20', status: 'superseded' },
      ],
    },
  });
});
