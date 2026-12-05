import { randomUUID } from 'node:crypto';
import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import { BUSINESS_REQUEST_APPROVAL_ACTION, type OutstandingRecordTransfer, type ReceivedRecordTransfer, type RecordTransferResult, type SendApprovedRecordInput } from '../contracts.js';
import type { ApprovedRecordTransferRepository } from '../application/approved-record-transfer.js';

export class PostgresApprovedRecordTransferRepository implements ApprovedRecordTransferRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async authorize(context: ExecutionContext, requestId: string, validUntil: Date, reviewBy?: Date, businessDeadline?: Date): Promise<boolean> {
    const result = await this.transaction.execute(sql`
      INSERT INTO workflow.record_transfer_authorizations
        (organization_id, request_id, recipient_principal_id, authorized_at, valid_until, review_by, business_deadline)
      SELECT organization_id, id, ${context.principal.id}, ${context.now}, ${validUntil}, ${reviewBy ?? null}, ${businessDeadline ?? null}
      FROM workflow.business_requests
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${requestId}::uuid
      ON CONFLICT DO NOTHING
      RETURNING request_id
    `);
    return result.rows.length > 0;
  }

  async send(context: ExecutionContext, input: SendApprovedRecordInput): Promise<string | undefined> {
    const id = randomUUID();
    const result = await this.transaction.execute(sql`
      INSERT INTO workflow.record_transfers
        (organization_id, id, request_id, recipient_principal_id, sender_principal_id, payload, sent_at)
      SELECT request.organization_id, ${id}::uuid, request.id, permission.recipient_principal_id, ${context.principal.id},
        jsonb_build_object('requestReference', request.request_reference, 'businessArea', request.business_area,
          'description', request.description), ${context.now}
      FROM workflow.business_requests request
      JOIN workflow.approval_policy_requests approval
        ON approval.organization_id = request.organization_id AND approval.subject_id = request.id
        AND approval.action = ${BUSINESS_REQUEST_APPROVAL_ACTION} AND approval.decision = 'approved'
      JOIN workflow.record_transfer_authorizations permission
        ON permission.organization_id = request.organization_id AND permission.request_id = request.id
      WHERE request.organization_id = ${context.organizationId}::uuid AND request.id = ${input.requestId}::uuid
        AND approval.decided_at <= ${context.now}
        AND permission.recipient_principal_id = ${input.recipientPrincipalId}
        AND permission.authorized_at <= ${context.now} AND permission.valid_until > ${context.now}
      ON CONFLICT DO NOTHING
      RETURNING id
    `);
    return result.rows.length ? id : undefined;
  }

  async acknowledge(context: ExecutionContext, transferId: string, disposition: 'acknowledged' | 'late_rejected'): Promise<boolean> {
    const late = sql`permission.business_deadline IS NOT NULL AND transfer.sent_at > permission.business_deadline`;
    const result = await this.transaction.execute(sql`
      INSERT INTO workflow.record_transfer_acknowledgements (organization_id, transfer_id, acknowledged_at, disposition)
      SELECT transfer.organization_id, transfer.id, ${context.now}, ${disposition}
      FROM workflow.record_transfers transfer
      JOIN workflow.record_transfer_authorizations permission
        ON permission.organization_id = transfer.organization_id AND permission.request_id = transfer.request_id
        AND permission.recipient_principal_id = transfer.recipient_principal_id
      WHERE transfer.organization_id = ${context.organizationId}::uuid AND transfer.id = ${transferId}::uuid
        AND transfer.recipient_principal_id = ${context.principal.id} AND transfer.sent_at <= ${context.now}
        AND (${disposition === 'late_rejected' ? late : sql`NOT (${late})`})
      ON CONFLICT DO NOTHING
      RETURNING transfer_id
    `);
    return result.rows.length > 0;
  }

  async listOutstanding(context: ExecutionContext): Promise<OutstandingRecordTransfer[]> {
    const result = await this.transaction.execute<{ transferId: string; sentAt: string; reviewBy: string }>(sql`
      SELECT transfer.id AS "transferId", transfer.sent_at AS "sentAt", permission.review_by AS "reviewBy"
      FROM workflow.record_transfers transfer
      JOIN workflow.record_transfer_authorizations permission
        ON permission.organization_id = transfer.organization_id AND permission.request_id = transfer.request_id
        AND permission.recipient_principal_id = transfer.recipient_principal_id
      LEFT JOIN workflow.record_transfer_acknowledgements ack
        ON ack.organization_id = transfer.organization_id AND ack.transfer_id = transfer.id
      WHERE transfer.organization_id = ${context.organizationId}::uuid
        AND ${context.principal.id} IN (transfer.sender_principal_id, transfer.recipient_principal_id)
        AND permission.review_by <= ${context.now} AND ack.transfer_id IS NULL
      ORDER BY permission.review_by, transfer.id
    `);
    return result.rows.map(row => ({
      transferId: row.transferId,
      status: 'unresolved',
      sentAt: new Date(row.sentAt),
      reviewBy: new Date(row.reviewBy),
      nextAction: 'confirm_receipt_with_recipient',
    }));
  }

  async findResult(context: ExecutionContext, transferId: string): Promise<RecordTransferResult | undefined> {
    const result = await this.transaction.execute<{ sentAt: string; acknowledgedAt: string | null; disposition: 'acknowledged' | 'late_rejected' | null }>(sql`
      SELECT transfer.sent_at AS "sentAt", ack.acknowledged_at AS "acknowledgedAt", ack.disposition
      FROM workflow.record_transfers transfer
      LEFT JOIN workflow.record_transfer_acknowledgements ack
        ON ack.organization_id = transfer.organization_id AND ack.transfer_id = transfer.id
      WHERE transfer.organization_id = ${context.organizationId}::uuid AND transfer.id = ${transferId}::uuid
        AND ${context.principal.id} IN (transfer.sender_principal_id, transfer.recipient_principal_id)
    `);
    const row = result.rows[0];
    return row && this.toTransferResult(transferId, row);
  }

  async findReceived(context: ExecutionContext, transferId: string): Promise<ReceivedRecordTransfer | undefined> {
    const result = await this.transaction.execute<{
      record: ReceivedRecordTransfer['record']; sentAt: string; acknowledgedAt: string | null; disposition: 'acknowledged' | 'late_rejected' | null;
    }>(sql`
      SELECT transfer.payload AS record, transfer.sent_at AS "sentAt", ack.acknowledged_at AS "acknowledgedAt", ack.disposition
      FROM workflow.record_transfers transfer
      LEFT JOIN workflow.record_transfer_acknowledgements ack
        ON ack.organization_id = transfer.organization_id AND ack.transfer_id = transfer.id
      WHERE transfer.organization_id = ${context.organizationId}::uuid AND transfer.id = ${transferId}::uuid
        AND transfer.recipient_principal_id = ${context.principal.id}
    `);
    const row = result.rows[0];
    return row && { ...this.toTransferResult(transferId, row), record: row.record };
  }

  private toTransferResult(transferId: string, row: { sentAt: string; acknowledgedAt: string | null; disposition: 'acknowledged' | 'late_rejected' | null }): RecordTransferResult {
    if (row.disposition === 'late_rejected' && row.acknowledgedAt) {
      return { transferId, sentAt: new Date(row.sentAt), status: 'late_rejected', decidedAt: new Date(row.acknowledgedAt) };
    }
    return {
      transferId, sentAt: new Date(row.sentAt),
      status: row.acknowledgedAt ? 'acknowledged' : 'awaiting_acknowledgement',
      ...(row.acknowledgedAt ? { acknowledgedAt: new Date(row.acknowledgedAt) } : {}),
    };
  }
}
