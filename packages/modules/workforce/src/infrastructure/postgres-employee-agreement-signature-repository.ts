import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type { EmployeeAgreementSignatureRepository, ReportEmployeeAgreementSignatureFailureInput } from '../application/employee-agreement-signature.ts';

type ResponseRow = { agreementId: string; signerPrincipalId: string; signatureName: string | null; respondedAt: string | Date };

type FailureRow = ReportEmployeeAgreementSignatureFailureInput & { reportedAt: string | Date };

const failureColumns = sql`failure.agreement_id AS "agreementId", failure.attempt_id AS "attemptId",
  failure.failure_code AS "failureCode", failure.reported_at AS "reportedAt"`;

function mapFailure(row?: FailureRow) {
  return row && { ...row, reportedAt: new Date(row.reportedAt) };
}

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

  async reportFailure(context: ExecutionContext, input: ReportEmployeeAgreementSignatureFailureInput) {
    const result = await this.transaction.execute<FailureRow>(sql`
      INSERT INTO workforce.employee_agreement_signature_failures AS failure
        (organization_id, agreement_id, attempt_id, signer_principal_id, failure_code, reported_at)
      SELECT request.organization_id, request.agreement_id, ${input.attemptId}::uuid,
        request.signer_principal_id, ${input.failureCode}, ${context.now}
      ${linkedRequest}
      WHERE ${ownsRequest(context, input.agreementId)}
      ON CONFLICT (organization_id, agreement_id, attempt_id) DO NOTHING
      RETURNING ${failureColumns}
    `);
    return mapFailure(result.rows[0]);
  }

  async findOwnFailure(context: ExecutionContext, agreementId: string, attemptId: string) {
    const result = await this.transaction.execute<FailureRow>(sql`
      SELECT ${failureColumns}
      ${linkedRequest}
      JOIN workforce.employee_agreement_signature_failures failure
        ON failure.organization_id = request.organization_id AND failure.agreement_id = request.agreement_id
        AND failure.signer_principal_id = request.signer_principal_id
      WHERE ${ownsRequest(context, agreementId)} AND failure.attempt_id = ${attemptId}::uuid
        AND failure.reported_at <= ${context.now}
    `);
    return mapFailure(result.rows[0]);
  }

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
