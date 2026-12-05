import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { OutstandingRecordTransfer, RecordTransferBlock, RecordTransferGroupEntry, RecordTransferException, RecordTransferPriorOutcome, RecordTransferMonitoringEntry, RecordTransferMismatch, RecordTransferMismatchInput, ReportRecordTransferMismatchInput, ResolveRecordTransferMismatchInput, ReceivedRecordTransfer, RecordTransferResult, SendApprovedRecordInput } from '../contracts.js';

export interface ApprovedRecordTransferRepository {
  authorize(context: ExecutionContext, requestId: string, validUntil: Date, reviewBy?: Date, businessDeadline?: Date): Promise<boolean>;
  acknowledge(context: ExecutionContext, transferId: string, disposition: 'acknowledged' | 'late_rejected'): Promise<boolean>;
  reportMismatch(context: ExecutionContext, input: ReportRecordTransferMismatchInput): Promise<boolean>;
  resolveMismatch(context: ExecutionContext, input: ResolveRecordTransferMismatchInput): Promise<boolean>;
  findMismatch(context: ExecutionContext, input: RecordTransferMismatchInput): Promise<RecordTransferMismatch | undefined>;
  listOutstanding(context: ExecutionContext): Promise<OutstandingRecordTransfer[]>;
  revokePermission(context: ExecutionContext, input: SendApprovedRecordInput): Promise<boolean>;
  findBlock(context: ExecutionContext, input: SendApprovedRecordInput): Promise<RecordTransferBlock | undefined>;
  recordFailure(context: ExecutionContext, input: SendApprovedRecordInput): Promise<boolean>;
  approveRecovery(context: ExecutionContext, input: SendApprovedRecordInput): Promise<boolean>;
  listMonitoringEntries(context: ExecutionContext): Promise<RecordTransferMonitoringEntry[]>;
  listExceptions(context: ExecutionContext): Promise<RecordTransferException[]>;
  reconcileGroup(context: ExecutionContext, records: readonly SendApprovedRecordInput[]): Promise<RecordTransferGroupEntry[]>;
  send(context: ExecutionContext, input: SendApprovedRecordInput): Promise<string | undefined>;
  findResult(context: ExecutionContext, transferId: string): Promise<RecordTransferResult | undefined>;
  findReceived(context: ExecutionContext, transferId: string): Promise<ReceivedRecordTransfer | undefined>;
}

function isUuid(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);
}

function readFutureInstant(value: unknown, now: Date): Date | undefined {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(value)) return undefined;
  const instant = new Date(value);
  const normalized = value.length === 20 ? value.replace('Z', '.000Z') : value;
  return Number.isFinite(instant.getTime()) && instant.toISOString() === normalized && instant > now ? instant : undefined;
}

export async function authorizeRecordTransfer(
  context: ExecutionContext,
  input: unknown,
  repository: ApprovedRecordTransferRepository,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workflow.record_transfer.authorize.own')) {
    return err({ code: 'forbidden' });
  }
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { requestId, validUntil, reviewBy, businessDeadline } = input as Record<string, unknown>;
  const expiry = readFutureInstant(validUntil, context.now);
  const reviewPoint = readFutureInstant(reviewBy, context.now);
  const deadline = readFutureInstant(businessDeadline, context.now);
  if (!isUuid(requestId) || !expiry || (reviewBy !== undefined && !reviewPoint) ||
      (businessDeadline !== undefined && !deadline)) return err({ code: 'invalid_input' });
  const authorized = await repository.authorize(context, requestId, expiry, reviewPoint, deadline);
  return authorized ? ok(true) : err({ code: 'conflict' });
}

export async function sendApprovedRecord(
  context: ExecutionContext,
  input: unknown,
  repository: ApprovedRecordTransferRepository,
): Promise<Result<string>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workflow.record_transfer.send')) {
    return err({ code: 'forbidden' });
  }
  const transfer = readTransferTarget(input);
  if (!transfer) return err({ code: 'invalid_input' });
  const transferId = await repository.send(context, transfer);
  return transferId ? ok(transferId) : err({ code: 'conflict' });
}

function readTransferTarget(input: unknown): SendApprovedRecordInput | undefined {
  if (!input || typeof input !== 'object') return undefined;
  const { requestId, recipientPrincipalId } = input as Record<string, unknown>;
  if (!isUuid(requestId) || typeof recipientPrincipalId !== 'string' || !recipientPrincipalId.trim() ||
      /[\u0000-\u001f\u007f]/.test(recipientPrincipalId)) return undefined;
  return { requestId, recipientPrincipalId: recipientPrincipalId.trim() };
}

