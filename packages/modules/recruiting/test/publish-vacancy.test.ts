import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { ApprovalGate, ApprovalGateResult } from '@wyatt/workflow/contracts';
import type { ExecutionContext } from '@wyatt/kernel';
import { getPublishedVacancy } from '../src/application/get-published-vacancy.js';
import { publishVacancy } from '../src/application/publish-vacancy.js';
import type { PublicationInput, PublishedVacancy, VacancyRepository } from '../src/application/vacancy-ports.js';

const recruiterContext: ExecutionContext = {
  organizationId: 'organization-a' as ExecutionContext['organizationId'],
  principal: { id: 'recruiter-a' as ExecutionContext['principal']['id'], kind: 'user', permissions: ['recruiting.vacancy.publish'] },
  now: new Date('2026-01-02T00:00:00.000Z'),
};

const requisition = {
  id: '00000000-0000-4000-8000-000000000001',
  organizationId: 'organization-a',
  roleTitle: 'People Operations Manager',
  approvedBudgetReference: 'internal-budget-reference',
  location: 'Denver, Colorado',
  hiringManagerId: 'manager-a',
  status: 'sourcing' as const,
  openedAt: new Date('2026-01-01T00:00:00.000Z'),
};

const publication: PublicationInput = {
  requisitionId: requisition.id,
  essentialCriteria: ['Employee relations experience', 'HR operations leadership'],
  applicationSteps: ['Submit a resume', 'Complete the online application'],
  applicationRoute: 'https://jobs.example.test/apply/people-operations-manager',
  accessNeedsContact: 'accessibility@example.test',
};

function repository(): VacancyRepository & { published?: PublishedVacancy } {
  const state: VacancyRepository & { published?: PublishedVacancy } = {
    async getRequisition(organizationId, requisitionId) {
      return organizationId === requisition.organizationId && requisitionId === requisition.id ? requisition : undefined;
    },
    async publish(organizationId, input, publishedAt) {
      const view: PublishedVacancy = {
        id: '00000000-0000-4000-8000-000000000002',
        requisitionId: requisition.id,
        roleTitle: requisition.roleTitle,
        location: requisition.location,
        essentialCriteria: input.essentialCriteria,
        applicationSteps: input.applicationSteps,
        applicationRoute: input.applicationRoute,
        accessNeedsContact: input.accessNeedsContact,
        publishedAt,
        ...(input.closesAt ? { closesAt: input.closesAt } : {}),
      };
      state.published = organizationId === requisition.organizationId ? view : undefined;
      return view;
    },
    async getPublished(organizationId, vacancyId) {
      return organizationId === requisition.organizationId && state.published?.id === vacancyId ? state.published : undefined;
    },
  };
  return state;
}

test('an authorized recruiter publishes approved criteria, application steps, and an access-needs contact for candidates', async () => {
  const store = repository();
  const approved: ApprovalGateResult = { configured: true, status: 'approved', reasons: [] };
  const published = await publishVacancy(recruiterContext, publication, store, async () => approved);

  assert.deepEqual(published, {
    ok: true,
    value: {
      id: '00000000-0000-4000-8000-000000000002',
      requisitionId: requisition.id,
      roleTitle: requisition.roleTitle,
      location: requisition.location,
      essentialCriteria: publication.essentialCriteria,
      applicationSteps: publication.applicationSteps,
      applicationRoute: publication.applicationRoute,
      accessNeedsContact: publication.accessNeedsContact,
      publishedAt: recruiterContext.now,
    },
  });
  assert.equal(published.ok && 'approvedBudgetReference' in published.value, false);
  assert.equal(published.ok && 'hiringManagerId' in published.value, false);
  if (!published.ok) return;

  const candidateView = await getPublishedVacancy({
    ...recruiterContext,
    principal: { id: 'candidate-a' as ExecutionContext['principal']['id'], kind: 'user', permissions: [] },
  }, published.value.id, store);
  assert.deepEqual(candidateView, published);
});

test('a vacancy cannot be published when its closing time is equal to or earlier than publication time', async (t) => {
  const approved: ApprovalGateResult = { configured: true, status: 'approved', reasons: [] };

  for (const [label, closesAt] of [
    ['equal', recruiterContext.now],
    ['earlier', new Date(recruiterContext.now.getTime() - 1)],
  ] as const) {
    await t.test(label, async () => {
      const store = repository();
      const result = await publishVacancy(
        recruiterContext,
        { ...publication, closesAt },
        store,
        async () => approved,
      );

      assert.equal(result.ok, false);
      assert.equal(store.published, undefined);
    });
  }
});

test('a configured pending organization approval prevents publication and reports reasons', async () => {
  const store = repository();
  const pending: ApprovalGateResult = { configured: true, status: 'pending', reasons: ['Hiring manager approval'] };
  const approvalGate: ApprovalGate = async () => pending;
  const result = await publishVacancy(recruiterContext, publication, store, approvalGate);
  assert.deepEqual(result, {
    ok: false,
    error: { code: 'conflict', details: { missingApprovals: ['Hiring manager approval'] } },
  });
  assert.equal(store.published, undefined);
});

test('a person without vacancy-publishing authority cannot publish a requisition', async () => {
  let persisted = false;
  const store: VacancyRepository = {
    async getRequisition() { return requisition; },
    async publish() {
      persisted = true;
      throw new Error('A recruiter without publication authority must not persist a vacancy');
    },
    async getPublished() { return undefined; },
  };

  const result = await publishVacancy({
    ...recruiterContext,
    principal: { ...recruiterContext.principal, permissions: [] },
  }, publication, store, async () => ({ configured: true, status: 'approved', reasons: [] }));
  assert.deepEqual(result, { ok: false, error: { code: 'forbidden' } });
  assert.equal(persisted, false);
});

test('a future vacancy closing time is included in the candidate publication', async () => {
  const store = repository();
  const closesAt = new Date(recruiterContext.now.getTime() + 60_000);
  const result = await publishVacancy(
    recruiterContext,
    { ...publication, closesAt },
    store,
    async () => ({ configured: true, status: 'approved', reasons: [] }),
  );

  assert.deepEqual(result, {
    ok: true,
    value: { ...store.published, closesAt },
  });
});

test('a vacancy cannot be published at or after its closing time', async (t) => {
  for (const [label, closesAt] of [
    ['equal', recruiterContext.now],
    ['earlier', new Date(recruiterContext.now.getTime() - 1)],
  ] as const) {
    await t.test(label, async () => {
      const store = repository();
      const result = await publishVacancy(
        recruiterContext,
        { ...publication, closesAt },
        store,
        async () => ({ configured: true, status: 'approved', reasons: [] }),
      );

      assert.deepEqual(result, { ok: false, error: { code: 'invalid_input' } });
      assert.equal(store.published, undefined);
    });
  }
});
