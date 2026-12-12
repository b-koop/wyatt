import { randomUUID } from 'node:crypto';
import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext, OrganizationId, PrincipalId } from '@wyatt/kernel';
import type { AssignedBusinessNeedRequest, AssignBusinessNeedRequestInput, BusinessNeedRequest, ConfigurePurchaseApprovalLimitInput, PurchaseRequestApproval, RejectedPurchaseRequest, ReturnedPurchaseRequest, ReturnPurchaseRequestInput, SubmitBusinessNeedRequestInput } from '../contracts.js';
import type { AssignedBusinessNeedRequestRepository, BusinessNeedRequestRepository } from '../application/ports.js';

export class PostgresBusinessNeedRequestRepository implements BusinessNeedRequestRepository, AssignedBusinessNeedRequestRepository {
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
        estimated_cost_minor, estimated_cost_currency, requesting_team
      ) VALUES (
        ${organizationId}::uuid, ${randomUUID()}::uuid, ${input.item}, ${input.quantity},
        ${input.workSite}, ${input.requestedDeliveryDate}::date, ${input.purpose},
        ${requesterPrincipalId}, 'pending_review',
        ${input.priorCommitmentMadeWithoutApproval ? 'unauthorized_commitment' : 'none'}, ${createdAt},
        ${input.estimatedCost?.amountMinor ?? null}::bigint, ${input.estimatedCost?.currency ?? null}, ${input.requestingTeam ?? null}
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

  async assign(context: ExecutionContext, input: AssignBusinessNeedRequestInput): Promise<AssignedBusinessNeedRequest | undefined> {
    const result = await this.transaction.execute(sql`
      UPDATE procurement.business_need_requests
      SET assigned_approver_principal_id = ${input.approverPrincipalId}
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${input.requestId}::uuid
        AND status = 'pending_review'
      RETURNING id, item, quantity, work_site, requesting_team, purpose, requester_principal_id, status, created_at
    `);
    const row = result.rows[0];
    return row ? toAssignedRequest(row) : undefined;
  }

  async listAssigned(context: ExecutionContext): Promise<AssignedBusinessNeedRequest[]> {
    const result = await this.transaction.execute(sql`
      SELECT id, item, quantity, work_site, requesting_team, purpose, requester_principal_id, status, created_at
      FROM procurement.business_need_requests
      WHERE organization_id = ${context.organizationId}::uuid
        AND assigned_approver_principal_id = ${context.principal.id} AND status = 'pending_review'
      ORDER BY created_at DESC, id
    `);
    return result.rows.map(toAssignedRequest);
  }

  async getAssigned(context: ExecutionContext, requestId: string): Promise<AssignedBusinessNeedRequest | undefined> {
    const result = await this.transaction.execute(sql`
      SELECT id, item, quantity, work_site, requesting_team, purpose, requester_principal_id, status, created_at
      FROM procurement.business_need_requests
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${requestId}::uuid
        AND assigned_approver_principal_id = ${context.principal.id} AND status = 'pending_review'
    `);
    const row = result.rows[0];
    return row ? toAssignedRequest(row) : undefined;
  }
  async approve(context: ExecutionContext, requestId: string): Promise<PurchaseRequestApproval | undefined> {
    const result = await this.transaction.execute(sql`
      UPDATE procurement.business_need_requests
      SET status = 'approved', approved_by_principal_id = ${context.principal.id}, approved_at = ${context.now}
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${requestId}::uuid
        AND status = 'pending_review' AND commitment_status = 'none'
        AND requester_principal_id <> ${context.principal.id} AND estimated_cost_minor IS NOT NULL
        AND (
          NOT EXISTS (
            SELECT 1 FROM procurement.purchase_approval_limits AS delegation
            WHERE delegation.organization_id = business_need_requests.organization_id
              AND delegation.approver_principal_id = ${context.principal.id}
          )
          OR EXISTS (
            SELECT 1 FROM procurement.purchase_approval_limits AS delegation
            WHERE delegation.organization_id = business_need_requests.organization_id
              AND delegation.approver_principal_id = ${context.principal.id}
              AND delegation.currency = business_need_requests.estimated_cost_currency
              AND delegation.maximum_amount_minor >= business_need_requests.estimated_cost_minor
          )
        )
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

  async configureLimit(context: ExecutionContext, input: ConfigurePurchaseApprovalLimitInput): Promise<void> {
    await this.transaction.execute(sql`
      INSERT INTO procurement.purchase_approval_limits
        (organization_id, approver_principal_id, currency, maximum_amount_minor, configured_by_principal_id, configured_at)
      VALUES (${context.organizationId}::uuid, ${input.approverPrincipalId}, ${input.currency},
        ${input.maximumAmountMinor}::bigint, ${context.principal.id}, ${context.now})
      ON CONFLICT (organization_id, approver_principal_id, currency) DO UPDATE
      SET maximum_amount_minor = excluded.maximum_amount_minor,
        configured_by_principal_id = excluded.configured_by_principal_id, configured_at = excluded.configured_at
    `);
  }

  async rejectOutsideAuthority(context: ExecutionContext, requestId: string): Promise<RejectedPurchaseRequest | undefined> {
    const result = await this.transaction.execute<Readonly<RejectedPurchaseRequest>>(sql`
      UPDATE procurement.business_need_requests AS request
      SET status = 'rejected', rejection_reason = 'exceeds_delegated_authority',
        rejected_by_principal_id = ${context.principal.id}, rejected_at = ${context.now}
      WHERE request.organization_id = ${context.organizationId}::uuid AND request.id = ${requestId}::uuid
        AND request.status = 'pending_review' AND request.requester_principal_id <> ${context.principal.id}
        AND EXISTS (
          SELECT 1 FROM procurement.purchase_approval_limits AS delegation
          WHERE delegation.organization_id = request.organization_id
            AND delegation.approver_principal_id = ${context.principal.id}
            AND delegation.currency = request.estimated_cost_currency
            AND delegation.maximum_amount_minor < request.estimated_cost_minor
        )
      RETURNING request.id AS "requestId", request.status, request.rejection_reason AS reason
    `);
    return result.rows[0];
  }

  async getOwnRejection(context: ExecutionContext, requestId: string): Promise<RejectedPurchaseRequest | undefined> {
    const result = await this.transaction.execute<Readonly<RejectedPurchaseRequest>>(sql`
      SELECT id AS "requestId", status, rejection_reason AS reason
      FROM procurement.business_need_requests
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${requestId}::uuid
        AND status = 'rejected' AND requester_principal_id = ${context.principal.id}
    `);
    return result.rows[0];
  }
}

function toAssignedRequest(row: Record<string, unknown>): AssignedBusinessNeedRequest {
  return {
    id: String(row.id),
    item: String(row.item),
    quantity: Number(row.quantity),
    workSite: String(row.work_site),
    ...(row.requesting_team === null || row.requesting_team === undefined ? {} : { requestingTeam: String(row.requesting_team) }),
    purpose: String(row.purpose),
    requesterPrincipalId: String(row.requester_principal_id) as PrincipalId,
    status: 'pending_review',
    createdAt: row.created_at instanceof Date ? row.created_at : new Date(String(row.created_at)),
  };
}
