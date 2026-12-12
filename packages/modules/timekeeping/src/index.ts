import {
  registerContractorTimeEngagement, submitContractorTime, requestContractorTimeCorrection,
  decideContractorTimeCorrection, getOwnContractorTimeCorrection, reviewContractorTime, getOwnContractorTimeRecord,
} from './application/contractor-time.ts';
import { PostgresContractorTimeRepository } from './infrastructure/postgres-contractor-time-repository.ts';
export type {
  ContractorTimeRecordInput, ContractorTimeRecord, ReviewContractorTimeInput,
  ContractorTimeCorrection, DecideContractorTimeCorrectionInput, RegisterContractorTimeEngagementInput,
  RequestContractorTimeCorrectionInput, SubmitContractorTimeInput,
} from './application/contractor-time.ts';
import { reviewScheduleConflicts } from './application/review-schedule-conflicts.ts';
import { configureWorkedShiftApprovalRoute, getOwnWorkedShiftReview, getPendingWorkedShiftApprovalRoute, reviewWorkedShift } from './application/worked-shift-review.ts';
import { PostgresWorkedShiftReviewRepository } from './infrastructure/postgres-worked-shift-review-repository.ts';
import type { DatabaseTransaction } from '@wyatt/db';
import { getOwnWorkedShiftCorrection } from './application/get-own-worked-shift-correction.ts';
import { getPendingWorkedShiftCorrection } from './application/get-pending-worked-shift-correction.ts';
import { approveWorkedShiftCorrection } from './application/approve-worked-shift-correction.ts';
import { declineWorkedShiftCorrection } from './application/decline-worked-shift-correction.ts';
import { getOwnSchedule } from './application/get-own-schedule.ts';
import { publishSchedule } from './application/publish-schedule.ts';
import { recordWorkedShift } from './application/record-worked-shift.ts';
import { requestWorkedShiftCorrection } from './application/request-worked-shift-correction.ts';
import { documentTimeRecordException } from './application/document-time-record-exception.ts';
import { PostgresWorkedShiftCorrectionRepository } from './infrastructure/postgres-worked-shift-correction-repository.ts';
import { PostgresWorkedShiftRepository } from './infrastructure/postgres-worked-shift-repository.ts';
import { PostgresPublishedScheduleRepository } from './infrastructure/postgres-published-schedule-repository.ts';
import { PostgresTimeRecordExceptionRepository } from './infrastructure/postgres-time-record-exception-repository.ts';

import {
  decideTimeAwayRequest, getOwnTimeAwayRequest, listOwnTimeAwayRequests, listTimeAwayPolicyReferences,
  registerTimeAwayPolicy, submitTimeAwayRequest,
} from './application/time-away-request.ts';
import { PostgresTimeAwayRequestRepository } from './infrastructure/postgres-time-away-request-repository.ts';
import { assignTimeAwayRequestDecision, decideAssignedTimeAwayRequest, listAssignedPendingTimeAwayRequests } from './application/assigned-time-away.ts';
import { PostgresAssignedTimeAwayRepository } from './infrastructure/postgres-assigned-time-away-repository.ts';

import { getOwnHolidayCalendar, recordPublicHoliday } from './application/holiday-calendar.ts';
import { PostgresHolidayCalendarRepository } from './infrastructure/postgres-holiday-calendar-repository.ts';

import { confirmShiftDisplayPolicy, getOwnWorkedShiftTime } from './application/worked-shift-time.ts';

import { getPayrollTimeReconciliation, reconcilePayrollTime } from './application/payroll-time-reconciliation.ts';
import { PostgresPayrollTimeReconciliationRepository } from './infrastructure/postgres-payroll-time-reconciliation-repository.ts';

