import { randomUUID } from 'node:crypto';
import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { OrganizationId, PrincipalId } from '@wyatt/kernel';
import type { BusinessNeedRequest, SubmitBusinessNeedRequestInput } from '../contracts.js';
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
        purpose, requester_principal_id, status, commitment_status, created_at
      ) VALUES (
        ${organizationId}::uuid, ${randomUUID()}::uuid, ${input.item}, ${input.quantity},
        ${input.workSite}, ${input.requestedDeliveryDate}::date, ${input.purpose},
        ${requesterPrincipalId}, 'pending_review',
        ${input.priorCommitmentMadeWithoutApproval ? 'unauthorized_commitment' : 'none'}, ${createdAt}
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
}
