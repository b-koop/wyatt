import type { OrganizationId, PrincipalId } from '@wyatt/kernel';

export interface CandidateApplication { readonly id: string; readonly organizationId: string; readonly vacancyId: string; readonly candidatePrincipalId: string; readonly verifiedEmail: string; readonly appliedAt: Date }
export interface CandidateApplicationWithdrawal { readonly applicationId: string; readonly status: 'withdrawn'; readonly withdrawnAt: Date }
export interface WithdrawCandidateApplicationInput { readonly applicationId: string }
export interface SelectionDecision { readonly id: string; readonly applicationId: string; readonly decision: 'selected' | 'not_selected'; readonly recordedBy: string; readonly recordedAt: Date }
export interface OfferTerms { readonly id: string; readonly selectionDecisionId: string; readonly title: string; readonly document: string; readonly respondBy: Date; readonly createdAt: Date }
export type OfferResponse = 'accepted' | 'declined' | 'requests_changes';
export type OfferStatus = 'pending_response' | OfferResponse;
export interface OfferResponseStatus { readonly offerId: string; readonly status: OfferStatus; readonly respondedAt?: Date }
export interface CandidateOffer { readonly title: string; readonly document: string; readonly respondBy: Date }
export interface SubmitCandidateApplicationInput { readonly vacancyId: string }
export interface RecordSelectionDecisionInput { readonly applicationId: string; readonly decision: 'selected' | 'not_selected' }
export interface CreateOfferTermsInput { readonly selectionDecisionId: string; readonly title: string; readonly document: string; readonly respondBy: Date }
export interface SendOfferInput { readonly offerTermsId: string }
export interface ReviewCandidateOfferInput { readonly offerId: string; readonly token: string }
export interface RespondToOfferInput { readonly offerId: string; readonly token: string; readonly response: OfferResponse }
export interface GetOfferResponseStatusInput { readonly offerId: string }
export interface OfferRepository {
  submitApplication(organizationId: OrganizationId, vacancyId: string, candidatePrincipalId: PrincipalId, verifiedEmail: string, at: Date): Promise<CandidateApplication | 'closed' | undefined>;
  withdrawApplication(organizationId: OrganizationId, applicationId: string, candidatePrincipalId: PrincipalId, at: Date): Promise<CandidateApplicationWithdrawal | 'already_withdrawn' | 'already_decided' | undefined>;
  recordSelection(organizationId: OrganizationId, applicationId: string, decision: 'selected' | 'not_selected', recordedBy: PrincipalId, at: Date): Promise<SelectionDecision | 'already_decided' | undefined>;
  createTerms(organizationId: OrganizationId, selectionDecisionId: string, title: string, document: string, respondBy: Date, at: Date): Promise<OfferTerms | undefined>;
  getDecision(organizationId: OrganizationId, id: string): Promise<SelectionDecision | undefined>;
  getTerms(organizationId: OrganizationId, id: string): Promise<OfferTerms | undefined>;
  send(organizationId: OrganizationId, terms: OfferTerms, tokenHash: string, at: Date): Promise<OfferResponseStatus | undefined>;
  getApplication(organizationId: OrganizationId, id: string): Promise<CandidateApplication | undefined>;
  review(organizationId: OrganizationId, offerId: string, tokenHash: string, at: Date): Promise<CandidateOffer | undefined>;
  respond(organizationId: OrganizationId, offerId: string, tokenHash: string, response: OfferResponse, at: Date): Promise<OfferResponseStatus | 'expired' | undefined>;
  status(organizationId: OrganizationId, offerId: string): Promise<OfferResponseStatus | undefined>;
}
export type SendOfferOutbox = (event: { readonly id: string; readonly type: 'recruiting.offer-sent.v1'; readonly aggregateId: string; readonly occurredAt: Date; readonly payload: { readonly offerId: string; readonly token: string; readonly destinationEmail: string; readonly respondBy: Date } }) => Promise<void>;
