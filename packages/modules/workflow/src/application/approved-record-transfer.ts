import { err, ok, type ExecutionContext, type Result } from '@wyatt/kernel';
import type { ReceivedRecordTransfer, RecordTransferResult, SendApprovedRecordInput } from '../contracts.js';

export interface ApprovedRecordTransferRepository {
  authorize(context: ExecutionContext, requestId: string, validUntil: Date): Promise<boolean>;
  send(context: ExecutionContext, input: SendApprovedRecordInput): Promise<string | undefined>;
  findResult(context: ExecutionContext, transferId: string): Promise<RecordTransferResult | undefined>;
  findReceived(context: ExecutionContext, transferId: string): Promise<ReceivedRecordTransfer | undefined>;
}

function isUuid(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);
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
  const { requestId, validUntil } = input as Record<string, unknown>;
  if (!isUuid(requestId) || typeof validUntil !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(validUntil)) return err({ code: 'invalid_input' });
  const expiry = new Date(validUntil);
  const submittedExpiry = validUntil.length === 20 ? validUntil.replace('Z', '.000Z') : validUntil;
  if (!Number.isFinite(expiry.getTime()) || expiry.toISOString() !== submittedExpiry || expiry <= context.now) {
    return err({ code: 'invalid_input' });
  }
  const authorized = await repository.authorize(context, requestId, expiry);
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
  if (!input || typeof input !== 'object') return err({ code: 'invalid_input' });
  const { requestId, recipientPrincipalId } = input as Record<string, unknown>;
  if (!isUuid(requestId) || typeof recipientPrincipalId !== 'string' || !recipientPrincipalId.trim() ||
      /[\u0000-\u001f\u007f]/.test(recipientPrincipalId)) return err({ code: 'invalid_input' });
  const transferId = await repository.send(context, { requestId, recipientPrincipalId: recipientPrincipalId.trim() });
  return transferId ? ok(transferId) : err({ code: 'conflict' });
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
