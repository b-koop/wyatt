import { getContractorAgreementApprovalPolicy } from './application/contractor-agreement-approval-policy.ts';
import { acknowledgeRecordTransfer, authorizeRecordTransfer, getReceivedRecordTransfer, getRecordTransferResult, listOutstandingRecordTransfers, reportRecordTransferMismatch, resolveRecordTransferMismatch, getRecordTransferMismatch, revokeRecordTransferPermission, getRecordTransferBlock, reportRecordTransferFailure, approveRecordTransferRecovery, reconcileRecordTransferGroup, listRecordTransferExceptions, reviewRecordTransferPriorOutcome, listRecordTransferMonitoringEntries, sendApprovedRecord } from './application/approved-record-transfer.ts';
import { PostgresApprovedRecordTransferRepository } from './infrastructure/postgres-approved-record-transfer-repository.ts';
export type { AuthorizeRecordTransferInput, OutstandingRecordTransfer, RecordTransferBlock, RecordTransferGroupEntry, RecordTransferGroupInput, RecordTransferException, RecordTransferPriorOutcome, RecordTransferMonitoringEntry, RecordTransferMismatch, RecordTransferMismatchInput, ReportRecordTransferMismatchInput, ResolveRecordTransferMismatchInput, ReceivedRecordTransfer, RecordTransferResult, SendApprovedRecordInput } from './contracts.ts';
import { getBusinessRequestRoute, resolveRoutinePolicyQuestion, getRoutinePolicyQuestionForTriage, configureBusinessRequestRoute, getOwnBusinessRequest, getRestrictedBusinessReview, manageRestrictedBusinessReview, recordRestrictedBusinessRequestInformation, requestBusinessInformation, submitBusinessRequest, supplyBusinessInformation } from './application/business-request.ts';
import { PostgresBusinessRequestRepository } from './infrastructure/postgres-business-request-repository.ts';
export type { ResolveRoutinePolicyQuestionInput, RoutinePolicyQuestionTriage } from './contracts.ts';
export { BUSINESS_REQUEST_APPROVAL_ACTION, ROUTINE_POLICY_QUESTION_AREA } from './contracts.ts';
export type { BusinessRequestReceipt, ManageRestrictedBusinessReviewInput, RestrictedBusinessReview, RecordRestrictedBusinessRequestInformationInput, RequestBusinessInformationInput, SupplyBusinessInformationInput, ConfigureBusinessRequestRouteInput, SubmitBusinessRequestInput } from './contracts.ts';
import { sql } from 'drizzle-orm';
import type { ApprovalGateInput, ApprovalGateResult, ApprovalRule, RequestDecidedEvent } from './contracts.ts';
import { configureApprovalGroup, configureApprovalPolicy } from './application/configure-approval-policy.ts';
import { createPolicyApprovalRequest, decidePolicyApprovalRequest, listApprovalRequestsForSubject, requestPolicyApproval } from './application/approval-policy-request.ts';
import { parseApprovalRule, resolveApprovalRule, type ApprovalVote } from './application/approval-policy.ts';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import { PostgresApprovalPolicyRepository } from './infrastructure/postgres-approval-policy-repository.ts';
import { PostgresPolicyApprovalRequestRepository } from './infrastructure/postgres-policy-approval-request-repository.ts';
export { configureApprovalGroup, configureApprovalPolicy } from './application/configure-approval-policy.ts';
export type { ContractorAgreementApprovalPolicy } from './contracts.ts';
export { CONTRACTOR_AGREEMENT_SEND_APPROVAL_ACTION, MANAGE_APPROVAL_POLICY_PERMISSION } from './contracts.ts';
export { DECIDE_APPROVAL_PERMISSION, REQUEST_APPROVAL_PERMISSION } from './application/approval-policy-request.ts';
export type { ApprovalGate, ApprovalGateInput, ApprovalGateResult, ApprovalRule, ApprovalGroup, ApprovalPolicy, ConfigureApprovalGroupInput, ConfigureApprovalPolicyInput, ApprovalRequestSummary, RequestDecidedEvent, RequestApprovalInput, DecideApprovalRequestInput } from './contracts.ts';
export type { PolicyApprovalAssignment } from './application/approval-policy-request.ts';

