import { strict as assert } from 'node:assert';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import type { ExecutionContext } from '@wyatt/kernel';
import { createOfferTerms, getOfferResponseStatus, recordSelectionDecision, respondToOffer, reviewCandidateOffer, sendOffer, submitCandidateApplication, withdrawCandidateApplication } from '../src/application/offers.js';
import type { CandidateApplication, OfferRepository, OfferResponseStatus, OfferTerms, SelectionDecision, SendOfferOutbox } from '../src/application/offer-ports.js';
import type { ApprovalGate, ApprovalGateInput, ApprovalGateResult } from '@wyatt/workflow/contracts';

const now = new Date('2026-05-10T00:00:00.000Z');
const context = (permissions: string[] = [], verifiedContactEmail = 'candidate@example.test'): ExecutionContext => ({
  organizationId: '00000000-0000-4000-8000-000000000001' as ExecutionContext['organizationId'],
  principal: { id: '00000000-0000-4000-8000-000000000002' as ExecutionContext['principal']['id'], kind: 'user', permissions, verifiedContactEmail } as ExecutionContext['principal'],
  now,
});
const vacancyId = '00000000-0000-4000-8000-000000000003';
const applicationId = '00000000-0000-4000-8000-000000000004';
const decisionId = '00000000-0000-4000-8000-000000000005';
const termsId = '00000000-0000-4000-8000-000000000006';
const offerId = '00000000-0000-4000-8000-000000000007';
const application: CandidateApplication = { id: applicationId, organizationId: '00000000-0000-4000-8000-000000000001', vacancyId, candidatePrincipalId: '00000000-0000-4000-8000-000000000002', verifiedEmail: 'candidate@example.test', appliedAt: now };
const decision: SelectionDecision = { id: decisionId, applicationId, decision: 'selected', recordedBy: 'recruiter', recordedAt: now };
const terms: OfferTerms = { id: termsId, selectionDecisionId: decisionId, title: 'Offer', document: 'Exact document version', respondBy: new Date('2026-06-10T00:00:00.000Z'), createdAt: now };

function repository(overrides: Partial<OfferRepository> = {}): OfferRepository & { sent: number; submitted?: { principal: string; email: string }; recorded?: number; } {
  const value = {
    sent: 0,
    submitApplication: async (_org: never, id: string, principal: string, email: string) => { value.submitted = { principal, email }; return id === vacancyId ? application : undefined; },
    withdrawApplication: async (_org: never, id: string) => id === applicationId ? { applicationId, status: 'withdrawn', withdrawnAt: now } : undefined,
    getApplication: async () => application,
    recordSelection: async () => { value.recorded = (value.recorded ?? 0) + 1; return decision; },
    createTerms: async () => terms,
    getDecision: async () => decision,
    getTerms: async () => terms,
    send: async (_org: never, _terms: OfferTerms, _hash: string) => { value.sent += 1; return { offerId, status: 'pending_response' } as OfferResponseStatus; },
    review: async () => ({ title: terms.title, document: terms.document, respondBy: terms.respondBy }),
    respond: async () => ({ offerId, status: 'accepted', respondedAt: now } as OfferResponseStatus),
    status: async () => ({ offerId, status: 'pending_response' } as OfferResponseStatus),
    ...overrides,
  } as OfferRepository & { sent: number; submitted?: { principal: string; email: string }; recorded?: number };
  return value;
}
const all = ['recruiting.application.submit.own', 'recruiting.selection.decision.record', 'recruiting.offer.terms.create', 'recruiting.offer.send', 'recruiting.offer.response.read'];
test('candidate withdrawal requires its own permission and returns a durable withdrawal receipt', async () => {
  assert.deepEqual(await withdrawCandidateApplication(context(), { applicationId }, repository()), { ok: false, error: { code: 'forbidden' } });
  assert.deepEqual(await withdrawCandidateApplication(context(['recruiting.application.withdraw.own']), { applicationId }, repository()), {
    ok: true, value: { applicationId, status: 'withdrawn', withdrawnAt: now },
  });
  assert.deepEqual(await withdrawCandidateApplication(context(['recruiting.application.withdraw.own']), { applicationId }, repository({ withdrawApplication: async () => 'already_decided' })), { ok: false, error: { code: 'conflict' } });
});
const noApproval: ApprovalGate = async ({ action }) => ({ configured: false, status: 'not_required', reasons: [action] });
const pending: ApprovalGateResult = { configured: true, status: 'pending', reasons: ['Hiring manager approval'] };
const satisfied: ApprovalGateResult = { configured: true, status: 'approved', reasons: [] };
test('application submission binds the authenticated principal to its verified email and rejects caller identity', async () => {
  const repo = repository();
  const result = await submitCandidateApplication(context(all), { vacancyId, candidatePrincipalId: 'attacker', email: 'attacker@example.test' }, repo);
  assert.equal(result.ok, false);
  const submitted = await submitCandidateApplication(context(all), { vacancyId }, repo);
  assert.equal(submitted.ok, true);
  assert.deepEqual(repo.submitted, { principal: context(all).principal.id, email: 'candidate@example.test' });
});