export type {
  PayrollTimeReconciliation,
  ReconcilePayrollTimeInput,
  WorkedShiftTimeReview,
  OwnHolidayCalendar,
  RecordPublicHolidayInput,
  DecideTimeAwayRequestInput,
  SubmitTimeAwayRequestInput,
  TimeAwayRequest,
  ConfigureWorkedShiftApprovalRouteInput,
  WorkedShiftApprovalRoute,
  ReviewScheduleConflictsInput,
  ScheduleConflictReview,
  AssignedShift,
  GetOwnWorkedShiftCorrectionInput,
  ApproveWorkedShiftCorrectionInput,
  DeclineWorkedShiftCorrectionInput,
  GetPendingWorkedShiftCorrectionInput,
  OwnSchedule,
  OwnWorkedShiftCorrection,
  ProposedWorkedShift,
  PublishScheduleInput,
  PublishShiftInput,
  PublishedSchedule,
  RecordWorkedShiftInput,
  RequestWorkedShiftCorrectionInput,
  ReviewOwnScheduleInput,
  WorkedShift,
  ReviewWorkedShiftInput,
  WorkedShiftReview,
  WorkedShiftCorrectionEventType,
  WorkedShiftCorrectionHistoryEntry,
  WorkedShiftCorrectionStatus,
  WorkedShiftSnapshot,
  DocumentTimeRecordExceptionInput,
  TimeRecordExceptionIssue,
  TimeRecordExceptionNextAction,
  TimeRecordExceptionNote,
} from './contracts.js';
export type { AssignTimeAwayRequestDecisionInput, AssignedTimeAwayRequest } from './application/assigned-time-away.js';

