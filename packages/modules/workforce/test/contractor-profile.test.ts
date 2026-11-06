import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { ExecutionContext } from '@wyatt/kernel';
import {
  createContractorProfile,
  listPendingContractorClassificationReviews,
} from '../src/application/create-contractor-profile.js';
import type { CreateContractorProfileInput, ContractorProfile, ContractorClassificationReview } from '../src/index.js';

const context: ExecutionContext = {
  organizationId: 'organization-a' as ExecutionContext['organizationId'],
  principal: {
    id: 'administrator-a' as ExecutionContext['principal']['id'],
    kind: 'user',
    permissions: ['workforce.contractor_profile.create'],
  },
  now: new Date('2026-01-01T00:00:00.000Z'),
};

const details: CreateContractorProfileInput = {
  personId: 'person-a',
  workDetails: 'Deliver payroll migration',
  occupation: 'Payroll systems consultant',
};

test('records a contractor profile with undetermined legal status and a pending qualified review', async () => {
  let persisted: ContractorProfile | undefined;
  const result = await createContractorProfile(context, details, {
    async create(organizationId, input) {
      persisted = {
        id: 'profile-a',
        organizationId,
        ...input,
        engagementCategory: 'contractor',
        legalClassification: null,
        classificationReviewStatus: 'pending',
      };
      return persisted;
    },
    async listPending() { return []; },
  });

  assert.deepEqual(result, {
    ok: true,
    value: {
      id: 'profile-a',
      organizationId: 'organization-a',
      ...details,
      engagementCategory: 'contractor',
      legalClassification: null,
      classificationReviewStatus: 'pending',
    },
  });
  assert.deepEqual(persisted, result.ok ? result.value : undefined);
});

test('does not create a contractor profile without the profile-creation permission', async () => {
  let persisted = false;
  const result = await createContractorProfile({
    ...context,
    principal: { ...context.principal, permissions: [] },
  }, details, {
    async create(organizationId, input) {
      persisted = true;
      return {
        id: 'profile-a', organizationId, ...input, engagementCategory: 'contractor',
        legalClassification: null, classificationReviewStatus: 'pending',
      };
    },
    async listPending() { return []; },
  });

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(persisted, false);
});

test('does not expose pending contractor classifications without reviewer permission', async () => {
  let queried = false;
  const result = await listPendingContractorClassificationReviews(context, {
    async create(organizationId, input) {
      return {
        id: 'profile-a', organizationId, ...input, engagementCategory: 'contractor',
        legalClassification: null, classificationReviewStatus: 'pending',
      };
    },
    async listPending() {
      queried = true;
      return [{ id: 'review-a', profileId: 'profile-a', status: 'pending' } satisfies ContractorClassificationReview];
    },
  });

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(queried, false);
});
