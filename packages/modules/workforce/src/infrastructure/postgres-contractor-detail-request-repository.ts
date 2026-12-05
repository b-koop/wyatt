import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type {
  ContractorDetailPurposeQuestion, ContractorEvidenceStatus, ReviewContractorEvidenceInput, ContractorDetailRequestRepository, ContractorDetailRequestStatus, RequestContractorDetailInput, SubmitOwnContractorDetailInput,
} from '../application/contractor-detail-request.ts';

export class PostgresContractorDetailRequestRepository implements ContractorDetailRequestRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async request(context: ExecutionContext, input: RequestContractorDetailInput, kind: 'detail' | 'evidence') {
    const result = await this.transaction.execute<{ id: string }>(sql`
      INSERT INTO workforce.contractor_detail_requests (organization_id, contractor_profile_id, field, requested_by, requested_at, kind)
      SELECT organization_id, contractor_profile_id, ${input.field}, ${context.principal.id}, ${context.now}, ${kind}
      FROM workforce.contractor_profile_account_links
      WHERE organization_id = ${context.organizationId}::uuid AND contractor_profile_id = ${input.contractorProfileId}::uuid
        AND linked_at <= ${context.now}
      ON CONFLICT (organization_id, contractor_profile_id, field) DO NOTHING
      RETURNING id
    `);
    return result.rows[0]?.id;
  }

  async submit(context: ExecutionContext, input: SubmitOwnContractorDetailInput, kind: 'detail' | 'evidence') {
    const result = await this.transaction.execute(sql`
      UPDATE workforce.contractor_detail_requests request
      SET submitted_value = ${input.value}, submitted_at = coalesce(request.submitted_at, ${context.now})
      FROM workforce.contractor_profile_account_links link
      WHERE request.organization_id = ${context.organizationId}::uuid AND request.id = ${input.requestId}::uuid
        AND link.organization_id = request.organization_id AND link.contractor_profile_id = request.contractor_profile_id
        AND link.contractor_principal_id = ${context.principal.id} AND link.linked_at <= ${context.now}
        AND request.requested_at <= ${context.now} AND request.kind = ${kind}
        AND (request.submitted_at IS NULL OR (request.submitted_at <= ${context.now} AND request.submitted_value = ${input.value}))
      RETURNING request.id
    `);
    return result.rows.length > 0;
  }

  async list(context: ExecutionContext, contractorProfileId: string) {
    const result = await this.transaction.execute<Omit<ContractorDetailRequestStatus, 'purposeQuestionStatus'> & { questionAsked: boolean | null }>(sql`
      SELECT id AS "requestId", field, CASE WHEN submitted_at <= ${context.now} THEN 'submitted' ELSE 'missing' END AS status,
        purpose_question_asked_at <= ${context.now} AS "questionAsked"
      FROM workforce.contractor_detail_requests
      WHERE organization_id = ${context.organizationId}::uuid AND contractor_profile_id = ${contractorProfileId}::uuid
        AND requested_by = ${context.principal.id} AND requested_at <= ${context.now} AND kind = 'detail'
      ORDER BY field
    `);
    return result.rows.map(({ questionAsked, ...request }) => ({
      ...request, ...(questionAsked ? { purposeQuestionStatus: 'awaiting_explanation' as const } : {}),
    }));
  }

  async askPurpose(context: ExecutionContext, requestId: string) {
    const result = await this.transaction.execute<ContractorDetailPurposeQuestion>(sql`
      UPDATE workforce.contractor_detail_requests request
      SET purpose_question_asked_at = coalesce(request.purpose_question_asked_at, ${context.now})
      FROM workforce.contractor_profile_account_links link
      WHERE request.organization_id = ${context.organizationId}::uuid AND request.id = ${requestId}::uuid
        AND request.kind = 'detail' AND request.requested_at <= ${context.now}
        AND (request.purpose_question_asked_at IS NULL OR request.purpose_question_asked_at <= ${context.now})
        AND link.organization_id = request.organization_id AND link.contractor_profile_id = request.contractor_profile_id
        AND link.contractor_principal_id = ${context.principal.id} AND link.linked_at <= ${context.now}
      RETURNING request.id AS "requestId", request.requested_by AS "responsiblePrincipalId", 'awaiting_explanation' AS status
    `);
    return result.rows[0];
  }

  async readEvidence(context: ExecutionContext, requestId: string) {
    const result = await this.transaction.execute<ContractorEvidenceStatus>(sql`
      SELECT id AS "requestId", field,
        CASE WHEN submitted_at <= ${context.now} THEN submitted_value END AS "documentReference",
        CASE WHEN reviewed_at <= ${context.now} THEN review_outcome
          WHEN submitted_at <= ${context.now} THEN 'submitted' ELSE 'missing' END AS status,
        CASE WHEN reviewed_at <= ${context.now} THEN review_reason END AS reason
      FROM workforce.contractor_detail_requests
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${requestId}::uuid AND kind = 'evidence'
        AND requested_by = ${context.principal.id} AND requested_at <= ${context.now}
    `);
    return result.rows[0];
  }

  async review(context: ExecutionContext, input: ReviewContractorEvidenceInput) {
    const reason = input.outcome === 'needs_correction' ? input.reason : null;
    const result = await this.transaction.execute(sql`
      UPDATE workforce.contractor_detail_requests
      SET review_outcome = ${input.outcome}, review_reason = ${reason}, reviewed_at = ${context.now}
      WHERE organization_id = ${context.organizationId}::uuid AND id = ${input.requestId}::uuid AND kind = 'evidence'
        AND requested_by = ${context.principal.id} AND submitted_at <= ${context.now} AND reviewed_at IS NULL
      RETURNING id
    `);
    return result.rows.length > 0;
  }
}
