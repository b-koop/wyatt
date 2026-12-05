import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type { EmployeeAgreementSignatureRepository } from '../application/employee-agreement-signature.ts';

type ResponseRow = { agreementId: string; signerPrincipalId: string; signatureName: string | null; respondedAt: string | Date };

const responseColumns = sql`agreement_id AS "agreementId", signer_principal_id AS "signerPrincipalId",
  signature_name AS "signatureName", responded_at AS "respondedAt"`;

const linkedRequest = sql`
  FROM workforce.employee_agreement_signature_requests request
  JOIN workforce.employee_agreement_progress progress
    ON progress.organization_id = request.organization_id AND progress.id = request.agreement_id
  JOIN workforce.employee_profile_account_links link
    ON link.organization_id = progress.organization_id AND link.employee_profile_id = progress.employee_profile_id
`;

function ownsRequest(context: ExecutionContext, agreementId: string) {
  return sql`request.organization_id = ${context.organizationId}::uuid AND request.agreement_id = ${agreementId}::uuid
    AND request.signer_principal_id = ${context.principal.id} AND link.employee_principal_id = request.signer_principal_id
    AND request.requested_at <= ${context.now} AND link.linked_at <= ${context.now}`;
}

function mapResponse(row?: ResponseRow) {
  return row && { ...row, respondedAt: new Date(row.respondedAt) };
}

export class PostgresEmployeeAgreementSignatureRepository implements EmployeeAgreementSignatureRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async recordResponse(context: ExecutionContext, agreementId: string, signatureName: string | null) {
    const result = await this.transaction.execute<ResponseRow>(sql`
      WITH eligible AS (
        SELECT request.organization_id, request.agreement_id, request.signer_principal_id
        ${linkedRequest}
        WHERE ${ownsRequest(context, agreementId)} AND progress.recorded_at <= ${context.now}
        FOR UPDATE OF progress
      ), recorded AS (
        INSERT INTO workforce.employee_agreement_responses
          (organization_id, agreement_id, signer_principal_id, signature_name, responded_at)
        SELECT organization_id, agreement_id, signer_principal_id, ${signatureName}, ${context.now}
        FROM eligible
        ON CONFLICT (organization_id, agreement_id) DO NOTHING
        RETURNING *
      ), progress_update AS (
        UPDATE workforce.employee_agreement_progress progress
        SET response_status = 'response_received', revision = revision + 1, recorded_at = ${context.now}, recorded_by = ${context.principal.id}
        FROM recorded
        WHERE progress.organization_id = recorded.organization_id AND progress.id = recorded.agreement_id
      )
      SELECT ${responseColumns} FROM recorded
    `);
    return mapResponse(result.rows[0]);
  }

  async findOwn(context: ExecutionContext, agreementId: string) {
    const result = await this.transaction.execute<ResponseRow>(sql`
      SELECT response.agreement_id AS "agreementId", response.signer_principal_id AS "signerPrincipalId",
        response.signature_name AS "signatureName", response.responded_at AS "respondedAt"
      ${linkedRequest}
      JOIN workforce.employee_agreement_responses response
        ON response.organization_id = request.organization_id AND response.agreement_id = request.agreement_id
        AND response.signer_principal_id = request.signer_principal_id
      WHERE ${ownsRequest(context, agreementId)} AND response.responded_at <= ${context.now}
    `);
    return mapResponse(result.rows[0]);
  }
}
