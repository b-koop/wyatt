import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { ApprovalGate } from '@wyatt/workflow/contracts';
import type { CandidateApplicationWithdrawal, OfferRepository, OfferResponse, OfferResponseStatus, SendOfferOutbox } from './offer-ports.js';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const record = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const inputObject = (value: unknown, keys: readonly string[]): value is Record<string, unknown> => record(value) && Object.keys(value).length === keys.length && keys.every((key) => key in value);
const allowed = (context: ExecutionContext, permission: string) => context.principal.kind === 'user' && context.principal.permissions.includes(permission);

export async function submitCandidateApplication(context: ExecutionContext, input: unknown, repo: OfferRepository) {
  if (!allowed(context, 'recruiting.application.submit.own')) return err({ code: 'forbidden' });
  if (!inputObject(input, ['vacancyId']) || typeof input.vacancyId !== 'string' || !uuid.test(input.vacancyId)) return err({ code: 'invalid_input' });
  const verifiedEmail = (context.principal as typeof context.principal & { verifiedContactEmail?: unknown }).verifiedContactEmail;
  if (typeof verifiedEmail !== 'string' || !email.test(verifiedEmail)) return err({ code: 'invalid_input' });
  const application = await repo.submitApplication(context.organizationId, input.vacancyId, context.principal.id, verifiedEmail, context.now);
  if (application === 'closed') return err({ code: 'conflict', details: { reason: 'applications_closed' } });
  return application ? ok(application) : err({ code: 'not_found' });
}
export async function withdrawCandidateApplication(context: ExecutionContext, input: unknown, repo: OfferRepository): Promise<Result<CandidateApplicationWithdrawal>> {
  if (!allowed(context, 'recruiting.application.withdraw.own')) return err({ code: 'forbidden' });
  if (!inputObject(input, ['applicationId']) || typeof input.applicationId !== 'string' || !uuid.test(input.applicationId)) return err({ code: 'invalid_input' });
  const result = await repo.withdrawApplication(context.organizationId, input.applicationId, context.principal.id, context.now);
  if (result === 'already_withdrawn' || result === 'already_decided') return err({ code: 'conflict' });
  return result ? ok(result) : err({ code: 'not_found' });
}
export async function recordSelectionDecision(context: ExecutionContext, input: unknown, repo: OfferRepository) {
  if (!allowed(context, 'recruiting.selection.decision.record')) return err({ code: 'forbidden' });
  if (!inputObject(input, ['applicationId', 'decision']) || typeof input.applicationId !== 'string' || !uuid.test(input.applicationId) || !['selected', 'not_selected'].includes(String(input.decision))) return err({ code: 'invalid_input' });
  const decision = await repo.recordSelection(context.organizationId, input.applicationId, input.decision as 'selected' | 'not_selected', context.principal.id, context.now);
  if (decision === 'already_decided') return err({ code: 'conflict' });
  return decision ? ok(decision) : err({ code: 'not_found' });
}
export async function createOfferTerms(context: ExecutionContext, input: unknown, repo: OfferRepository) {
  if (!allowed(context, 'recruiting.offer.terms.create')) return err({ code: 'forbidden' });
  if (!inputObject(input, ['selectionDecisionId', 'title', 'document', 'respondBy']) || typeof input.selectionDecisionId !== 'string' || !uuid.test(input.selectionDecisionId) || typeof input.title !== 'string' || !input.title.trim() || typeof input.document !== 'string' || !input.document.trim() || !(input.respondBy instanceof Date) || !Number.isFinite(input.respondBy.getTime())) return err({ code: 'invalid_input' });
  if (input.respondBy <= context.now) return err({ code: 'invalid_input' });
  const decision = await repo.getDecision(context.organizationId, input.selectionDecisionId);
  if (!decision) return err({ code: 'not_found' });
  if (decision.decision !== 'selected') return err({ code: 'conflict' });
  const terms = await repo.createTerms(context.organizationId, input.selectionDecisionId, input.title, input.document, input.respondBy, context.now);
  return terms ? ok(terms) : err({ code: 'conflict' });
}
export async function sendOffer(context: ExecutionContext, input: unknown, repo: OfferRepository, approvalGate: ApprovalGate, outbox: SendOfferOutbox) {
  if (!allowed(context, 'recruiting.offer.send')) return err({ code: 'forbidden' });
  if (!inputObject(input, ['offerTermsId']) || typeof input.offerTermsId !== 'string' || !uuid.test(input.offerTermsId)) return err({ code: 'invalid_input' });
  const terms = await repo.getTerms(context.organizationId, input.offerTermsId);
  if (!terms) return err({ code: 'not_found' });
  const decision = await repo.getDecision(context.organizationId, terms.selectionDecisionId);
  if (!decision || decision.decision !== 'selected') return err({ code: 'conflict' });
  const [selectionApproval, termsApproval] = await Promise.all([
    approvalGate({ action: 'recruiting.selection.approve', subjectId: decision.id }),
    approvalGate({ action: 'recruiting.offer.terms.approve', subjectId: terms.id }),
  ]);
  const missing = [
    ...(!selectionApproval.configured ? ['recruiting.selection.approve'] : selectionApproval.status !== 'approved' ? [...(selectionApproval.reasons.length ? selectionApproval.reasons : ['recruiting.selection.approve'])] : []),
    ...(!termsApproval.configured ? ['recruiting.offer.terms.approve'] : termsApproval.status !== 'approved' ? [...(termsApproval.reasons.length ? termsApproval.reasons : ['recruiting.offer.terms.approve'])] : []),
  ];
  if (missing.length) return err({ code: 'conflict', details: { missingApprovals: missing } });
  const application = await repo.getApplication(context.organizationId, decision.applicationId);
  if (!application) return err({ code: 'not_found' });
  const token = randomBytes(32).toString('base64url');
  const response = await repo.send(context.organizationId, terms, createHash('sha256').update(token).digest('hex'), context.now);
  if (!response) return err({ code: 'conflict' });
  await outbox({ id: randomUUID(), type: 'recruiting.offer-sent.v1', aggregateId: response.offerId, occurredAt: context.now, payload: { offerId: response.offerId, token, destinationEmail: application.verifiedEmail, respondBy: terms.respondBy } });
  return ok(response);
}
export async function reviewCandidateOffer(context: ExecutionContext, input: unknown, repo: OfferRepository) {
  if (!inputObject(input, ['offerId', 'token']) || typeof input.offerId !== 'string' || !uuid.test(input.offerId) || typeof input.token !== 'string' || !input.token) return err({ code: 'invalid_input' });
  const review = await repo.review(context.organizationId, input.offerId, createHash('sha256').update(input.token).digest('hex'), context.now);
  return review ? ok(review) : err({ code: 'not_found' });
}
export async function respondToOffer(context: ExecutionContext, input: unknown, repo: OfferRepository) {
  if (!inputObject(input, ['offerId', 'token', 'response']) || typeof input.offerId !== 'string' || !uuid.test(input.offerId) || typeof input.token !== 'string' || !input.token || !['accepted', 'declined', 'requests_changes'].includes(String(input.response))) return err({ code: 'invalid_input' });
  const result = await repo.respond(context.organizationId, input.offerId, createHash('sha256').update(input.token).digest('hex'), input.response as OfferResponse, context.now);
  if (result === 'expired') return err({ code: 'conflict' });
  return result ? ok(result) : err({ code: 'not_found' });
}
export async function getOfferResponseStatus(context: ExecutionContext, input: unknown, repo: OfferRepository): Promise<Result<OfferResponseStatus>> {
  if (!allowed(context, 'recruiting.offer.response.read')) return err({ code: 'forbidden' });
  if (!inputObject(input, ['offerId']) || typeof input.offerId !== 'string' || !uuid.test(input.offerId)) return err({ code: 'invalid_input' });
  const status = await repo.status(context.organizationId, input.offerId);
  return status ? ok(status) : err({ code: 'not_found' });
}
