import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  AssignDeliverySupportOwnerInput, DeliverySupportEscalation, DeliverySupportRepository, DeliverySupportRequest,
  DeliverySupportStatus, RecordDeliverySupportResponseCommitmentInput, SubmitDeliverySupportRequestInput,
} from '../application/delivery-support.ts';

export class PostgresDeliverySupportRepository implements DeliverySupportRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async assign(context: ExecutionContext, input: AssignDeliverySupportOwnerInput): ReturnType<DeliverySupportRepository['assign']> {
    const inserted = await this.transaction.execute(sql`
      INSERT INTO commerce.delivery_support_owners
        (organization_id, order_id, support_owner_principal_id, assigned_at, assigned_by)
      SELECT organization_id, id, ${input.supportOwnerPrincipalId}, ${context.now}, ${context.principal.id}
      FROM commerce.confirmed_orders
      WHERE organization_id = ${context.organizationId} AND id = ${input.orderReference}
        AND confirmed_by = ${context.principal.id} AND confirmed_at <= ${context.now}
      ON CONFLICT (organization_id, order_id) DO NOTHING
      RETURNING order_id
    `);
    if (inserted.rows.length) return 'assigned';

    const existing = await this.transaction.execute<{ matches: boolean }>(sql`
      SELECT (support_owner_principal_id = ${input.supportOwnerPrincipalId} AND assigned_at <= ${context.now}) AS matches
      FROM commerce.delivery_support_owners
      WHERE organization_id = ${context.organizationId} AND order_id = ${input.orderReference}
        AND assigned_by = ${context.principal.id}
    `);
    const owner = existing.rows[0];
    if (!owner) return 'not_found';
    return owner.matches ? 'assigned' : 'conflict';
  }

  async submit(context: ExecutionContext, input: SubmitDeliverySupportRequestInput): ReturnType<DeliverySupportRepository['submit']> {
    const ownedOrder = sql`accepted.organization_id = ${context.organizationId} AND accepted.id = ${input.orderReference}
      AND accepted.customer_principal_id = ${context.principal.id} AND accepted.confirmed_at <= ${context.now}`;
    const inserted = await this.transaction.execute(sql`
      INSERT INTO commerce.delivery_support_requests (organization_id, id, order_id, message, submitted_at, submitted_by)
      SELECT accepted.organization_id, ${input.requestReference}, accepted.id, ${input.message}, ${context.now}, ${context.principal.id}
      FROM commerce.confirmed_orders accepted
      JOIN commerce.delivery_support_owners owner
        ON (owner.organization_id, owner.order_id) = (accepted.organization_id, accepted.id)
        AND owner.assigned_at <= ${context.now}
      WHERE ${ownedOrder}
      ON CONFLICT (organization_id, id) DO NOTHING
      RETURNING id
    `);
    if (inserted.rows.length) return 'submitted';

    const existing = await this.transaction.execute<{ matches: boolean }>(sql`
      SELECT (order_id = ${input.orderReference} AND message = ${input.message} AND submitted_at <= ${context.now}) AS matches
      FROM commerce.delivery_support_requests
      WHERE organization_id = ${context.organizationId} AND id = ${input.requestReference}
        AND submitted_by = ${context.principal.id}
    `);
    const request = existing.rows[0];
    if (request) return request.matches ? 'submitted' : 'conflict';

    const source = await this.transaction.execute<{ assigned: boolean }>(sql`
      SELECT owner.order_id IS NOT NULL AS assigned
      FROM commerce.confirmed_orders accepted
      LEFT JOIN commerce.delivery_support_owners owner
        ON (owner.organization_id, owner.order_id) = (accepted.organization_id, accepted.id)
        AND owner.assigned_at <= ${context.now}
      WHERE ${ownedOrder}
    `);
    const order = source.rows[0];
    if (!order) return 'not_found';
    return order.assigned ? 'conflict' : 'support_owner_unassigned';
  }

  async recordResponseCommitment(
    context: ExecutionContext, input: RecordDeliverySupportResponseCommitmentInput,
  ): ReturnType<DeliverySupportRepository['recordResponseCommitment']> {
    const assigned = sql`request.organization_id = ${context.organizationId} AND request.id = ${input.requestReference}
      AND request.submitted_at <= ${context.now} AND owner.support_owner_principal_id = ${context.principal.id}`;
    const inserted = await this.transaction.execute(sql`
      INSERT INTO commerce.delivery_support_response_commitments
        (organization_id, request_id, response_due_at, reviewer_principal_id, next_update_within_minutes, recorded_at, recorded_by)
      SELECT request.organization_id, request.id, ${input.responseDueAt}, ${input.reviewerPrincipalId}, ${input.nextUpdateWithinMinutes},
        ${context.now}, ${context.principal.id}
      FROM commerce.delivery_support_requests request
      JOIN commerce.delivery_support_owners owner
        ON (owner.organization_id, owner.order_id) = (request.organization_id, request.order_id)
      WHERE ${assigned} AND ${input.responseDueAt}::timestamptz > ${context.now}::timestamptz
      ON CONFLICT (organization_id, request_id) DO NOTHING
      RETURNING request_id
    `);
    if (inserted.rows.length) return 'recorded';

    const existing = await this.transaction.execute<{ matches: boolean | null }>(sql`
      SELECT CASE WHEN commitment.request_id IS NOT NULL THEN (
        commitment.response_due_at = ${input.responseDueAt}
        AND commitment.reviewer_principal_id = ${input.reviewerPrincipalId}
        AND commitment.next_update_within_minutes = ${input.nextUpdateWithinMinutes}
        AND commitment.recorded_at <= ${context.now}
      ) END AS matches
      FROM commerce.delivery_support_requests request
      JOIN commerce.delivery_support_owners owner
        ON (owner.organization_id, owner.order_id) = (request.organization_id, request.order_id)
      LEFT JOIN commerce.delivery_support_response_commitments commitment
        ON (commitment.organization_id, commitment.request_id) = (request.organization_id, request.id)
      WHERE ${assigned}
    `);
    const row = existing.rows[0];
    if (!row) return 'not_found';
    if (row.matches === null) return 'invalid_input';
    return row.matches ? 'recorded' : 'conflict';
  }

  async escalate(context: ExecutionContext, requestReference: string): ReturnType<DeliverySupportRepository['escalate']> {
    // Both the initial escalation and a retry return the persisted update expectation.
    await this.transaction.execute(sql`
      INSERT INTO commerce.delivery_support_escalations (organization_id, request_id, escalated_at, next_update_at, escalated_by)
      SELECT request.organization_id, request.id, ${context.now},
        ${context.now}::timestamptz + make_interval(mins => commitment.next_update_within_minutes), ${context.principal.id}
      FROM commerce.delivery_support_requests request
      JOIN commerce.delivery_support_response_commitments commitment
        ON (commitment.organization_id, commitment.request_id) = (request.organization_id, request.id)
      WHERE request.organization_id = ${context.organizationId} AND request.id = ${requestReference}
        AND request.submitted_by = ${context.principal.id} AND commitment.response_due_at < ${context.now}
      ON CONFLICT (organization_id, request_id) DO NOTHING
    `);

    const status = await this.readOwnStatus(context, requestReference);
    if (!status) return 'not_found';
    if (status.nextUpdateAt) return {
      orderReference: status.orderReference, requestReference, status: 'escalated', nextUpdateAt: status.nextUpdateAt,
    };
    if (!status.responseDueAt) return 'response_commitment_missing';
    return status.responseDueAt >= context.now ? 'response_deadline_not_passed' : 'conflict';
  }

  async readAssignedEscalation(context: ExecutionContext, requestReference: string): Promise<DeliverySupportEscalation | undefined> {
    const result = await this.transaction.execute<
      Omit<DeliverySupportEscalation, 'status' | 'escalatedAt' | 'nextUpdateAt'> & { escalatedAt: Date | string; nextUpdateAt: Date | string }
    >(sql`
      SELECT request.id AS "requestReference", request.order_id AS "orderReference", request.message,
        escalation.escalated_at AS "escalatedAt", escalation.next_update_at AS "nextUpdateAt"
      FROM commerce.delivery_support_escalations escalation
      JOIN commerce.delivery_support_response_commitments commitment
        ON (commitment.organization_id, commitment.request_id) = (escalation.organization_id, escalation.request_id)
      JOIN commerce.delivery_support_requests request
        ON (request.organization_id, request.id) = (escalation.organization_id, escalation.request_id)
      WHERE escalation.organization_id = ${context.organizationId} AND escalation.request_id = ${requestReference}
        AND commitment.reviewer_principal_id = ${context.principal.id} AND escalation.escalated_at <= ${context.now}
    `);
    const row = result.rows[0];
    if (row) return { ...row, status: 'escalated', escalatedAt: new Date(row.escalatedAt), nextUpdateAt: new Date(row.nextUpdateAt) };
  }

  async readOwnStatus(context: ExecutionContext, requestReference: string): Promise<DeliverySupportStatus | undefined> {
    const result = await this.transaction.execute<
      Omit<DeliverySupportStatus, 'status' | 'responseDueAt' | 'nextUpdateAt'> & {
        responseDueAt: Date | string | null; nextUpdateAt: Date | string | null;
      }
    >(sql`
      SELECT request.id AS "requestReference", request.order_id AS "orderReference",
        commitment.response_due_at AS "responseDueAt", escalation.next_update_at AS "nextUpdateAt"
      FROM commerce.delivery_support_requests request
      LEFT JOIN commerce.delivery_support_response_commitments commitment
        ON (commitment.organization_id, commitment.request_id) = (request.organization_id, request.id)
        AND commitment.recorded_at <= ${context.now}
      LEFT JOIN commerce.delivery_support_escalations escalation
        ON (escalation.organization_id, escalation.request_id) = (request.organization_id, request.id)
        AND escalation.escalated_at <= ${context.now}
      WHERE request.organization_id = ${context.organizationId} AND request.id = ${requestReference}
        AND request.submitted_by = ${context.principal.id} AND request.submitted_at <= ${context.now}
    `);
    const row = result.rows[0];
    if (row) return {
      ...row, status: row.nextUpdateAt ? 'escalated' : 'open',
      responseDueAt: row.responseDueAt ? new Date(row.responseDueAt) : null,
      nextUpdateAt: row.nextUpdateAt ? new Date(row.nextUpdateAt) : null,
    };
  }

  async readAssigned(context: ExecutionContext, requestReference: string): Promise<DeliverySupportRequest | undefined> {
    const result = await this.transaction.execute<
      Omit<DeliverySupportRequest, 'submittedAt'> & { submittedAt: string | Date }
    >(sql`
      SELECT request.id AS "requestReference", request.order_id AS "orderReference",
        request.message, request.submitted_at AS "submittedAt",
        CASE WHEN escalation.request_id IS NULL THEN 'open' ELSE 'escalated' END AS status
      FROM commerce.delivery_support_requests request
      JOIN commerce.delivery_support_owners owner
        ON (owner.organization_id, owner.order_id) = (request.organization_id, request.order_id)
      LEFT JOIN commerce.delivery_support_escalations escalation
        ON (escalation.organization_id, escalation.request_id) = (request.organization_id, request.id)
        AND escalation.escalated_at <= ${context.now}
      WHERE request.organization_id = ${context.organizationId} AND request.id = ${requestReference}
        AND owner.support_owner_principal_id = ${context.principal.id} AND request.submitted_at <= ${context.now}
    `);
    const row = result.rows[0];
    if (row) return { ...row, submittedAt: new Date(row.submittedAt) };
  }
}