test('application submission requires a user permission and valid verified email', async () => {
  assert.deepEqual(await submitCandidateApplication({ ...context(all), principal: { ...context(all).principal, kind: 'worker' as never } }, { vacancyId }, repository()), { ok: false, error: { code: 'forbidden' } });
  assert.deepEqual(await submitCandidateApplication(context(all, 'not-an-email'), { vacancyId }, repository()), { ok: false, error: { code: 'invalid_input' } });
});

test('selection decisions require permission and return not found for a missing application', async () => {
  assert.deepEqual(await recordSelectionDecision(context(), { applicationId, decision: 'selected' }, repository()), { ok: false, error: { code: 'forbidden' } });
  const repo = repository({ recordSelection: async () => undefined });
  assert.deepEqual(await recordSelectionDecision(context(['recruiting.selection.decision.record']), { applicationId, decision: 'selected' }, repo), { ok: false, error: { code: 'not_found' } });
  assert.deepEqual(await recordSelectionDecision(context(['recruiting.selection.decision.record']), { applicationId, decision: 'selected' }, repository({ recordSelection: async () => 'already_decided' })), { ok: false, error: { code: 'conflict' } });
});

test('offer terms require selected decision and future explicit deadline', async () => {
  assert.deepEqual(await createOfferTerms(context(['recruiting.offer.terms.create']), { selectionDecisionId: decisionId, title: 'Offer', document: 'Terms', respondBy: new Date('2026-05-09T00:00:00Z') }, repository()), { ok: false, error: { code: 'invalid_input' } });
  assert.deepEqual(await createOfferTerms(context(['recruiting.offer.terms.create']), { selectionDecisionId: decisionId, title: 'Offer', document: 'Terms', respondBy: terms.respondBy }, repository({ getDecision: async () => ({ ...decision, decision: 'not_selected' }) })), { ok: false, error: { code: 'conflict' } });
});

test('missing selection and terms approvals prevent offer and outbox persistence', async () => {
  const repo = repository();
  const events: unknown[] = [];
  const outbox: SendOfferOutbox = async (event) => { events.push(event); };
  const result = await sendOffer(context(['recruiting.offer.send']), { offerTermsId: termsId }, repo, noApproval, outbox);
  assert.deepEqual(result, { ok: false, error: { code: 'conflict', details: { missingApprovals: ['recruiting.selection.approve', 'recruiting.offer.terms.approve'] } } });
  assert.equal(repo.sent, 0);
  assert.deepEqual(events, []);
});


