import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { ExecutionContext } from '@wyatt/kernel';
import type { EmployeeAgreementDraftRepository, OwnEmployeeAgreementTerms, RecordEmployeeAgreementDraftInput, SendApprovedEmployeeAgreementInput } from '../application/employee-agreement-draft.ts';
import { PostgresEmployeeAgreementProgressRepository } from './postgres-employee-agreement-progress-repository.ts';

export class PostgresEmployeeAgreementDraftRepository implements EmployeeAgreementDraftRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}

  async record(context: ExecutionContext, input: RecordEmployeeAgreementDraftInput) {
    const progress = await new PostgresEmployeeAgreementProgressRepository(this.transaction)
      .create(context, { employeeProfileId: input.employeeProfileId, reviewStatus: 'preparing' });
    if (!progress) return undefined;
    await this.transaction.execute(sql`
      INSERT INTO workforce.employee_agreement_drafts
        (organization_id, agreement_id, proposed_role, work_location, proposed_terms, response_deadline, recorded_at, recorded_by)
      VALUES (${context.organizationId}::uuid, ${progress.agreementId}::uuid, ${input.proposedRole},
        ${input.workLocation}, ${input.proposedTerms}, ${input.responseDeadline ?? null}::date, ${context.now}, ${context.principal.id})
    `);
    return progress.agreementId;
  }

  async publish(context: ExecutionContext, agreementId: string) {
    return !!await this.publishDraft(context, agreementId);
  }

  async sendForSignature(context: ExecutionContext, input: SendApprovedEmployeeAgreementInput) {
    return this.publishDraft(context, input.agreementId, input.employeeProfileId);
  }

  private async publishDraft(context: ExecutionContext, agreementId: string, employeeProfileId?: string) {
    const recipient = employeeProfileId === undefined ? sql`` : sql`
      AND progress.employee_profile_id = ${employeeProfileId}::uuid
      AND progress.review_status = 'reviewed'
    `;
    const signatureRequest = employeeProfileId === undefined ? sql`` : sql`
      , signature_request AS (
        INSERT INTO workforce.employee_agreement_signature_requests
          (organization_id, agreement_id, signer_principal_id, requested_at, requested_by)
        SELECT eligible.organization_id, eligible.agreement_id, eligible.employee_principal_id, ${context.now}, ${context.principal.id}
        FROM eligible LEFT JOIN published USING (organization_id, agreement_id)
        ON CONFLICT (organization_id, agreement_id) DO NOTHING
      )
    `;
    const result = await this.transaction.execute<{ signerPrincipalId: string }>(sql`
      WITH eligible AS (
        SELECT draft.organization_id, draft.agreement_id, link.employee_principal_id
        FROM workforce.employee_agreement_drafts draft
        JOIN workforce.employee_agreement_progress progress
          ON progress.organization_id = draft.organization_id AND progress.id = draft.agreement_id
        JOIN workforce.employee_profile_account_links link
          ON link.organization_id = progress.organization_id AND link.employee_profile_id = progress.employee_profile_id
        WHERE draft.organization_id = ${context.organizationId}::uuid AND draft.agreement_id = ${agreementId}::uuid
          AND draft.recorded_at <= ${context.now} AND progress.recorded_at <= ${context.now} AND link.linked_at <= ${context.now}
          ${recipient}
        FOR UPDATE OF progress
      ), published AS (
        INSERT INTO workforce.employee_agreement_publications (organization_id, agreement_id, published_at, published_by)
        SELECT organization_id, agreement_id, ${context.now}, ${context.principal.id} FROM eligible
        ON CONFLICT (organization_id, agreement_id) DO NOTHING
        RETURNING organization_id, agreement_id
      ), progress_update AS (
        UPDATE workforce.employee_agreement_progress progress
        SET response_status = 'awaiting_response', revision = revision + 1, recorded_at = ${context.now}, recorded_by = ${context.principal.id}
        FROM published
        WHERE progress.organization_id = published.organization_id AND progress.id = published.agreement_id
          AND progress.response_status = 'unknown' AND progress.recorded_at <= ${context.now}
        RETURNING progress.id
      )
      ${signatureRequest}
      SELECT employee_principal_id AS "signerPrincipalId" FROM eligible
    `);
    return result.rows[0];
  }

  async findPublishedForEmployee(context: ExecutionContext, agreementId: string) {
    const result = await this.transaction.execute<Pick<OwnEmployeeAgreementTerms,
      'proposedRole' | 'workLocation' | 'proposedTerms' | 'responseStatus'
    > & { responseDeadline: string | null }>(sql`
      SELECT draft.proposed_role AS "proposedRole", draft.work_location AS "workLocation",
        draft.proposed_terms AS "proposedTerms", progress.response_status AS "responseStatus",
        draft.response_deadline::text AS "responseDeadline"
      FROM workforce.employee_agreement_publications publication
      JOIN workforce.employee_agreement_drafts draft
        ON draft.organization_id = publication.organization_id AND draft.agreement_id = publication.agreement_id
      JOIN workforce.employee_agreement_progress progress
        ON progress.organization_id = draft.organization_id AND progress.id = draft.agreement_id
      JOIN workforce.employee_profile_account_links link
        ON link.organization_id = progress.organization_id AND link.employee_profile_id = progress.employee_profile_id
      WHERE publication.organization_id = ${context.organizationId}::uuid AND publication.agreement_id = ${agreementId}::uuid
        AND publication.published_at <= ${context.now} AND progress.recorded_at <= ${context.now}
        AND link.employee_principal_id = ${context.principal.id} AND link.linked_at <= ${context.now}
    `);
    const row = result.rows[0];
    if (!row) return undefined;
    const { responseDeadline, ...terms } = row;
    return { ...terms, ...(responseDeadline === null ? {} : { responseDeadline }) };
  }

  async find(context: ExecutionContext, agreementId: string) {
    const result = await this.transaction.execute<Omit<RecordEmployeeAgreementDraftInput, 'responseDeadline'> & { responseDeadline: string | null }>(sql`
      SELECT progress.employee_profile_id AS "employeeProfileId", draft.proposed_role AS "proposedRole",
        draft.work_location AS "workLocation", draft.proposed_terms AS "proposedTerms",
        draft.response_deadline::text AS "responseDeadline"
      FROM workforce.employee_agreement_drafts draft
      JOIN workforce.employee_agreement_progress progress
        ON progress.organization_id = draft.organization_id AND progress.id = draft.agreement_id
      WHERE draft.organization_id = ${context.organizationId}::uuid AND draft.agreement_id = ${agreementId}::uuid
        AND draft.recorded_at <= ${context.now}
    `);
    const row = result.rows[0];
    if (!row) return undefined;
    const { responseDeadline, ...draft } = row;
    return { ...draft, ...(responseDeadline === null ? {} : { responseDeadline }) };
  }
}