export async function revokeRecordTransferPermission(
  context: ExecutionContext,
  input: unknown,
  repository: ApprovedRecordTransferRepository,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workflow.record_transfer.permission.revoke')) {
    return err({ code: 'forbidden' });
  }
  const transfer = readTransferTarget(input);
  if (!transfer) return err({ code: 'invalid_input' });
  const revoked = await repository.revokePermission(context, transfer);
  return revoked ? ok(true) : err({ code: 'conflict' });
}

export async function getRecordTransferBlock(
  context: ExecutionContext,
  input: unknown,
  repository: ApprovedRecordTransferRepository,
): Promise<Result<RecordTransferBlock>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workflow.record_transfer.result.read')) {
    return err({ code: 'forbidden' });
  }
  const transfer = readTransferTarget(input);
  if (!transfer) return err({ code: 'invalid_input' });
  const block = await repository.findBlock(context, transfer);
  return block ? ok(block) : err({ code: 'not_found' });
}

export async function getRecordTransferResult(
  context: ExecutionContext,
  input: unknown,
  repository: ApprovedRecordTransferRepository,
): Promise<Result<RecordTransferResult>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workflow.record_transfer.result.read')) {
    return err({ code: 'forbidden' });
  }
  const id = input && typeof input === 'object' && 'transferId' in input ? input.transferId : undefined;
  if (!isUuid(id)) return err({ code: 'invalid_input' });
  const result = await repository.findResult(context, id);
  return result ? ok(result) : err({ code: 'not_found' });
}

export async function getReceivedRecordTransfer(
  context: ExecutionContext,
  input: unknown,
  repository: ApprovedRecordTransferRepository,
): Promise<Result<ReceivedRecordTransfer>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workflow.record_transfer.inbox.read.own')) {
    return err({ code: 'forbidden' });
  }
  const id = input && typeof input === 'object' && 'transferId' in input ? input.transferId : undefined;
  if (!isUuid(id)) return err({ code: 'invalid_input' });
  const result = await repository.findReceived(context, id);
  return result ? ok(result) : err({ code: 'not_found' });
}

export async function acknowledgeRecordTransfer(
  context: ExecutionContext,
  input: unknown,
  repository: ApprovedRecordTransferRepository,
  disposition: 'acknowledged' | 'late_rejected' = 'acknowledged',
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workflow.record_transfer.acknowledge.own')) {
    return err({ code: 'forbidden' });
  }
  const id = input && typeof input === 'object' && 'transferId' in input ? input.transferId : undefined;
  if (!isUuid(id)) return err({ code: 'invalid_input' });
  const acknowledged = await repository.acknowledge(context, id, disposition);
  return acknowledged ? ok(true) : err({ code: 'conflict' });
}

export async function listOutstandingRecordTransfers(
  context: ExecutionContext,
  repository: ApprovedRecordTransferRepository,
): Promise<Result<OutstandingRecordTransfer[]>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workflow.record_transfer.result.read')) {
    return err({ code: 'forbidden' });
  }
  return ok(await repository.listOutstanding(context));
}

function readMismatchInput(input: unknown): RecordTransferMismatchInput | undefined {
  if (!input || typeof input !== 'object') return undefined;
  const { transferId, field } = input as Record<string, unknown>;
  if (!isUuid(transferId) || (field !== 'requestReference' && field !== 'businessArea' && field !== 'description')) return undefined;
  return { transferId, field };
}

export async function reportRecordTransferMismatch(
  context: ExecutionContext,
  input: unknown,
  repository: ApprovedRecordTransferRepository,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workflow.record_transfer.mismatch.report.own')) {
    return err({ code: 'forbidden' });
  }
  const mismatch = readMismatchInput(input);
  const reason = (input as Partial<ReportRecordTransferMismatchInput> | null)?.reason;
  if (!mismatch || (reason !== 'unsupported_format' && reason !== 'different_meaning')) return err({ code: 'invalid_input' });
  const reported = await repository.reportMismatch(context, { ...mismatch, reason });
  return reported ? ok(true) : err({ code: 'conflict' });
}

