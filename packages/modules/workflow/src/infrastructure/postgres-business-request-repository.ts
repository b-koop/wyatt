import { randomUUID } from 'node:crypto';
import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type { BusinessRequestReceipt, ConfigureBusinessRequestRouteInput, SubmitBusinessRequestInput } from '../contracts.js';
import type { BusinessRequestRepository } from '../application/business-request.js';

export class PostgresBusinessRequestRepository implements BusinessRequestRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async configureRoute(context: ExecutionContext, input: ConfigureBusinessRequestRouteInput): Promise<boolean> {
    const result = await this.transaction.execute(sql`
      INSERT INTO workflow.business_request_routes (organization_id, business_area, next_step_owner, configured_by, configured_at)
      VALUES (${context.organizationId}::uuid, ${input.businessArea}, ${input.nextStepOwner}, ${context.principal.id}, ${context.now})
      ON CONFLICT DO NOTHING
      RETURNING business_area
    `);
    return result.rows.length > 0;
  }

  async submit(context: ExecutionContext, input: SubmitBusinessRequestInput): Promise<string | undefined> {
    const id = randomUUID();
    const result = await this.transaction.execute(sql`
      INSERT INTO workflow.business_requests
        (organization_id, id, requester_principal_id, request_reference, business_area, description, supporting_information, received_at)
      SELECT organization_id, ${id}::uuid, ${context.principal.id}, ${input.requestReference}, business_area,
        ${input.description}, ${input.supportingInformation}, ${context.now}
      FROM workflow.business_request_routes
      WHERE organization_id = ${context.organizationId}::uuid AND business_area = ${input.businessArea}
      ON CONFLICT DO NOTHING
      RETURNING id
    `);
    return result.rows.length ? id : undefined;
  }

  async findOwn(context: ExecutionContext, id: string): Promise<BusinessRequestReceipt | undefined> {
    const result = await this.transaction.execute<Omit<BusinessRequestReceipt, 'status' | 'receivedAt'> & { receivedAt: string }>(sql`
      SELECT request.id, request.request_reference AS "requestReference", request.business_area AS "businessArea",
        request.description, request.supporting_information AS "supportingInformation",
        route.next_step_owner AS "nextStepOwner", request.received_at AS "receivedAt"
      FROM workflow.business_requests request
      JOIN workflow.business_request_routes route
        ON route.organization_id = request.organization_id AND route.business_area = request.business_area
      WHERE request.organization_id = ${context.organizationId}::uuid AND request.id = ${id}::uuid
        AND request.requester_principal_id = ${context.principal.id}
    `);
    const row = result.rows[0];
    return row && { ...row, status: 'received', receivedAt: new Date(row.receivedAt) };
  }
}