export function createWorkflowModule(subjectManagedActions: readonly string[] = []) {
  return {
    operations: {
      acknowledgeRecordTransfer: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        acknowledgeRecordTransfer(context, input, new PostgresApprovedRecordTransferRepository(uow.transaction as DatabaseTransaction)),
      reportRecordTransferMismatch: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        reportRecordTransferMismatch(context, input, new PostgresApprovedRecordTransferRepository(uow.transaction as DatabaseTransaction)),
      resolveRecordTransferMismatch: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        resolveRecordTransferMismatch(context, input, new PostgresApprovedRecordTransferRepository(uow.transaction as DatabaseTransaction)),
      getRecordTransferMismatch: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        getRecordTransferMismatch(context, input, new PostgresApprovedRecordTransferRepository(uow.transaction as DatabaseTransaction)),
      rejectLateRecordTransfer: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        acknowledgeRecordTransfer(context, input, new PostgresApprovedRecordTransferRepository(uow.transaction as DatabaseTransaction), 'late_rejected'),
      listOutstandingRecordTransfers: async (context: ExecutionContext, _input: unknown, uow: { readonly transaction: unknown }) =>
        listOutstandingRecordTransfers(context, new PostgresApprovedRecordTransferRepository(uow.transaction as DatabaseTransaction)),
      authorizeRecordTransfer: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        authorizeRecordTransfer(context, input, new PostgresApprovedRecordTransferRepository(uow.transaction as DatabaseTransaction)),
      revokeRecordTransferPermission: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        revokeRecordTransferPermission(context, input, new PostgresApprovedRecordTransferRepository(uow.transaction as DatabaseTransaction)),
      getRecordTransferBlock: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        getRecordTransferBlock(context, input, new PostgresApprovedRecordTransferRepository(uow.transaction as DatabaseTransaction)),
      reportRecordTransferFailure: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        reportRecordTransferFailure(context, input, new PostgresApprovedRecordTransferRepository(uow.transaction as DatabaseTransaction)),
      approveRecordTransferRecovery: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        approveRecordTransferRecovery(context, input, new PostgresApprovedRecordTransferRepository(uow.transaction as DatabaseTransaction)),
      listRecordTransferExceptions: async (context: ExecutionContext, _input: unknown, uow: { readonly transaction: unknown }) =>
        listRecordTransferExceptions(context, new PostgresApprovedRecordTransferRepository(uow.transaction as DatabaseTransaction)),
      reviewRecordTransferPriorOutcome: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        reviewRecordTransferPriorOutcome(context, input, new PostgresApprovedRecordTransferRepository(uow.transaction as DatabaseTransaction)),
      listRecordTransferMonitoringEntries: async (context: ExecutionContext, _input: unknown, uow: { readonly transaction: unknown }) =>
        listRecordTransferMonitoringEntries(context, new PostgresApprovedRecordTransferRepository(uow.transaction as DatabaseTransaction)),
      reconcileRecordTransferGroup: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        reconcileRecordTransferGroup(context, input, new PostgresApprovedRecordTransferRepository(uow.transaction as DatabaseTransaction)),
      sendApprovedRecord: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        sendApprovedRecord(context, input, new PostgresApprovedRecordTransferRepository(uow.transaction as DatabaseTransaction)),
      getRecordTransferResult: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        getRecordTransferResult(context, input, new PostgresApprovedRecordTransferRepository(uow.transaction as DatabaseTransaction)),
      getReceivedRecordTransfer: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        getReceivedRecordTransfer(context, input, new PostgresApprovedRecordTransferRepository(uow.transaction as DatabaseTransaction)),
      manageRestrictedBusinessReview: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        manageRestrictedBusinessReview(context, input, new PostgresBusinessRequestRepository(uow.transaction as DatabaseTransaction)),
      getRestrictedBusinessReview: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        getRestrictedBusinessReview(context, input, new PostgresBusinessRequestRepository(uow.transaction as DatabaseTransaction)),
      recordRestrictedBusinessRequestInformation: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        recordRestrictedBusinessRequestInformation(context, input, new PostgresBusinessRequestRepository(uow.transaction as DatabaseTransaction)),
      requestBusinessInformation: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        requestBusinessInformation(context, input, new PostgresBusinessRequestRepository(uow.transaction as DatabaseTransaction)),
      supplyBusinessInformation: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        supplyBusinessInformation(context, input, new PostgresBusinessRequestRepository(uow.transaction as DatabaseTransaction)),
      getBusinessRequestRoute: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        getBusinessRequestRoute(context, input, new PostgresBusinessRequestRepository(uow.transaction as DatabaseTransaction)),
      configureBusinessRequestRoute: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        configureBusinessRequestRoute(context, input, new PostgresBusinessRequestRepository(uow.transaction as DatabaseTransaction)),
      submitBusinessRequest: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        submitBusinessRequest(context, input, new PostgresBusinessRequestRepository(uow.transaction as DatabaseTransaction)),
      resolveRoutinePolicyQuestion: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        resolveRoutinePolicyQuestion(context, input, new PostgresBusinessRequestRepository(uow.transaction as DatabaseTransaction)),
      getRoutinePolicyQuestionForTriage: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        getRoutinePolicyQuestionForTriage(context, input, new PostgresBusinessRequestRepository(uow.transaction as DatabaseTransaction)),
      getOwnBusinessRequest: async (context: ExecutionContext, input: unknown, uow: { readonly transaction: unknown }) =>
        getOwnBusinessRequest(context, input, new PostgresBusinessRequestRepository(uow.transaction as DatabaseTransaction)),
      getContractorAgreementApprovalPolicy: async (context: ExecutionContext, _input: unknown, uow: { readonly transaction: unknown }) =>
        getContractorAgreementApprovalPolicy(context, new PostgresApprovalPolicyRepository(uow.transaction as DatabaseTransaction)),
      configureApprovalGroup: async (context: Parameters<typeof configureApprovalGroup>[0], input: unknown, uow: { readonly transaction: unknown }) =>
        configureApprovalGroup(context, input, new PostgresApprovalPolicyRepository(uow.transaction as DatabaseTransaction)),
      configureApprovalPolicy: async (context: Parameters<typeof configureApprovalPolicy>[0], input: unknown, uow: { readonly transaction: unknown }) =>
        configureApprovalPolicy(context, input, new PostgresApprovalPolicyRepository(uow.transaction as DatabaseTransaction)),
      requestApproval: async (context: Parameters<typeof requestPolicyApproval>[0], input: unknown, uow: { readonly transaction: unknown }) =>
        requestPolicyApproval(context, input, new PostgresPolicyApprovalRequestRepository(uow.transaction as DatabaseTransaction), subjectManagedActions),
      listApprovalRequestsForSubject: async (context: Parameters<typeof listApprovalRequestsForSubject>[0], input: unknown, uow: { readonly transaction: unknown }) =>
        listApprovalRequestsForSubject(context, input, new PostgresPolicyApprovalRequestRepository(uow.transaction as DatabaseTransaction)),
      decideApprovalRequest: async (context: Parameters<typeof decidePolicyApprovalRequest>[0], input: unknown, uow: { readonly transaction: unknown; readonly outbox: (event: unknown) => Promise<void> }) =>
        decidePolicyApprovalRequest(context, input, new PostgresPolicyApprovalRequestRepository(uow.transaction as DatabaseTransaction), uow.outbox as (event: RequestDecidedEvent) => Promise<void>),
    },
  } as const;
}

