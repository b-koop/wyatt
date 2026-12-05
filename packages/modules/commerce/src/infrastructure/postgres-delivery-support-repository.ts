import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  AssignDeliverySupportOwnerInput, DeliverySupportRepository, DeliverySupportRequest, SubmitDeliverySupportRequestInput,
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

  async readAssigned(context: ExecutionContext, requestReference: string): Promise<DeliverySupportRequest | undefined> {
    const result = await this.transaction.execute<
      Omit<DeliverySupportRequest, 'status' | 'submittedAt'> & { submittedAt: string | Date }
    >(sql`
      SELECT request.id AS "requestReference", request.order_id AS "orderReference",
        request.message, request.submitted_at AS "submittedAt"
      FROM commerce.delivery_support_requests request
      JOIN commerce.delivery_support_owners owner
        ON (owner.organization_id, owner.order_id) = (request.organization_id, request.order_id)
      WHERE request.organization_id = ${context.organizationId} AND request.id = ${requestReference}
        AND owner.support_owner_principal_id = ${context.principal.id} AND request.submitted_at <= ${context.now}
    `);
    const row = result.rows[0];
    if (row) return { ...row, status: 'open', submittedAt: new Date(row.submittedAt) };
  }
}
