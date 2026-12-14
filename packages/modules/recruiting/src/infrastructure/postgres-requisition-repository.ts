import { randomUUID } from 'node:crypto';
import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { OrganizationId, PrincipalId } from '@wyatt/kernel';
import type { ApprovedRequisitionInput, Requisition, RequisitionRequest, RequisitionRequestInput } from '../contracts.ts';
import type { RequisitionRepository } from '../application/ports.ts';

export class PostgresRequisitionRepository implements RequisitionRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async create(
    organizationId: OrganizationId,
    input: ApprovedRequisitionInput,
    openedAt: Date,
    openedByPrincipalId: PrincipalId,
  ): Promise<Requisition> {
    const result = await this.transaction.execute(sql`
      INSERT INTO recruiting.requisitions (
        organization_id, id, role_title, approved_budget_reference, location,
        hiring_manager_id, status, opened_at, opened_by_principal_id
      ) VALUES (
        ${organizationId}::uuid, ${randomUUID()}::uuid, ${input.roleTitle},
        ${input.approvedBudgetReference}, ${input.location}, ${input.hiringManagerId},
        'sourcing', ${openedAt}, ${openedByPrincipalId}
      )
      RETURNING organization_id, id, role_title, approved_budget_reference, location,
        hiring_manager_id, status, opened_at
    `);
    const row = result.rows[0];
    if (!row) throw new Error('Opened requisition was not returned by PostgreSQL');
    return toRequisition(row);
  }

  async get(organizationId: OrganizationId, requisitionId: string): Promise<Requisition | undefined> {
    const result = await this.transaction.execute(sql`
      SELECT organization_id, id, role_title, approved_budget_reference, location,
        hiring_manager_id, status, opened_at
      FROM recruiting.requisitions
      WHERE organization_id = ${organizationId}::uuid AND id = ${requisitionId}::uuid
        AND status = 'sourcing'
    `);
    const row = result.rows[0];
    return row ? toRequisition(row) : undefined;
  }
  async createRequest(
    organizationId: OrganizationId,
    input: RequisitionRequestInput,
    requestedAt: Date,
    principalId: PrincipalId,
  ): Promise<RequisitionRequest> {
    const result = await this.transaction.execute(sql`
      INSERT INTO recruiting.requisitions (
        organization_id, id, role_title, approved_budget_reference, location,
        hiring_manager_id, status, requested_at, business_need, duties, requester_principal_id
      ) VALUES (
        ${organizationId}::uuid, ${randomUUID()}::uuid, ${input.roleTitle},
        NULL, ${input.location}, ${principalId}, 'awaiting_review',
        ${requestedAt}, ${input.businessNeed}, ${input.duties}, ${principalId}
      )
      RETURNING organization_id, id, role_title, business_need, duties, location,
        hiring_manager_id, requester_principal_id, status, requested_at
    `);
    const row = result.rows[0];
    if (!row) throw new Error('Requisition request was not returned by PostgreSQL');
    return toRequisitionRequest(row);
  }

  async getRequest(organizationId: OrganizationId, requestId: string): Promise<RequisitionRequest | undefined> {
    const result = await this.transaction.execute(sql`
      SELECT organization_id, id, role_title, business_need, duties, location,
        hiring_manager_id, requester_principal_id, status, requested_at
      FROM recruiting.requisitions
      WHERE organization_id = ${organizationId}::uuid AND id = ${requestId}::uuid
        AND status = 'awaiting_review'
    `);
    const row = result.rows[0];
    return row ? toRequisitionRequest(row) : undefined;
  }
}

function toRequisitionRequest(row: Record<string, unknown>): RequisitionRequest {
  return {
    id: String(row.id),
    organizationId: String(row.organization_id) as OrganizationId,
    roleTitle: String(row.role_title),
    businessNeed: String(row.business_need),
    duties: String(row.duties),
    location: String(row.location),
    hiringManagerId: String(row.hiring_manager_id),
    requesterPrincipalId: String(row.requester_principal_id),
    status: 'awaiting_review',
    requestedAt: row.requested_at instanceof Date ? row.requested_at : new Date(String(row.requested_at)),
  };
}
  

function toRequisition(row: Record<string, unknown>): Requisition {
  return {
    id: String(row.id),
    organizationId: String(row.organization_id) as OrganizationId,
    roleTitle: String(row.role_title),
    approvedBudgetReference: String(row.approved_budget_reference),
    location: String(row.location),
    hiringManagerId: String(row.hiring_manager_id),
    status: 'sourcing',
    openedAt: row.opened_at instanceof Date ? row.opened_at : new Date(String(row.opened_at)),
  };
}
