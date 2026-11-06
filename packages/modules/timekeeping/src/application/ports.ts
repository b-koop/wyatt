import type {
  AssignedShift,
  DocumentTimeRecordExceptionInput,
  OwnWorkedShiftCorrection,
  ProposedWorkedShift,
  PublishScheduleInput,
  PublishedSchedule,
  RecordWorkedShiftInput,
  TimeRecordExceptionNote,
  WorkedShift,
} from '../contracts.js';
import type { OrganizationId, PrincipalId } from '@wyatt/kernel';

export type CreateWorkedShiftCorrectionOutcome =
  | { readonly kind: 'created'; readonly correction: OwnWorkedShiftCorrection }
  | { readonly kind: 'not_found' }
  | { readonly kind: 'conflict' };

export interface WorkedShiftCorrectionRequester {
  createRequest(
    organizationId: OrganizationId,
    employeePrincipalId: PrincipalId,
    workedShiftId: string,
    proposedShift: ProposedWorkedShift,
    reason: string,
    requestedAt: Date,
  ): Promise<CreateWorkedShiftCorrectionOutcome>;
}

export interface WorkedShiftCorrectionReader {
  findOwnCorrection(
    organizationId: OrganizationId,
    employeePrincipalId: PrincipalId,
    correctionRequestId: string,
  ): Promise<OwnWorkedShiftCorrection | undefined>;
}

export interface PendingWorkedShiftCorrectionReader {
  findPendingCorrection(
    organizationId: OrganizationId,
    correctionRequestId: string,
  ): Promise<OwnWorkedShiftCorrection | undefined>;
}

export type ApproveWorkedShiftCorrectionOutcome =
  | { readonly kind: 'approved'; readonly correction: OwnWorkedShiftCorrection }
  | { readonly kind: 'not_found' }
  | { readonly kind: 'conflict' }
  | { readonly kind: 'forbidden' };

export interface WorkedShiftCorrectionApprover {
  approveCorrection(
    organizationId: OrganizationId,
    reviewerPrincipalId: PrincipalId,
    correctionRequestId: string,
    approvedAt: Date,
  ): Promise<ApproveWorkedShiftCorrectionOutcome>;
}

export type DeclineWorkedShiftCorrectionOutcome =
  | { readonly kind: 'declined'; readonly correction: OwnWorkedShiftCorrection }
  | { readonly kind: 'not_found' }
  | { readonly kind: 'conflict' }
  | { readonly kind: 'forbidden' };

export interface WorkedShiftCorrectionDecliner {
  declineCorrection(
    organizationId: OrganizationId,
    reviewerPrincipalId: PrincipalId,
    correctionRequestId: string,
    reason: string,
    declinedAt: Date,
  ): Promise<DeclineWorkedShiftCorrectionOutcome>;
}

export interface WorkedShiftCorrectionRepository
  extends
    WorkedShiftCorrectionRequester,
    WorkedShiftCorrectionReader,
    PendingWorkedShiftCorrectionReader,
    WorkedShiftCorrectionApprover,
    WorkedShiftCorrectionDecliner {}


export interface WorkedShiftRepository {
  create(
    organizationId: OrganizationId,
    employeePrincipalId: PrincipalId,
    input: RecordWorkedShiftInput,
    recordedAt: Date,
  ): Promise<WorkedShift>;
}

export interface PublishedScheduleReader {
  findAssignedShifts(
    organizationId: OrganizationId,
    employeePrincipalId: PrincipalId,
    startDate: string,
    endDate: string,
  ): Promise<readonly AssignedShift[]>;
}

export interface SchedulePublisher {
  publish(
    organizationId: OrganizationId,
    publishedByPrincipalId: PrincipalId,
    input: PublishScheduleInput,
    publishedAt: Date,
  ): Promise<PublishedSchedule>;
}

export type CreateTimeRecordExceptionOutcome =
  | { readonly kind: 'created'; readonly note: TimeRecordExceptionNote }
  | { readonly kind: 'not_found' };

export interface TimeRecordExceptionDocumenter {
  create(
    organizationId: OrganizationId,
    recordedByPrincipalId: PrincipalId,
    input: DocumentTimeRecordExceptionInput,
    recordedAt: Date,
  ): Promise<CreateTimeRecordExceptionOutcome>;
}
