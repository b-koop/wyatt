import { randomUUID } from 'node:crypto';
import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import { BUSINESS_REQUEST_APPROVAL_ACTION, type OutstandingRecordTransfer, type RecordTransferBlock, type RecordTransferGroupEntry, type RecordTransferException, type RecordTransferMonitoringEntry, type RecordTransferMismatch, type RecordTransferMismatchInput, type ReportRecordTransferMismatchInput, type ResolveRecordTransferMismatchInput, type ReceivedRecordTransfer, type RecordTransferResult, type SendApprovedRecordInput } from '../contracts.js';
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
    await this.lockTransferPermission(context, input);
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
        AND NOT EXISTS (
          SELECT 1 FROM workflow.record_transfer_permission_revocations revoked
          WHERE revoked.organization_id = permission.organization_id AND revoked.request_id = permission.request_id
            AND revoked.recipient_principal_id = permission.recipient_principal_id
        )
        AND NOT EXISTS (
          SELECT 1 FROM workflow.record_transfer_failures failure
          WHERE failure.organization_id = permission.organization_id AND failure.request_id = permission.request_id
            AND failure.recipient_principal_id = permission.recipient_principal_id
            AND NOT EXISTS (
              SELECT 1 FROM workflow.record_transfer_recovery_approvals recovery
              WHERE recovery.organization_id = failure.organization_id AND recovery.request_id = failure.request_id
                AND recovery.recipient_principal_id = failure.recipient_principal_id
                AND recovery.approved_at <= ${context.now}
            )
        )
      ON CONFLICT DO NOTHING
      RETURNING id
    `);
    return result.rows.length ? id : undefined;
  }

  async revokePermission(context: ExecutionContext, input: SendApprovedRecordInput): Promise<boolean> {
    await this.lockTransferPermission(context, input);
    const result = await this.transaction.execute(sql`
      INSERT INTO workflow.record_transfer_permission_revocations
        (organization_id, request_id, recipient_principal_id, revoked_at, access_reviewer_principal_id)
      SELECT organization_id, request_id, recipient_principal_id, ${context.now}, ${context.principal.id}
      FROM workflow.record_transfer_authorizations
      WHERE organization_id = ${context.organizationId}::uuid AND request_id = ${input.requestId}::uuid
        AND recipient_principal_id = ${input.recipientPrincipalId} AND authorized_at <= ${context.now}
      ON CONFLICT DO NOTHING
      RETURNING request_id
    `);
    return result.rows.length > 0;
  }

  async findBlock(context: ExecutionContext, input: SendApprovedRecordInput): Promise<RecordTransferBlock | undefined> {
    const result = await this.transaction.execute<{ revokedAt: string; accessReviewerPrincipalId: string }>(sql`
      SELECT revoked.revoked_at AS "revokedAt", revoked.access_reviewer_principal_id AS "accessReviewerPrincipalId"
      FROM workflow.record_transfer_permission_revocations revoked
      JOIN workflow.business_requests request
        ON request.organization_id = revoked.organization_id AND request.id = revoked.request_id
      WHERE revoked.organization_id = ${context.organizationId}::uuid AND revoked.request_id = ${input.requestId}::uuid
        AND revoked.recipient_principal_id = ${input.recipientPrincipalId}
        AND ${context.principal.id} IN (request.requester_principal_id, revoked.recipient_principal_id, revoked.access_reviewer_principal_id)
        AND NOT EXISTS (
          SELECT 1 FROM workflow.record_transfers transfer
          WHERE transfer.organization_id = revoked.organization_id AND transfer.request_id = revoked.request_id
            AND transfer.recipient_principal_id = revoked.recipient_principal_id
        )
    `);
    const row = result.rows[0];
    return row && {
      status: 'blocked', reason: 'permission_revoked', revokedAt: new Date(row.revokedAt),
      accessReviewerPrincipalId: row.accessReviewerPrincipalId,
    };
  }

  async recordFailure(context: ExecutionContext, input: SendApprovedRecordInput): Promise<boolean> {
    await this.lockTransferPermission(context, input);
    const result = await this.transaction.execute(sql`
      INSERT INTO workflow.record_transfer_failures
        (organization_id, request_id, recipient_principal_id, reported_at, reported_by)
      SELECT permission.organization_id, permission.request_id, permission.recipient_principal_id, ${context.now}, ${context.principal.id}
      FROM workflow.record_transfer_authorizations permission
      JOIN workflow.business_requests request
        ON request.organization_id = permission.organization_id AND request.id = permission.request_id
      WHERE permission.organization_id = ${context.organizationId}::uuid AND permission.request_id = ${input.requestId}::uuid
        AND permission.recipient_principal_id = ${input.recipientPrincipalId}
        AND request.requester_principal_id = ${context.principal.id}
        AND EXISTS (
          SELECT 1 FROM workflow.approval_policy_requests approval
          WHERE approval.organization_id = request.organization_id AND approval.subject_id = request.id
            AND approval.action = ${BUSINESS_REQUEST_APPROVAL_ACTION} AND approval.decision = 'approved'
            AND approval.decided_at <= ${context.now}
        )
        AND NOT EXISTS (
          SELECT 1 FROM workflow.record_transfers transfer
          WHERE transfer.organization_id = permission.organization_id AND transfer.request_id = permission.request_id
            AND transfer.recipient_principal_id = permission.recipient_principal_id
        )
      ON CONFLICT DO NOTHING
      RETURNING request_id
    `);
    return result.rows.length > 0;
  }

  async approveRecovery(context: ExecutionContext, input: SendApprovedRecordInput): Promise<boolean> {
    await this.lockTransferPermission(context, input);
    const result = await this.transaction.execute(sql`
      INSERT INTO workflow.record_transfer_recovery_approvals
        (organization_id, request_id, recipient_principal_id, approved_at)
      SELECT failure.organization_id, failure.request_id, failure.recipient_principal_id, ${context.now}
      FROM workflow.record_transfer_failures failure
      JOIN workflow.record_transfer_authorizations permission
        USING (organization_id, request_id, recipient_principal_id)
      WHERE failure.organization_id = ${context.organizationId}::uuid AND failure.request_id = ${input.requestId}::uuid
        AND failure.recipient_principal_id = ${input.recipientPrincipalId}
        AND failure.recipient_principal_id = ${context.principal.id} AND failure.reported_at <= ${context.now}
        AND permission.authorized_at <= ${context.now} AND permission.valid_until > ${context.now}
        AND NOT EXISTS (
          SELECT 1 FROM workflow.record_transfers transfer
          WHERE (transfer.organization_id, transfer.request_id, transfer.recipient_principal_id)
            = (failure.organization_id, failure.request_id, failure.recipient_principal_id)
        )
        AND NOT EXISTS (
          SELECT 1 FROM workflow.record_transfer_permission_revocations revoked
          WHERE (revoked.organization_id, revoked.request_id, revoked.recipient_principal_id)
            = (failure.organization_id, failure.request_id, failure.recipient_principal_id)
        )
      ON CONFLICT DO NOTHING
      RETURNING request_id
    `);
    return result.rows.length > 0;
  }

  async listMonitoringEntries(context: ExecutionContext): Promise<RecordTransferMonitoringEntry[]> {
    const result = await this.transaction.execute<RecordTransferMonitoringEntry>(sql`
      SELECT permission.request_id AS "requestId", permission.recipient_principal_id AS "recipientPrincipalId",
        CASE
          WHEN receipt.disposition = 'acknowledged' THEN 'completed'
          WHEN transfer.id IS NOT NULL AND receipt.disposition IS NULL AND permission.review_by <= ${context.now} THEN 'overdue'
          ELSE 'unresolved'
        END AS status,
        CASE
          WHEN receipt.disposition IS NOT NULL THEN receipt.disposition
          WHEN transfer.id IS NOT NULL THEN 'awaiting_acknowledgement'
          ELSE 'failed'
        END AS detail,
        COALESCE(transfer.sender_principal_id, failure.reported_by) AS "ownerPrincipalId"
      FROM workflow.record_transfer_authorizations permission
      LEFT JOIN workflow.record_transfers transfer
        ON (transfer.organization_id, transfer.request_id, transfer.recipient_principal_id)
          = (permission.organization_id, permission.request_id, permission.recipient_principal_id)
        AND transfer.sent_at <= ${context.now}
      LEFT JOIN workflow.record_transfer_acknowledgements receipt
        ON (receipt.organization_id, receipt.transfer_id) = (transfer.organization_id, transfer.id)
        AND receipt.acknowledged_at <= ${context.now}
      LEFT JOIN workflow.record_transfer_failures failure
        ON (failure.organization_id, failure.request_id, failure.recipient_principal_id)
          = (permission.organization_id, permission.request_id, permission.recipient_principal_id)
        AND failure.reported_at <= ${context.now}
      WHERE permission.organization_id = ${context.organizationId}::uuid
        AND (transfer.id IS NOT NULL OR failure.request_id IS NOT NULL)
        AND ${context.principal.id} IN (permission.recipient_principal_id, COALESCE(transfer.sender_principal_id, failure.reported_by))
      ORDER BY COALESCE(transfer.sent_at, failure.reported_at), permission.request_id, permission.recipient_principal_id
    `);
    return result.rows;
  }

  async listExceptions(context: ExecutionContext): Promise<RecordTransferException[]> {
    const result = await this.transaction.execute<{
      requestId: string;
      recipientPrincipalId: string;
      reportedAt: string;
      ownerPrincipalId: string;
      nextAction: RecordTransferException['nextAction'];
    }>(sql`
      SELECT failure.request_id AS "requestId", failure.recipient_principal_id AS "recipientPrincipalId",
        failure.reported_at AS "reportedAt", failure.reported_by AS "ownerPrincipalId",
        CASE
          WHEN revoked.request_id IS NOT NULL OR permission.valid_until <= ${context.now}
            THEN 'review_transfer_authorization'
          WHEN recovery.approved_at <= ${context.now} THEN 'send_approved_recovery'
          ELSE 'confirm_recovery_with_recipient'
        END AS "nextAction"
      FROM workflow.record_transfer_failures failure
      JOIN workflow.record_transfer_authorizations permission
        USING (organization_id, request_id, recipient_principal_id)
      LEFT JOIN workflow.record_transfer_recovery_approvals recovery
        USING (organization_id, request_id, recipient_principal_id)
      LEFT JOIN workflow.record_transfer_permission_revocations revoked
        USING (organization_id, request_id, recipient_principal_id)
      WHERE failure.organization_id = ${context.organizationId}::uuid
        AND ${context.principal.id} IN (failure.reported_by, failure.recipient_principal_id)
        AND failure.reported_at <= ${context.now}
        AND NOT EXISTS (
          SELECT 1 FROM workflow.record_transfers transfer
          WHERE (transfer.organization_id, transfer.request_id, transfer.recipient_principal_id)
            = (failure.organization_id, failure.request_id, failure.recipient_principal_id)
        )
      ORDER BY failure.reported_at, failure.request_id, failure.recipient_principal_id
    `);
    return result.rows.map(row => ({ ...row, status: 'failed', reportedAt: new Date(row.reportedAt) }));
  }

  async reconcileGroup(context: ExecutionContext, records: readonly SendApprovedRecordInput[]): Promise<RecordTransferGroupEntry[]> {
    const result = await this.transaction.execute<RecordTransferGroupEntry>(sql`
      SELECT permission.request_id AS "requestId", permission.recipient_principal_id AS "recipientPrincipalId",
        CASE
          WHEN receipt.disposition IS NOT NULL THEN receipt.disposition
          WHEN transfer.id IS NOT NULL THEN 'awaiting_acknowledgement'
          WHEN failure.request_id IS NOT NULL THEN 'failed'
          ELSE 'pending'
        END AS status,
        (transfer.id IS NULL AND recovery.approved_at IS NOT NULL AND recovery.approved_at <= ${context.now}
          AND permission.authorized_at <= ${context.now} AND permission.valid_until > ${context.now}
          AND revoked.request_id IS NULL) AS "availableForRecovery"
      FROM jsonb_array_elements(${JSON.stringify(records)}::jsonb) WITH ORDINALITY AS target(record, position)
      JOIN workflow.record_transfer_authorizations permission
        ON permission.organization_id = ${context.organizationId}::uuid
        AND permission.request_id = (target.record ->> 'requestId')::uuid
        AND permission.recipient_principal_id = target.record ->> 'recipientPrincipalId'
      JOIN workflow.business_requests request
        ON (request.organization_id, request.id) = (permission.organization_id, permission.request_id)
      LEFT JOIN workflow.record_transfers transfer
        ON (transfer.organization_id, transfer.request_id, transfer.recipient_principal_id)
          = (permission.organization_id, permission.request_id, permission.recipient_principal_id)
      LEFT JOIN workflow.record_transfer_acknowledgements receipt
        ON (receipt.organization_id, receipt.transfer_id) = (transfer.organization_id, transfer.id)
      LEFT JOIN workflow.record_transfer_failures failure
        ON (failure.organization_id, failure.request_id, failure.recipient_principal_id)
          = (permission.organization_id, permission.request_id, permission.recipient_principal_id)
      LEFT JOIN workflow.record_transfer_recovery_approvals recovery
        ON (recovery.organization_id, recovery.request_id, recovery.recipient_principal_id)
          = (permission.organization_id, permission.request_id, permission.recipient_principal_id)
      LEFT JOIN workflow.record_transfer_permission_revocations revoked
        ON (revoked.organization_id, revoked.request_id, revoked.recipient_principal_id)
          = (permission.organization_id, permission.request_id, permission.recipient_principal_id)
      WHERE ${context.principal.id} IN (request.requester_principal_id, permission.recipient_principal_id)
        OR ${context.principal.id} = transfer.sender_principal_id
      ORDER BY target.position
    `);
    return result.rows;
  }

  private async lockTransferPermission(context: ExecutionContext, input: SendApprovedRecordInput): Promise<void> {
    // Serialize sends and revocations before either operation reads the current permission.
    await this.transaction.execute(sql`
      SELECT pg_advisory_xact_lock(hashtextextended(jsonb_build_array(
        'workflow.record_transfer_permission'::text, ${context.organizationId}::uuid,
        ${input.requestId}::uuid, ${input.recipientPrincipalId}::text
      )::text, 0))
    `);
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

  async reportMismatch(context: ExecutionContext, input: ReportRecordTransferMismatchInput): Promise<boolean> {
    const result = await this.transaction.execute(sql`
      INSERT INTO workflow.record_transfer_mismatches (organization_id, transfer_id, field, reason, reported_at)
      SELECT organization_id, id, ${input.field}, ${input.reason}, ${context.now}
      FROM workflow.record_transfers
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${input.transferId}::uuid
        AND recipient_principal_id = ${context.principal.id} AND sent_at <= ${context.now}
        AND jsonb_typeof(payload -> ${input.field}::text) = 'string'
      ON CONFLICT DO NOTHING
      RETURNING transfer_id
    `);
    return result.rows.length > 0;
  }

  async resolveMismatch(context: ExecutionContext, input: ResolveRecordTransferMismatchInput): Promise<boolean> {
    const result = await this.transaction.execute(sql`
      INSERT INTO workflow.record_transfer_mismatch_resolutions
        (organization_id, transfer_id, field, corrected_value, decided_at)
      SELECT mismatch.organization_id, mismatch.transfer_id, mismatch.field, ${input.correctedValue}, ${context.now}
      FROM workflow.record_transfer_mismatches mismatch
      JOIN workflow.record_transfers transfer
        ON transfer.organization_id = mismatch.organization_id AND transfer.id = mismatch.transfer_id
      WHERE mismatch.organization_id = ${context.organizationId}::uuid AND mismatch.transfer_id = ${input.transferId}::uuid
        AND mismatch.field = ${input.field} AND mismatch.reported_at <= ${context.now}
        AND transfer.sender_principal_id = ${context.principal.id}
      ON CONFLICT DO NOTHING
      RETURNING transfer_id
    `);
    return result.rows.length > 0;
  }

  async findMismatch(context: ExecutionContext, input: RecordTransferMismatchInput): Promise<RecordTransferMismatch | undefined> {
    const result = await this.transaction.execute<{
      reason: ReportRecordTransferMismatchInput['reason'];
      originalValue: string;
      correctedValue: string | null;
      decidedAt: string | null;
    }>(sql`
      SELECT mismatch.reason, transfer.payload ->> mismatch.field AS "originalValue",
        resolution.corrected_value AS "correctedValue", resolution.decided_at AS "decidedAt"
      FROM workflow.record_transfer_mismatches mismatch
      JOIN workflow.record_transfers transfer
        ON transfer.organization_id = mismatch.organization_id AND transfer.id = mismatch.transfer_id
      LEFT JOIN workflow.record_transfer_mismatch_resolutions resolution
        ON resolution.organization_id = mismatch.organization_id AND resolution.transfer_id = mismatch.transfer_id
        AND resolution.field = mismatch.field
      WHERE mismatch.organization_id = ${context.organizationId}::uuid AND mismatch.transfer_id = ${input.transferId}::uuid
        AND mismatch.field = ${input.field}
        AND ${context.principal.id} IN (transfer.sender_principal_id, transfer.recipient_principal_id)
    `);
    const row = result.rows[0];
    if (!row) return undefined;
    const mismatch = { ...input, reason: row.reason, originalValue: row.originalValue };
    if (row.correctedValue === null || row.decidedAt === null) return { ...mismatch, status: 'unresolved' };
    return { ...mismatch, status: 'resolved', correctedValue: row.correctedValue, decidedAt: new Date(row.decidedAt) };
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