export async function createApprovalRequestForSubject(transaction: unknown, context: ExecutionContext, input: unknown) {
  return createPolicyApprovalRequest(context, input, new PostgresPolicyApprovalRequestRepository(transaction as DatabaseTransaction));
}

export async function getApprovalGate(transaction: unknown, context: ExecutionContext, input: ApprovalGateInput): Promise<ApprovalGateResult> {
  if (!isGateInput(input)) throw new TypeError('Approval gate input is invalid');
  const tx = transaction as DatabaseTransaction;
  const configured = await new PostgresApprovalPolicyRepository(tx).hasPolicy(context.organizationId, input.action);
  if (!configured) return { configured: false, status: 'not_required', reasons: [] };
  const requestResult = await tx.execute<{
    id: string;
    expression: unknown;
    decision: 'approved' | 'rejected' | null;
    reasons: readonly string[];
    decided_at: Date | string | null;
  }>(sql`
    SELECT id, expression, decision, reasons, decided_at FROM workflow.approval_policy_requests
    WHERE organization_id = ${context.organizationId}::uuid AND action = ${input.action} AND subject_id = ${input.subjectId}::uuid
  `);
  const request = requestResult.rows[0];
  if (!request) return { configured: true, status: 'pending', reasons: [] };
  if (input.asOf) {
    const { decision, decided_at: decidedAt, reasons } = request;
    if ((decision === 'approved' || decision === 'rejected') && decidedAt && new Date(decidedAt) <= input.asOf) {
      return { configured: true, status: decision, reasons };
    }
    return { configured: true, status: 'pending', reasons: [] };
  }
  const assignmentResult = await tx.execute(sql`
    SELECT group_id, approver_principal_id, decision, reason
    FROM workflow.approval_policy_assignments
    WHERE organization_id = ${context.organizationId}::uuid AND request_id = ${String(request.id)}::uuid
    ORDER BY group_id, approver_principal_id
  `);
  const votesByGroup = new Map<string, ApprovalVote[]>();
  for (const row of assignmentResult.rows) {
    const groupId = String(row.group_id);
    const votes = votesByGroup.get(groupId) ?? [];
    votes.push({ principalId: String(row.approver_principal_id), decision: row.decision === null ? null : row.decision as ApprovalVote['decision'], reason: row.reason === null ? null : String(row.reason) });
    votesByGroup.set(groupId, votes);
  }
  const expression = parseApprovalRule(request.expression);
  const resolution = resolveApprovalRule(expression, votesByGroup);
  return { configured: true, status: resolution.status, reasons: resolution.reasons };
}

function isGateInput(value: unknown): value is ApprovalGateInput {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const input = value as Record<string, unknown>;
  return Object.keys(input).every((key) => key === 'action' || key === 'subjectId' || key === 'asOf')
    && (input.asOf === undefined || (input.asOf instanceof Date && Number.isFinite(input.asOf.getTime())))
    && typeof input.action === 'string'
    && /^[a-z][a-z0-9]*(\.[a-z][a-z0-9_-]*)+$/.test(input.action)
    && typeof input.subjectId === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(input.subjectId);
}
