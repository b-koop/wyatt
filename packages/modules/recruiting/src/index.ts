import { requestRequisition } from './application/request-requisition.ts';
import { getRequisitionRequest } from './application/get-requisition-request.ts';
import { err } from '@wyatt/kernel';
import type { DatabaseTransaction } from '@wyatt/db';
import { getRequisition } from './application/get-requisition.ts';
import { openApprovedRequisition } from './application/open-approved-requisition.ts';
import { PostgresRequisitionRepository } from './infrastructure/postgres-requisition-repository.ts';
import { getPublishedVacancy } from './application/get-published-vacancy.ts';
import { publishVacancy } from './application/publish-vacancy.ts';
import { PostgresVacancyRepository } from './infrastructure/postgres-vacancy-repository.ts';
import { recordShortlistDecision } from './application/record-shortlist-decision.ts';
import { PostgresShortlistRepository } from './infrastructure/postgres-shortlist-repository.ts';
import { getShortlistDecision } from './application/get-shortlist-decision.ts';
import { recordAssessmentOutcome } from './application/record-assessment-outcome.ts';
import { PostgresAssessmentRepository } from './infrastructure/postgres-assessment-repository.ts';
import {
  assignAccommodationCoordinator,
  submitAccommodationRequest,
  getAccommodationRequest,
  respondToAccommodationRequest,
  getAccommodationResponseForCandidate,
} from './application/accommodation.ts';
import { PostgresAccommodationRepository } from './infrastructure/postgres-accommodation-repository.ts';
import type { ApprovalGate } from '@wyatt/workflow/contracts';
import { submitCandidateApplication, withdrawCandidateApplication, recordSelectionDecision, createOfferTerms, sendOffer, reviewCandidateOffer, respondToOffer, getOfferResponseStatus } from './application/offers.ts';
import { PostgresOfferRepository } from './infrastructure/postgres-offer-repository.ts';
import type { SendOfferOutbox } from './application/offer-ports.ts';
import { createLegalHold, releaseLegalHold, purgeRecruitingRecord } from './application/purge-recruiting-record.ts';
import { PostgresRecruitingRecordPurgeRepository } from './infrastructure/postgres-recruiting-record-purge-repository.ts';
export { LEGAL_HOLD_MANAGE_PERMISSION, RECRUITING_RECORD_PURGE_PERMISSION, RECRUITING_RETENTION_PURGE_JOB_NAME, recruitingRecordTypes } from './application/purge-recruiting-record.ts';
export type { RecruitingLegalHold, RecruitingRecordType, RecruitingRecordPurgeResult } from './application/purge-recruiting-record.ts';
export type { RequisitionRequest, RequisitionRequestInput } from './contracts.ts';
export type { ApprovedRequisitionInput, Requisition } from './contracts.ts';
export type { PublicationInput, PublishedVacancy } from './application/vacancy-ports.ts';
export type { ShortlistDecision, ShortlistDecisionInput } from './application/shortlist-ports.ts';
export type { AssessmentDecision, AssessmentDecisionInput } from './application/assessment-ports.ts';
export type {
  AccommodationAssignment,
  AccommodationAssignmentInput,
  AccommodationRequest,
  AccommodationRequestInput,
  AccommodationResponse,
} from './application/accommodation-ports.ts';
export { submitCandidateApplication, withdrawCandidateApplication, recordSelectionDecision, createOfferTerms, sendOffer, reviewCandidateOffer, respondToOffer, getOfferResponseStatus } from './application/offers.ts';
export type { CandidateApplication, CandidateApplicationWithdrawal, SelectionDecision, OfferTerms, OfferResponse, OfferResponseStatus, CandidateOffer, OfferRepository, SendOfferOutbox, SubmitCandidateApplicationInput, WithdrawCandidateApplicationInput, RecordSelectionDecisionInput, CreateOfferTermsInput, SendOfferInput, ReviewCandidateOfferInput, RespondToOfferInput, GetOfferResponseStatusInput } from './application/offer-ports.ts';

