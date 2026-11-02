import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { ExecutionContext } from '@wyatt/kernel';
import { recordAssessmentOutcome } from '../src/application/record-assessment-outcome.js';
import type { AssessmentDecision, AssessmentDecisionInput, AssessmentRepository } from '../src/application/assessment-ports.js';

const context: ExecutionContext = {
  organizationId: 'organization-a' as ExecutionContext['organizationId'],
  principal: { id: 'recruiter-a' as ExecutionContext['principal']['id'], kind: 'user', permissions: ['recruiting.assessment.record'] },
  now: new Date('2026-01-04T00:00:00.000Z'),
};

const criteria = ['Employee relations experience', 'HR operations leadership'];
const vacancy = {
  id: '00000000-0000-4000-8000-000000000002',
  requisitionId: '00000000-0000-4000-8000-000000000001',
  roleTitle: 'People Operations Manager',
  location: 'Denver, Colorado',
  essentialCriteria: criteria,
  applicationSteps: ['Submit a resume'],
  applicationRoute: 'https://jobs.example.test/apply',
  accessNeedsContact: 'https://jobs.example.test/accessibility',
  publishedAt: new Date('2026-01-02T00:00:00.000Z'),
};

function createRepository(): AssessmentRepository & { decisions: AssessmentDecision[] } {
  const repository: AssessmentRepository & { decisions: AssessmentDecision[] } = {
    decisions: [],
    async getPublishedVacancy(organizationId, vacancyId) {
      return organizationId === 'organization-a' && vacancyId === vacancy.id ? vacancy : undefined;
    },
    async recordOutcome(organizationId, input, publishedCriteria, recordedAt) {
      const decision: AssessmentDecision = {
        id: `assessment-${this.decisions.length + 1}`,
        organizationId,
        vacancyId: input.vacancyId,
        applicationId: input.applicationId,
        criteria: publishedCriteria,
        evidence: input.evidence,
        outcome: input.outcome,
        ...(input.requiredReviewerId ? { requiredReviewerId: input.requiredReviewerId } : {}),
        recordedAt,
      };
      this.decisions.push(decision);
      return decision;
    },
  };
  return repository;
}

function input(requiredReviewerId?: string): AssessmentDecisionInput {
  return {
    vacancyId: vacancy.id,
    applicationId: '00000000-0000-4000-8000-000000000021',
    outcome: 'Advance to final interview',
    evidence: [
      { criterion: criteria[0]!, evidence: 'Led employee relations case reviews.' },
      { criterion: criteria[1]!, evidence: 'Managed HR operations service delivery.' },
    ],
    ...(requiredReviewerId ? { requiredReviewerId } : {}),
  };
}

test('a recruiter records assessment criteria, evidence, outcome, and the required reviewer', async () => {
  const repository = createRepository();
  const result = await recordAssessmentOutcome(context, input('reviewer-a'), repository);

  assert.deepEqual(result, {
    ok: true,
    value: {
      id: 'assessment-1',
      organizationId: 'organization-a',
      vacancyId: vacancy.id,
      applicationId: '00000000-0000-4000-8000-000000000021',
      criteria,
      evidence: input().evidence,
      outcome: 'Advance to final interview',
      requiredReviewerId: 'reviewer-a',
      recordedAt: context.now,
    },
  });
});

test('an assessment outcome without a required reviewer does not invent one', async () => {
  const repository = createRepository();
  const result = await recordAssessmentOutcome(context, input(), repository);

  assert.equal(result.ok, true);
  assert.equal(result.ok && 'requiredReviewerId' in result.value, false);
  assert.deepEqual(repository.decisions[0]?.criteria, criteria);
});

test('an assessment outcome cannot cite evidence outside the vacancy criteria', async () => {
  let persisted = false;
  const repository: AssessmentRepository = {
    async getPublishedVacancy() { return vacancy; },
    async recordOutcome() {
      persisted = true;
      throw new Error('An assessment using unpublished criteria must not be stored');
    },
  };
  const invalid = { ...input(), evidence: [{ criterion: 'Interview personality', evidence: 'Not a vacancy criterion' }] };
  const result = await recordAssessmentOutcome(context, invalid, repository);

  assert.deepEqual(result, { ok: false, error: { code: 'invalid_input' } });
  assert.equal(persisted, false);
});

test('a person without assessment-recording authority cannot record an outcome', async () => {
  let read = false;
  const repository: AssessmentRepository = {
    async getPublishedVacancy() { read = true; return vacancy; },
    async recordOutcome() { throw new Error('An unauthorized assessment outcome must not be stored'); },
  };
  const result = await recordAssessmentOutcome({
    ...context,
    principal: { ...context.principal, permissions: [] },
  }, input(), repository);

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(read, false);
});
