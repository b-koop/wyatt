import { randomUUID } from 'node:crypto';
import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext, OrganizationId, PrincipalId } from '@wyatt/kernel';
import type { BusinessNeedRequest, PurchaseRequestApproval, ReturnedPurchaseRequest, ReturnPurchaseRequestInput, SubmitBusinessNeedRequestInput } from '../contracts.js';
import type { BusinessNeedRequestRepository } from '../application/ports.js';

export class PostgresBusinessNeedRequestRepository implements BusinessNeedRequestRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async create(
    organizationId: OrganizationId,
    requesterPrincipalId: PrincipalId,
    input: SubmitBusinessNeedRequestInput,
    createdAt: Date,
  ): Promise<BusinessNeedRequest> {
    const result = await this.transaction.execute(sql`
      INSERT INTO procurement.business_need_requests (
        organization_id, id, item, quantity, work_site, requested_delivery_date,
        purpose, requester_principal_id, status, commitment_status, created_at,
        estimated_cost_minor, estimated_cost_currency
      ) VALUES (
        ${organizationId}::uuid, ${randomUUID()}::uuid, ${input.item}, ${input.quantity},
        ${input.workSite}, ${input.requestedDeliveryDate}::date, ${input.purpose},
        ${requesterPrincipalId}, 'pending_review',
        ${input.priorCommitmentMadeWithoutApproval ? 'unauthorized_commitment' : 'none'}, ${createdAt},
        ${input.estimatedCost?.amountMinor ?? null}::bigint, ${input.estimatedCost?.currency ?? null}
      )
      RETURNING organization_id, id, item, quantity, work_site,
        to_char(requested_delivery_date, 'YYYY-MM-DD') AS requested_delivery_date,
        purpose, requester_principal_id, status, commitment_status, created_at
    `);
    const row = result.rows[0];
    if (!row) throw new Error('Submitted business need request was not returned by PostgreSQL');
    return {
      id: String(row.id),
      organizationId: String(row.organization_id) as OrganizationId,
      item: String(row.item),
      quantity: Number(row.quantity),
      workSite: String(row.work_site),
      requestedDeliveryDate: String(row.requested_delivery_date),
      purpose: String(row.purpose),
      requesterPrincipalId: String(row.requester_principal_id) as PrincipalId,
      status: 'pending_review',
      commitmentStatus: String(row.commitment_status) as BusinessNeedRequest['commitmentStatus'],
      createdAt: row.created_at instanceof Date ? row.created_at : new Date(String(row.created_at)),
    };
  }
  async approve(context: ExecutionContext, requestId: string): Promise<PurchaseRequestApproval | undefined> {
    const result = await this.transaction.execute(sql`
      UPDATE procurement.business_need_requests
      SET status = 'approved', approved_by_principal_id = ${context.principal.id}, approved_at = ${context.now}
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${requestId}::uuid
        AND status = 'pending_review' AND commitment_status = 'none'
        AND requester_principal_id <> ${context.principal.id} AND estimated_cost_minor IS NOT NULL
      RETURNING id, status, approved_by_principal_id, approved_at
    `);
    const row = result.rows[0];
    if (!row) return undefined;
    return {
      requestId: String(row.id),
      status: 'approved',
      approvedByPrincipalId: String(row.approved_by_principal_id) as PrincipalId,
      approvedAt: row.approved_at instanceof Date ? row.approved_at : new Date(String(row.approved_at)),
    };
  }

  async returnForClarification(context: ExecutionContext, input: ReturnPurchaseRequestInput): Promise<ReturnedPurchaseRequest | undefined> {
    const result = await this.transaction.execute<Readonly<ReturnedPurchaseRequest>>(sql`
      UPDATE procurement.business_need_requests
      SET status = 'returned', clarification_reason = ${input.clarificationReason},
        returned_by_principal_id = ${context.principal.id}, returned_at = ${context.now}
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${input.requestId}::uuid
        AND status = 'pending_review' AND requester_principal_id <> ${context.principal.id}
      RETURNING id AS "requestId", status, clarification_reason AS "clarificationReason"
    `);
    return result.rows[0];
  }

  async getOwnReturn(context: ExecutionContext, requestId: string): Promise<ReturnedPurchaseRequest | undefined> {
    const result = await this.transaction.execute<Readonly<ReturnedPurchaseRequest>>(sql`
      SELECT id AS "requestId", status, clarification_reason AS "clarificationReason"
      FROM procurement.business_need_requests
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${requestId}::uuid
        AND status = 'returned' AND requester_principal_id = ${context.principal.id}
    `);
    return result.rows[0];
  }
}