export function createTimekeepingModule() {
  return {
    operations: {
      getOwnContractorTimeRecord: (
        context: Parameters<typeof getOwnContractorTimeRecord>[0],
        input: unknown,
        uow: { readonly transaction: unknown },
      ) => getOwnContractorTimeRecord(context, input, new PostgresContractorTimeRepository(uow.transaction as DatabaseTransaction)),
      reviewContractorTime: (
        context: Parameters<typeof reviewContractorTime>[0],
        input: unknown,
        uow: { readonly transaction: unknown },
      ) => reviewContractorTime(context, input, new PostgresContractorTimeRepository(uow.transaction as DatabaseTransaction)),
      getOwnContractorTimeCorrection: (
        context: Parameters<typeof getOwnContractorTimeCorrection>[0],
        input: unknown,
        uow: { readonly transaction: unknown },
      ) => getOwnContractorTimeCorrection(context, input, new PostgresContractorTimeRepository(uow.transaction as DatabaseTransaction)),

      decideContractorTimeCorrection: (
        context: Parameters<typeof decideContractorTimeCorrection>[0],
        input: unknown,
        uow: { readonly transaction: unknown },
      ) => decideContractorTimeCorrection(context, input, new PostgresContractorTimeRepository(uow.transaction as DatabaseTransaction)),

      requestContractorTimeCorrection: (
        context: Parameters<typeof requestContractorTimeCorrection>[0],
        input: unknown,
        uow: { readonly transaction: unknown },
      ) => requestContractorTimeCorrection(context, input, new PostgresContractorTimeRepository(uow.transaction as DatabaseTransaction)),

      submitContractorTime: (
        context: Parameters<typeof submitContractorTime>[0],
        input: unknown,
        uow: { readonly transaction: unknown },
      ) => submitContractorTime(context, input, new PostgresContractorTimeRepository(uow.transaction as DatabaseTransaction)),

      registerContractorTimeEngagement: (
        context: Parameters<typeof registerContractorTimeEngagement>[0],
        input: unknown,
        uow: { readonly transaction: unknown },
      ) => registerContractorTimeEngagement(context, input, new PostgresContractorTimeRepository(uow.transaction as DatabaseTransaction)),

      reconcilePayrollTime: async (context: Parameters<typeof reconcilePayrollTime>[0], input: unknown, uow: { readonly transaction: unknown }) =>
        reconcilePayrollTime(context, input, new PostgresPayrollTimeReconciliationRepository(uow.transaction as DatabaseTransaction)),
      getPayrollTimeReconciliation: async (context: Parameters<typeof getPayrollTimeReconciliation>[0], input: unknown, uow: { readonly transaction: unknown }) =>
        getPayrollTimeReconciliation(context, input, new PostgresPayrollTimeReconciliationRepository(uow.transaction as DatabaseTransaction)),
      confirmShiftDisplayPolicy: async (context: Parameters<typeof confirmShiftDisplayPolicy>[0], input: unknown, uow: { readonly transaction: unknown }) =>
        confirmShiftDisplayPolicy(context, input, new PostgresWorkedShiftRepository(uow.transaction as DatabaseTransaction)),
      getOwnWorkedShiftTime: async (context: Parameters<typeof getOwnWorkedShiftTime>[0], input: unknown, uow: { readonly transaction: unknown }) =>
        getOwnWorkedShiftTime(context, input, new PostgresWorkedShiftRepository(uow.transaction as DatabaseTransaction)),
      recordPublicHoliday: async (context: Parameters<typeof recordPublicHoliday>[0], input: unknown, uow: { readonly transaction: unknown }) =>
        recordPublicHoliday(context, input, new PostgresHolidayCalendarRepository(uow.transaction as DatabaseTransaction)),
      getOwnHolidayCalendar: async (context: Parameters<typeof getOwnHolidayCalendar>[0], input: unknown, uow: { readonly transaction: unknown }) =>
        getOwnHolidayCalendar(context, input, new PostgresHolidayCalendarRepository(uow.transaction as DatabaseTransaction)),
      decideTimeAwayRequest: async (context: Parameters<typeof decideTimeAwayRequest>[0], input: unknown, uow: { readonly transaction: unknown }) =>
        decideTimeAwayRequest(context, input, new PostgresTimeAwayRequestRepository(uow.transaction as DatabaseTransaction)),
      assignTimeAwayRequestDecision: async (context: Parameters<typeof assignTimeAwayRequestDecision>[0], input: unknown, uow: { readonly transaction: unknown }) =>
        assignTimeAwayRequestDecision(context, input, new PostgresAssignedTimeAwayRepository(uow.transaction as DatabaseTransaction)),
      listAssignedPendingTimeAwayRequests: async (context: Parameters<typeof listAssignedPendingTimeAwayRequests>[0], _input: unknown, uow: { readonly transaction: unknown }) =>
        listAssignedPendingTimeAwayRequests(context, new PostgresAssignedTimeAwayRepository(uow.transaction as DatabaseTransaction)),
      decideAssignedTimeAwayRequest: async (context: Parameters<typeof decideAssignedTimeAwayRequest>[0], input: unknown, uow: { readonly transaction: unknown }) =>
        decideAssignedTimeAwayRequest(context, input, new PostgresAssignedTimeAwayRepository(uow.transaction as DatabaseTransaction)),
      registerTimeAwayPolicy: async (context: Parameters<typeof registerTimeAwayPolicy>[0], input: unknown, uow: { readonly transaction: unknown }) =>
        registerTimeAwayPolicy(context, input, new PostgresTimeAwayRequestRepository(uow.transaction as DatabaseTransaction)),
      submitTimeAwayRequest: async (context: Parameters<typeof submitTimeAwayRequest>[0], input: unknown, uow: { readonly transaction: unknown }) =>
        submitTimeAwayRequest(context, input, new PostgresTimeAwayRequestRepository(uow.transaction as DatabaseTransaction)),
      getOwnTimeAwayRequest: async (context: Parameters<typeof getOwnTimeAwayRequest>[0], input: unknown, uow: { readonly transaction: unknown }) =>
        getOwnTimeAwayRequest(context, input, new PostgresTimeAwayRequestRepository(uow.transaction as DatabaseTransaction)),
      listOwnTimeAwayRequests: async (context: Parameters<typeof listOwnTimeAwayRequests>[0], _input: unknown, uow: { readonly transaction: unknown }) =>
        listOwnTimeAwayRequests(context, new PostgresTimeAwayRequestRepository(uow.transaction as DatabaseTransaction)),
      listTimeAwayPolicyReferences: async (context: Parameters<typeof listTimeAwayPolicyReferences>[0], _input: unknown, uow: { readonly transaction: unknown }) =>
        listTimeAwayPolicyReferences(context, new PostgresTimeAwayRequestRepository(uow.transaction as DatabaseTransaction)),
      reviewWorkedShift: async (
        context: Parameters<typeof reviewWorkedShift>[0],
        input: unknown,
        uow: { readonly transaction: unknown },
      ) => reviewWorkedShift(context, input, new PostgresWorkedShiftReviewRepository(uow.transaction as DatabaseTransaction)),
      getOwnWorkedShiftReview: async (
        context: Parameters<typeof getOwnWorkedShiftReview>[0],
        input: unknown,
        uow: { readonly transaction: unknown },
      ) => getOwnWorkedShiftReview(context, input, new PostgresWorkedShiftReviewRepository(uow.transaction as DatabaseTransaction)),
      recordWorkedShift: async (
        context: Parameters<typeof recordWorkedShift>[0],
        input: unknown,
        uow: { readonly transaction: unknown },
      ) => recordWorkedShift(
        context,
        input,
        new PostgresWorkedShiftRepository(uow.transaction as DatabaseTransaction),
      ),
      getOwnSchedule: async (
        context: Parameters<typeof getOwnSchedule>[0],
        input: unknown,
        uow: { readonly transaction: unknown },
      ) => getOwnSchedule(
        context,
        input,
        new PostgresPublishedScheduleRepository(uow.transaction as DatabaseTransaction),
      ),
      configureWorkedShiftApprovalRoute: async (context: Parameters<typeof configureWorkedShiftApprovalRoute>[0], input: unknown, uow: { readonly transaction: unknown }) =>
        configureWorkedShiftApprovalRoute(context, input, new PostgresWorkedShiftReviewRepository(uow.transaction as DatabaseTransaction)),
      getPendingWorkedShiftApprovalRoute: async (context: Parameters<typeof getPendingWorkedShiftApprovalRoute>[0], input: unknown, uow: { readonly transaction: unknown }) =>
        getPendingWorkedShiftApprovalRoute(context, input, new PostgresWorkedShiftReviewRepository(uow.transaction as DatabaseTransaction)),
      reviewScheduleConflicts: async (context: Parameters<typeof reviewScheduleConflicts>[0], input: unknown) =>
        reviewScheduleConflicts(context, input),
      publishSchedule: async (
        context: Parameters<typeof publishSchedule>[0],
        input: unknown,
        uow: { readonly transaction: unknown },
      ) => publishSchedule(
        context,
        input,
        new PostgresPublishedScheduleRepository(uow.transaction as DatabaseTransaction),
      ),
      requestWorkedShiftCorrection: async (
        context: Parameters<typeof requestWorkedShiftCorrection>[0],
        input: unknown,
        uow: { readonly transaction: unknown },
      ) => requestWorkedShiftCorrection(
        context,
        input,
        new PostgresWorkedShiftCorrectionRepository(uow.transaction as DatabaseTransaction),
      ),
      getOwnWorkedShiftCorrection: async (
        context: Parameters<typeof getOwnWorkedShiftCorrection>[0],
        input: unknown,
        uow: { readonly transaction: unknown },
      ) => getOwnWorkedShiftCorrection(
        context,
        input,
        new PostgresWorkedShiftCorrectionRepository(uow.transaction as DatabaseTransaction),
      ),
      getPendingWorkedShiftCorrection: async (
        context: Parameters<typeof getPendingWorkedShiftCorrection>[0],
        input: unknown,
        uow: { readonly transaction: unknown },
      ) => getPendingWorkedShiftCorrection(
        context,
        input,
        new PostgresWorkedShiftCorrectionRepository(uow.transaction as DatabaseTransaction),
      ),
      approveWorkedShiftCorrection: async (
        context: Parameters<typeof approveWorkedShiftCorrection>[0],
        input: unknown,
        uow: { readonly transaction: unknown },
      ) => approveWorkedShiftCorrection(
        context,
        input,
        new PostgresWorkedShiftCorrectionRepository(uow.transaction as DatabaseTransaction),
      ),
      declineWorkedShiftCorrection: async (
        context: Parameters<typeof declineWorkedShiftCorrection>[0],
        input: unknown,
        uow: { readonly transaction: unknown },
      ) => declineWorkedShiftCorrection(
        context,
        input,
        new PostgresWorkedShiftCorrectionRepository(uow.transaction as DatabaseTransaction),
      ),
      documentTimeRecordException: async (
        context: Parameters<typeof documentTimeRecordException>[0],
        input: unknown,
        uow: { readonly transaction: unknown },
      ) => documentTimeRecordException(
        context,
        input,
        new PostgresTimeRecordExceptionRepository(uow.transaction as DatabaseTransaction),
      ),
    },
  } as const;
}