export function createRecruitingModule() {
  return {
    operations: {
      requestRequisition: async (context: Parameters<typeof requestRequisition>[0], input: unknown, uow: { readonly transaction: unknown }) =>
        requestRequisition(context, input, new PostgresRequisitionRepository(uow.transaction as DatabaseTransaction)),
      getRequisitionRequest: async (context: Parameters<typeof getRequisitionRequest>[0], input: unknown, uow: { readonly transaction: unknown }) =>
        getRequisitionRequest(context, input, new PostgresRequisitionRepository(uow.transaction as DatabaseTransaction)),
      openApprovedRequisition: async (context: Parameters<typeof openApprovedRequisition>[0], input: unknown, uow: { readonly transaction: unknown }) =>
        openApprovedRequisition(context, input, new PostgresRequisitionRepository(uow.transaction as DatabaseTransaction)),
      getRequisition: async (context: Parameters<typeof getRequisition>[0], input: unknown, uow: { readonly transaction: unknown }) => {
        if (!isGetRequisitionInput(input)) return err({ code: 'invalid_input' });
        return getRequisition(context, input.requisitionId, new PostgresRequisitionRepository(uow.transaction as DatabaseTransaction));
      },
      publishVacancy: async (
        context: Parameters<typeof publishVacancy>[0],
        input: unknown,
        uow: { readonly transaction: unknown; readonly approvalGate?: (input: unknown) => Promise<unknown> },
      ) => publishVacancy(
        context,
        input,
        new PostgresVacancyRepository(uow.transaction as DatabaseTransaction),
        uow.approvalGate as ApprovalGate | undefined,
      ),
      getPublishedVacancy: async (context: Parameters<typeof getPublishedVacancy>[0], input: unknown, uow: { readonly transaction: unknown }) => {
        if (!isGetPublishedVacancyInput(input)) return err({ code: 'invalid_input' });
        return getPublishedVacancy(context, input.vacancyId, new PostgresVacancyRepository(uow.transaction as DatabaseTransaction));
      },
      recordShortlistDecision: async (context: Parameters<typeof recordShortlistDecision>[0], input: unknown, uow: { readonly transaction: unknown }) =>
        recordShortlistDecision(context, input, new PostgresShortlistRepository(uow.transaction as DatabaseTransaction)),
      getShortlistDecision: async (context: Parameters<typeof getShortlistDecision>[0], input: unknown, uow: { readonly transaction: unknown }) => {
        if (!isGetShortlistDecisionInput(input)) return err({ code: 'invalid_input' });
        return getShortlistDecision(context, input.decisionId, new PostgresShortlistRepository(uow.transaction as DatabaseTransaction));
      },
      recordAssessmentOutcome: async (context: Parameters<typeof recordAssessmentOutcome>[0], input: unknown, uow: { readonly transaction: unknown }) =>
        recordAssessmentOutcome(context, input, new PostgresAssessmentRepository(uow.transaction as DatabaseTransaction)),
      assignAccommodationCoordinator: async (context: Parameters<typeof assignAccommodationCoordinator>[0], input: unknown, uow: { readonly transaction: unknown }) =>
        assignAccommodationCoordinator(context, input, new PostgresAccommodationRepository(uow.transaction as DatabaseTransaction)),
      submitAccommodationRequest: async (context: Parameters<typeof submitAccommodationRequest>[0], input: unknown, uow: { readonly transaction: unknown }) =>
        submitAccommodationRequest(context, input, new PostgresAccommodationRepository(uow.transaction as DatabaseTransaction)),
      getAccommodationRequest: async (context: Parameters<typeof getAccommodationRequest>[0], input: unknown, uow: { readonly transaction: unknown }) =>
        getAccommodationRequest(context, input, new PostgresAccommodationRepository(uow.transaction as DatabaseTransaction)),
      respondToAccommodationRequest: async (context: Parameters<typeof respondToAccommodationRequest>[0], input: unknown, uow: { readonly transaction: unknown }) =>
        respondToAccommodationRequest(context, input, new PostgresAccommodationRepository(uow.transaction as DatabaseTransaction)),
      getAccommodationResponseForCandidate: async (context: Parameters<typeof getAccommodationResponseForCandidate>[0], input: unknown, uow: { readonly transaction: unknown }) =>
        getAccommodationResponseForCandidate(context, input, new PostgresAccommodationRepository(uow.transaction as DatabaseTransaction)),
      submitCandidateApplication: async (context: Parameters<typeof submitCandidateApplication>[0], input: unknown, uow: { readonly transaction: unknown }) =>
        submitCandidateApplication(context, input, new PostgresOfferRepository(uow.transaction as DatabaseTransaction)),
      withdrawCandidateApplication: async (context: Parameters<typeof withdrawCandidateApplication>[0], input: unknown, uow: { readonly transaction: unknown }) =>
        withdrawCandidateApplication(context, input, new PostgresOfferRepository(uow.transaction as DatabaseTransaction)),
      recordSelectionDecision: async (context: Parameters<typeof recordSelectionDecision>[0], input: unknown, uow: { readonly transaction: unknown }) =>
        recordSelectionDecision(context, input, new PostgresOfferRepository(uow.transaction as DatabaseTransaction)),
      createOfferTerms: async (context: Parameters<typeof createOfferTerms>[0], input: unknown, uow: { readonly transaction: unknown }) =>
        createOfferTerms(context, input, new PostgresOfferRepository(uow.transaction as DatabaseTransaction)),
      sendOffer: async (
        context: Parameters<typeof sendOffer>[0],
        input: unknown,
        uow: {
          readonly transaction: unknown;
          readonly approvalGate?: (input: unknown) => Promise<unknown>;
          readonly outbox?: (event: unknown) => Promise<void>;
        },
      ) => uow.approvalGate && uow.outbox
        ? sendOffer(
          context,
          input,
          new PostgresOfferRepository(uow.transaction as DatabaseTransaction),
          uow.approvalGate as ApprovalGate,
          uow.outbox as SendOfferOutbox,
        )
        : err({ code: 'conflict' }),
      reviewCandidateOffer: async (context: Parameters<typeof reviewCandidateOffer>[0], input: unknown, uow: { readonly transaction: unknown }) =>
        reviewCandidateOffer(context, input, new PostgresOfferRepository(uow.transaction as DatabaseTransaction)),
      respondToOffer: async (context: Parameters<typeof respondToOffer>[0], input: unknown, uow: { readonly transaction: unknown }) =>
        respondToOffer(context, input, new PostgresOfferRepository(uow.transaction as DatabaseTransaction)),
      getOfferResponseStatus: async (context: Parameters<typeof getOfferResponseStatus>[0], input: unknown, uow: { readonly transaction: unknown }) =>
        getOfferResponseStatus(context, input, new PostgresOfferRepository(uow.transaction as DatabaseTransaction)),
      createLegalHold: async (context: Parameters<typeof createLegalHold>[0], input: unknown, uow: { readonly transaction: unknown }) =>
        createLegalHold(context, input, new PostgresRecruitingRecordPurgeRepository(uow.transaction as DatabaseTransaction)),
      releaseLegalHold: async (context: Parameters<typeof releaseLegalHold>[0], input: unknown, uow: { readonly transaction: unknown }) =>
        releaseLegalHold(context, input, new PostgresRecruitingRecordPurgeRepository(uow.transaction as DatabaseTransaction)),
      purgeRecruitingRecord: async (context: Parameters<typeof purgeRecruitingRecord>[0], input: unknown, uow: { readonly transaction: unknown }) =>
        purgeRecruitingRecord(context, input, new PostgresRecruitingRecordPurgeRepository(uow.transaction as DatabaseTransaction)),
    },
  } as const;
}

function isGetRequisitionInput(value: unknown): value is { readonly requisitionId: string } {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return Object.keys(record).length === 1
    && typeof record.requisitionId === 'string'
    && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(record.requisitionId);
}

function isGetShortlistDecisionInput(value: unknown): value is { readonly decisionId: string } {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    && 'decisionId' in value && typeof value.decisionId === 'string';
}
function isGetPublishedVacancyInput(value: unknown): value is { readonly vacancyId: string } {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return Object.keys(record).length === 1
    && typeof record.vacancyId === 'string'
    && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(record.vacancyId);
}
