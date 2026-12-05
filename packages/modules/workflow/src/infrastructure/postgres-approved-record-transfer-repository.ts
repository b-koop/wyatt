import { randomUUID } from 'node:crypto';
import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import { BUSINESS_REQUEST_APPROVAL_ACTION, type ReceivedRecordTransfer, type RecordTransferResult, type SendApprovedRecordInput } from '../contracts.js';
import type { ApprovedRecordTransferRepository } from '../application/approved-record-transfer.js';

export class PostgresApprovedRecordTransferRepository implements ApprovedRecordTransferRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async authorize(context: ExecutionContext, requestId: string, validUntil: Date): Promise<boolean> {
    const result = await this.transaction.execute(sql`
      INSERT INTO workflow.record_transfer_authorizations
        (organization_id, request_id, recipient_principal_id, authorized_at, valid_until)
      SELECT organization_id, id, ${context.principal.id}, ${context.now}, ${validUntil}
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

  async findResult(context: ExecutionContext, transferId: string): Promise<RecordTransferResult | undefined> {
    const result = await this.transaction.execute<{ sentAt: string }>(sql`
      SELECT sent_at AS "sentAt"
      FROM workflow.record_transfers
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${transferId}::uuid
        AND ${context.principal.id} IN (sender_principal_id, recipient_principal_id)
    `);
    const row = result.rows[0];
    return row && { transferId, status: 'awaiting_acknowledgement', sentAt: new Date(row.sentAt) };
  }

  async findReceived(context: ExecutionContext, transferId: string): Promise<ReceivedRecordTransfer | undefined> {
    const result = await this.transaction.execute<{ record: ReceivedRecordTransfer['record']; sentAt: string }>(sql`
      SELECT payload AS record, sent_at AS "sentAt"
      FROM workflow.record_transfers
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${transferId}::uuid
        AND recipient_principal_id = ${context.principal.id}
    `);
    const row = result.rows[0];
    return row && { transferId, status: 'awaiting_acknowledgement', record: row.record, sentAt: new Date(row.sentAt) };
  }
}
