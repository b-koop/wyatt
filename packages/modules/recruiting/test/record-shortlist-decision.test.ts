import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { ExecutionContext } from '@wyatt/kernel';
import { recordShortlistDecision } from '../src/application/record-shortlist-decision.js';
import type { ShortlistDecisionInput, ShortlistDecision, ShortlistRepository } from '../src/application/shortlist-ports.js';

const context: ExecutionContext = {
  organizationId: 'organization-a' as ExecutionContext['organizationId'],
  principal: { id: 'recruiter-a' as ExecutionContext['principal']['id'], kind: 'user', permissions: ['recruiting.shortlist.record'] },
  now: new Date('2026-01-03T00:00:00.000Z'),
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

function createRepository(): ShortlistRepository & { decisions: ShortlistDecision[] } {
  const repository: ShortlistRepository & { decisions: ShortlistDecision[] } = {
    decisions: [],
    async getPublishedVacancy(organizationId, vacancyId) {
      return organizationId === 'organization-a' && vacancyId === vacancy.id ? vacancy : undefined;
    },
    async getDecision() { return undefined; },
    async recordDecision(organizationId, input, publishedCriteria, recordedAt) {
      const decision = {
        id: `decision-${this.decisions.length + 1}`,
        organizationId,
        vacancyId: input.vacancyId,
        applicationId: input.applicationId,
        criteria: publishedCriteria,
        decision: input.decision,
        reason: input.reason,
        evidence: input.evidence,
        recordedAt,
      };
      this.decisions.push(decision);
      return decision;
    },
  };
  return repository;
}

function input(applicationId: string): ShortlistDecisionInput {
  return {
    vacancyId: vacancy.id,
    applicationId,
    decision: 'shortlisted',
    reason: 'The recorded evidence supports the job-related criteria.',
    evidence: [
      { criterion: criteria[0]!, evidence: 'Led employee relations case reviews.' },
      { criterion: criteria[1]!, evidence: 'Managed HR operations service delivery.' },
    ],
  };
}

test('a recruiter records job-related shortlist evidence using the same published criteria for each application', async () => {
  const repository = createRepository();
  const first = await recordShortlistDecision(context, input('00000000-0000-4000-8000-000000000011'), repository);
  const second = await recordShortlistDecision(context, input('00000000-0000-4000-8000-000000000012'), repository);

  assert.equal(first.ok, true);
  assert.equal(second.ok, true);
  assert.deepEqual(repository.decisions.map(({ criteria: recordedCriteria, evidence }) => ({ criteria: recordedCriteria, evidence })), [
    {
      criteria,
      evidence: input('application').evidence,
    },
    {
      criteria,
      evidence: input('application').evidence,
    },
  ]);
  assert.deepEqual(first.ok && first.value.reason, 'The recorded evidence supports the job-related criteria.');
  assert.deepEqual(second.ok && second.value.reason, 'The recorded evidence supports the job-related criteria.');
});

test('a shortlist decision cannot cite evidence outside the vacancy criteria', async () => {
  let persisted = false;
  const repository: ShortlistRepository = {
    async getPublishedVacancy() { return vacancy; },
    async getDecision() { return undefined; },
    async recordDecision() {
      persisted = true;
      throw new Error('A decision using non-vacancy criteria must not be stored');
    },
  };
  const invalid = { ...input('00000000-0000-4000-8000-000000000011'), evidence: [{ criterion: 'Personal similarity', evidence: 'Not job-related' }] };
  const result = await recordShortlistDecision(context, invalid, repository);

  assert.deepEqual(result, { ok: false, error: { code: 'invalid_input' } });
  assert.equal(persisted, false);
});

test('a person without shortlist-recording authority cannot record an application decision', async () => {
  let read = false;
  const repository: ShortlistRepository = {
    async getPublishedVacancy() { read = true; return vacancy; },
    async getDecision() { return undefined; },
    async recordDecision() { throw new Error('An unauthorized decision must not be stored'); },
  };
  const result = await recordShortlistDecision({
    ...context,
    principal: { ...context.principal, permissions: [] },
  }, input('00000000-0000-4000-8000-000000000011'), repository);

  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(read, false);
});
