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
import { recordAssessmentOutcome } from './application/record-assessment-outcome.ts';
import { PostgresAssessmentRepository } from './infrastructure/postgres-assessment-repository.ts';
import { assignAccommodationCoordinator, submitAccommodationRequest, getAccommodationRequest } from './application/accommodation.ts';
import { PostgresAccommodationRepository } from './infrastructure/postgres-accommodation-repository.ts';
import type { ApprovalGate } from '@wyatt/workflow/contracts';
export type { ApprovedRequisitionInput, Requisition } from './contracts.ts';
export type { PublicationInput, PublishedVacancy } from './application/vacancy-ports.js';
export type { ShortlistDecision, ShortlistDecisionInput } from './application/shortlist-ports.js';
export type { AssessmentDecision, AssessmentDecisionInput } from './application/assessment-ports.js';
export type { AccommodationAssignment, AccommodationAssignmentInput, AccommodationRequest, AccommodationRequestInput } from './application/accommodation-ports.js';

export function createRecruitingModule() {
  return {
    operations: {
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
      recordAssessmentOutcome: async (context: Parameters<typeof recordAssessmentOutcome>[0], input: unknown, uow: { readonly transaction: unknown }) =>
        recordAssessmentOutcome(context, input, new PostgresAssessmentRepository(uow.transaction as DatabaseTransaction)),
      assignAccommodationCoordinator: async (context: Parameters<typeof assignAccommodationCoordinator>[0], input: unknown, uow: { readonly transaction: unknown }) =>
        assignAccommodationCoordinator(context, input, new PostgresAccommodationRepository(uow.transaction as DatabaseTransaction)),
      submitAccommodationRequest: async (context: Parameters<typeof submitAccommodationRequest>[0], input: unknown, uow: { readonly transaction: unknown }) =>
        submitAccommodationRequest(context, input, new PostgresAccommodationRepository(uow.transaction as DatabaseTransaction)),
      getAccommodationRequest: async (context: Parameters<typeof getAccommodationRequest>[0], input: unknown, uow: { readonly transaction: unknown }) =>
        getAccommodationRequest(context, input, new PostgresAccommodationRepository(uow.transaction as DatabaseTransaction)),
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

function isGetPublishedVacancyInput(value: unknown): value is { readonly vacancyId: string } {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return Object.keys(record).length === 1
    && typeof record.vacancyId === 'string'
    && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(record.vacancyId);
}