test('offer cannot be sent unless selection and terms each have an approved configured policy', async () => {
  for (const unapprovedAction of ['recruiting.selection.approve', 'recruiting.offer.terms.approve']) {
    const repo = repository();
    const events: unknown[] = [];
    const gate: ApprovalGate = async ({ action }) => action === unapprovedAction ? pending : satisfied;
    const result = await sendOffer(context(['recruiting.offer.send']), { offerTermsId: termsId }, repo, gate, async (event) => { events.push(event); });
    assert.deepEqual(result, {
      ok: false,
      error: { code: 'conflict', details: { missingApprovals: ['Hiring manager approval'] } },
    });
    assert.equal(repo.sent, 0);
    assert.deepEqual(events, []);
  }
});



test('successful send checks both approvals, emits the exact outbox type, and does not expose token', async () => {
  const repo = repository();
  const events: { id: string; type: string; aggregateId: string; occurredAt: Date; payload: { token: string; destinationEmail: string; respondBy: Date } }[] = [];
  const gateInputs: unknown[] = [];
  const gate: ApprovalGate = async (input: ApprovalGateInput) => { gateInputs.push(input); return satisfied; };
  const outbox: SendOfferOutbox = async (event) => { events.push(event as typeof events[number]); };
  const result = await sendOffer(context(['recruiting.offer.send']), { offerTermsId: termsId }, repo, gate, outbox);
  assert.deepEqual(gateInputs, [{ action: 'recruiting.selection.approve', subjectId: decisionId }, { action: 'recruiting.offer.terms.approve', subjectId: termsId }]);
  assert.equal(result.ok, true);
  assert.equal(result.ok && 'token' in result.value, false);
  assert.equal(events[0]?.type, 'recruiting.offer-sent.v1');
  assert.equal(events[0]?.aggregateId, offerId);
  assert.equal(events[0]?.payload.destinationEmail, application.verifiedEmail);
  assert.equal(Buffer.from(events[0]!.payload.token, 'base64url').length, 32);
});

test('candidate can review terms without consuming token and then respond once', async () => {
  const token = 'candidate-token';
  let storedHash = createHash('sha256').update(token).digest('hex');
  let consumed = false;
  const repo = repository({
    review: async (_org, id, hash) => id === offerId && hash === storedHash && !consumed ? { title: terms.title, document: terms.document, respondBy: terms.respondBy } : undefined,
    respond: async (_org, id, hash) => { if (id !== offerId || hash !== storedHash || consumed) return undefined; consumed = true; storedHash = ''; return { offerId, status: 'accepted', respondedAt: now }; },
  });
  assert.deepEqual(await reviewCandidateOffer(context(), { offerId, token }, repo), { ok: true, value: { title: 'Offer', document: 'Exact document version', respondBy: terms.respondBy } });
  assert.equal(consumed, false);
  assert.equal((await respondToOffer(context(), { offerId, token, response: 'accepted' }, repo)).ok, true);
  assert.deepEqual(await respondToOffer(context(), { offerId, token, response: 'accepted' }, repo), { ok: false, error: { code: 'not_found' } });
});

test('wrong token is not found and expired candidate response conflicts', async () => {
  const token = 'candidate-token';
  const hash = createHash('sha256').update(token).digest('hex');
  const repo = repository({
    review: async () => undefined,
    respond: async (_org, _id, actualHash) => actualHash === hash ? 'expired' : undefined,
  });
  assert.deepEqual(await reviewCandidateOffer(context(), { offerId, token: 'wrong' }, repo), { ok: false, error: { code: 'not_found' } });
  assert.deepEqual(await respondToOffer(context(), { offerId, token, response: 'declined' }, repo), { ok: false, error: { code: 'conflict' } });
});

test('recruiter response status requires user authorization', async () => {
  assert.deepEqual(await getOfferResponseStatus(context(), { offerId }, repository()), { ok: false, error: { code: 'forbidden' } });
  assert.deepEqual(await getOfferResponseStatus(context(['recruiting.offer.response.read']), { offerId }, repository()), { ok: true, value: { offerId, status: 'pending_response' } });
});