export async function resolveRecordTransferMismatch(
  context: ExecutionContext,
  input: unknown,
  repository: ApprovedRecordTransferRepository,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workflow.record_transfer.mismatch.resolve')) {
    return err({ code: 'forbidden' });
  }
  const mismatch = readMismatchInput(input);
  const value = (input as Partial<ResolveRecordTransferMismatchInput> | null)?.correctedValue;
  if (!mismatch || typeof value !== 'string' || !value.trim() || value.length > 2000 || value.includes('\0')) {
    return err({ code: 'invalid_input' });
  }
  const resolved = await repository.resolveMismatch(context, { ...mismatch, correctedValue: value });
  return resolved ? ok(true) : err({ code: 'conflict' });
}

export async function getRecordTransferMismatch(
  context: ExecutionContext,
  input: unknown,
  repository: ApprovedRecordTransferRepository,
): Promise<Result<RecordTransferMismatch>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workflow.record_transfer.mismatch.read')) {
    return err({ code: 'forbidden' });
  }
  const mismatch = readMismatchInput(input);
  if (!mismatch) return err({ code: 'invalid_input' });
  const result = await repository.findMismatch(context, mismatch);
  return result ? ok(result) : err({ code: 'not_found' });
}

export async function reportRecordTransferFailure(
  context: ExecutionContext,
  input: unknown,
  repository: ApprovedRecordTransferRepository,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workflow.record_transfer.failure.record')) {
    return err({ code: 'forbidden' });
  }
  const transfer = readTransferTarget(input);
  if (!transfer) return err({ code: 'invalid_input' });
  return await repository.recordFailure(context, transfer) ? ok(true) : err({ code: 'conflict' });
}

export async function approveRecordTransferRecovery(
  context: ExecutionContext,
  input: unknown,
  repository: ApprovedRecordTransferRepository,
): Promise<Result<true>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workflow.record_transfer.recovery.approve.own')) {
    return err({ code: 'forbidden' });
  }
  const transfer = readTransferTarget(input);
  if (!transfer) return err({ code: 'invalid_input' });
  return await repository.approveRecovery(context, transfer) ? ok(true) : err({ code: 'conflict' });
}

export async function reconcileRecordTransferGroup(
  context: ExecutionContext,
  input: unknown,
  repository: ApprovedRecordTransferRepository,
): Promise<Result<RecordTransferGroupEntry[]>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workflow.record_transfer.result.read')) {
    return err({ code: 'forbidden' });
  }
  const targets = input && typeof input === 'object' && 'records' in input ? input.records : undefined;
  if (!Array.isArray(targets) || targets.length === 0 || targets.length > 100) return err({ code: 'invalid_input' });

  const records = new Map<string, SendApprovedRecordInput>();
  for (const target of targets) {
    const record = readTransferTarget(target);
    if (!record) return err({ code: 'invalid_input' });
    records.set(JSON.stringify([record.requestId.toLowerCase(), record.recipientPrincipalId]), record);
  }
  const entries = await repository.reconcileGroup(context, [...records.values()]);
  return entries.length === records.size ? ok(entries) : err({ code: 'not_found' });
}

export async function listRecordTransferExceptions(
  context: ExecutionContext,
  repository: ApprovedRecordTransferRepository,
): Promise<Result<RecordTransferException[]>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workflow.record_transfer.exception.read')) {
    return err({ code: 'forbidden' });
  }
  return ok(await repository.listExceptions(context));
}

export async function reviewRecordTransferPriorOutcome(
  context: ExecutionContext,
  input: unknown,
  repository: ApprovedRecordTransferRepository,
): Promise<Result<RecordTransferPriorOutcome>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workflow.record_transfer.result.read')) {
    return err({ code: 'forbidden' });
  }
  const transfer = readTransferTarget(input);
  if (!transfer) return err({ code: 'invalid_input' });
  const [record] = await repository.reconcileGroup(context, [transfer]);
  if (!record) return err({ code: 'not_found' });
  if (record.status === 'pending') return ok({ outcome: 'unconfirmed', retryAvailable: false });
  if (record.status === 'failed') return ok({ outcome: 'unreceived', retryAvailable: record.availableForRecovery });
  return ok({ outcome: 'received', status: record.status, retryAvailable: false });
}

export async function listRecordTransferMonitoringEntries(
  context: ExecutionContext,
  repository: ApprovedRecordTransferRepository,
): Promise<Result<RecordTransferMonitoringEntry[]>> {
  if (context.principal.kind !== 'user' || !context.principal.permissions.includes('workflow.record_transfer.result.read')) {
    return err({ code: 'forbidden' });
  }
  return ok(await repository.listMonitoringEntries(context));
}
