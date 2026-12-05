import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  ContractorDetailRequestRepository, ContractorDetailRequestStatus, RequestContractorDetailInput, SubmitOwnContractorDetailInput,
} from '../application/contractor-detail-request.ts';

export class PostgresContractorDetailRequestRepository implements ContractorDetailRequestRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async request(context: ExecutionContext, input: RequestContractorDetailInput) {
    const result = await this.transaction.execute<{ id: string }>(sql`
      INSERT INTO workforce.contractor_detail_requests (organization_id, contractor_profile_id, field, requested_by, requested_at)
      SELECT organization_id, contractor_profile_id, ${input.field}, ${context.principal.id}, ${context.now}
      FROM workforce.contractor_profile_account_links
      WHERE organization_id = ${context.organizationId}::uuid AND contractor_profile_id = ${input.contractorProfileId}::uuid
        AND linked_at <= ${context.now}
      ON CONFLICT (organization_id, contractor_profile_id, field) DO NOTHING
      RETURNING id
    `);
    return result.rows[0]?.id;
  }

  async submit(context: ExecutionContext, input: SubmitOwnContractorDetailInput) {
    const result = await this.transaction.execute(sql`
      UPDATE workforce.contractor_detail_requests request
      SET submitted_value = ${input.value}, submitted_at = coalesce(request.submitted_at, ${context.now})
      FROM workforce.contractor_profile_account_links link
      WHERE request.organization_id = ${context.organizationId}::uuid AND request.id = ${input.requestId}::uuid
        AND link.organization_id = request.organization_id AND link.contractor_profile_id = request.contractor_profile_id
        AND link.contractor_principal_id = ${context.principal.id} AND link.linked_at <= ${context.now}
        AND request.requested_at <= ${context.now}
        AND (request.submitted_at IS NULL OR (request.submitted_at <= ${context.now} AND request.submitted_value = ${input.value}))
      RETURNING request.id
    `);
    return result.rows.length > 0;
  }

  async list(context: ExecutionContext, contractorProfileId: string) {
    const result = await this.transaction.execute<ContractorDetailRequestStatus>(sql`
      SELECT id AS "requestId", field, CASE WHEN submitted_at <= ${context.now} THEN 'submitted' ELSE 'missing' END AS status
      FROM workforce.contractor_detail_requests
      WHERE organization_id = ${context.organizationId}::uuid AND contractor_profile_id = ${contractorProfileId}::uuid
        AND requested_by = ${context.principal.id} AND requested_at <= ${context.now}
      ORDER BY field
    `);
    return result.rows;
  }
}
